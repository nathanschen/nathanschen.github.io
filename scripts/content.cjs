#!/usr/bin/env node
// No package install needed: Marked is vendored with the site.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname, '..');
const core = require('../assets/js/content-core.js');
const marked = require('../assets/js/vendor/marked.umd.js');
const renderer = core.createRenderer(marked);
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'content/manifest.json'), 'utf8'));
const regexEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function syncContent({ check = false } = {}) {
	const pages = manifest.pages.map((page) => {
		const parsed = core.parseFile(fs.readFileSync(path.join(root, page.file), 'utf8'));
		for (const block of page.blocks) if (!parsed.blocks.has(block.key)) throw new Error(`${page.file}: missing content block ${block.key}`);
		for (const key of parsed.blocks.keys()) if (!page.blocks.some((block) => block.key === key)) throw new Error(`${page.file}: unknown content block ${key}`);
		return { page, parsed };
	});
	let changed = 0;
	for (const name of ['index.html', 'aquarium.html']) {
		const file = path.join(root, name);
		const original = fs.readFileSync(file, 'utf8');
		let html = original;
		for (const { page, parsed } of pages) {
			for (const block of page.blocks) {
				const pattern = new RegExp(`(<!-- content:${regexEscape(block.key)} -->)[\\s\\S]*?(<!-- /content:${regexEscape(block.key)} -->)`);
				if (!pattern.test(html)) throw new Error(`${name}: missing HTML target ${block.key}`);
				const rendered = renderer.renderBlock(parsed.blocks.get(block.key), block, page.file);
				html = html.replace(pattern, (_, start, end) => start + rendered + end);
			}
			for (const kind of ['title', 'subtitle']) {
				const value = parsed.metadata[`home_${kind}`];
				if (value === undefined) continue;
				const pattern = new RegExp(`(<!-- home-${kind}:${page.route} -->)[\\s\\S]*?(<!-- /home-${kind}:${page.route} -->)`);
				html = html.replace(pattern, (_, start, end) => start + core.escapeHTML(value) + end);
			}
		}
		if (html !== original) {
			changed++;
			if (!check) fs.writeFileSync(file, html);
		}
	}
	if (check && changed) throw new Error('HTML is out of sync with Markdown. Run: node scripts/content.cjs');
	console.log(`Content ${check ? 'checked' : 'synced'}: ${pages.length} pages, ${pages.reduce((n, p) => n + p.page.blocks.length, 0)} blocks.`);
}

function watch() {
	let timer;
	fs.watch(path.join(root, 'content'), (_event, filename) => {
		if (!filename?.endsWith('.md')) return;
		clearTimeout(timer);
		timer = setTimeout(() => { try { syncContent(); } catch (error) { console.error(error.message); } }, 120);
	});
	console.log('Watching content/*.md. Save a file to update the HTML.');
}

if (require.main === module) {
	try { syncContent({ check: process.argv.includes('--check') }); }
	catch (error) { console.error(error.message); process.exit(1); }
	if (process.argv.includes('--watch') || process.argv.includes('--serve')) watch();
	if (process.argv.includes('--serve')) {
		const types = { '.html': 'text/html', '.md': 'text/markdown', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' };
		http.createServer((req, res) => {
			let file;
			try {
				const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
				if (pathname.split('/').some((part) => part.startsWith('.'))) throw new Error();
				file = path.resolve(root, '.' + pathname, pathname.endsWith('/') ? 'index.html' : '');
				if (!file.startsWith(root + path.sep)) throw new Error();
			} catch { res.writeHead(400); res.end('Invalid path'); return; }
			fs.readFile(file, (error, bytes) => {
				if (error) { res.writeHead(404); res.end('Not found'); return; }
				res.writeHead(200, { 'Content-Type': (types[path.extname(file)] || 'application/octet-stream') + (/\.(?:html|md|js|json|css)$/.test(file) ? '; charset=utf-8' : ''), 'Cache-Control': 'no-store' });
				res.end(bytes);
			});
		}).listen(8001, '127.0.0.1', () => console.log('Preview: http://localhost:8001 (Markdown changes appear automatically).'));
	}
}
module.exports = { syncContent, manifest, renderer };
