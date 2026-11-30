/* Shared Markdown rendering for the browser and the static-file sync command. */
(function (root, factory) {
	if (typeof module === 'object' && module.exports) module.exports = factory();
	else root.PortfolioContent = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
	'use strict';
	const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
	const decodeHTML = (value) => value.replace(/&(?:amp|quot|#39|lt|gt);/g, (s) => ({ '&amp;': '&', '&quot;': '"', '&#39;': "'", '&lt;': '<', '&gt;': '>' }[s]));

	function parseFile(source) {
		const metadata = {};
		const front = source.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/);
		if (front) for (const line of front[1].split(/\r?\n/)) {
			const item = line.match(/^([a-z_]+):\s*(.*)$/);
			if (item) metadata[item[1]] = item[2].startsWith('"') ? JSON.parse(item[2]) : item[2];
		}
		const blocks = new Map();
		const pattern = /<!--\s*content:\s*([\w-]+)\s*-->\s*([\s\S]*?)\s*<!--\s*\/content\s*-->/g;
		for (const match of source.matchAll(pattern)) {
			if (blocks.has(match[1])) throw new Error(`Duplicate content block: ${match[1]}`);
			blocks.set(match[1], match[2]);
		}
		if ((source.match(/<!--\s*content:/g) || []).length !== blocks.size) throw new Error('An opening content marker is missing its closing marker.');
		return { metadata, blocks };
	}

	function siteURL(value, file) {
		value = decodeHTML(value).trim();
		if (/^(?:javascript|vbscript|data):/i.test(value)) return '';
		if (/^[a-z][a-z\d+.-]*:/i.test(value) || value.startsWith('#') || value.startsWith('/')) return value;
		const resolved = new URL(value, new URL(file, 'https://portfolio.invalid/'));
		return resolved.pathname.slice(1) + resolved.search + resolved.hash;
	}

	function createRenderer(marked) {
		const parser = new marked.Marked({
			gfm: true,
			breaks: false,
			renderer: { html(token) { return escapeHTML(token.text); } }
		});
		function renderMarkdown(source, file) {
			const tokens = parser.lexer(source);
			parser.walkTokens(tokens, (token) => {
				if (token.type === 'link' || token.type === 'image') token.href = siteURL(token.href, file);
			});
			return parser.parser(tokens).trim();
		}
		function inline(source, file) {
			// Render inline Markdown via a paragraph so URL normalization stays identical.
			return renderMarkdown(source.replace(/^#{1,6}\s+/, ''), file).replace(/^<(?:p|h[1-6])[^>]*>([\s\S]*)<\/(?:p|h[1-6])>$/, '$1');
		}
		function renderGallery(source, spec, file) {
			const rendered = renderMarkdown(source, file);
			const photos = [];
			const imagePattern = /(?:<a\b[^>]*href="([^"]*)"[^>]*>)?<img\b([^>]*)>(?:<\/a>)?/g;
			const matches = [...rendered.matchAll(imagePattern)];
			matches.forEach((match, index) => {
				const attrs = Object.fromEntries([...match[2].matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
				if (!attrs.src) return;
				let item = spec.items[index] || spec.items[0];
				const next = matches[index + 1]?.index ?? rendered.length;
				const captionHTML = rendered.slice(match.index + match[0].length, next).match(/<p>([\s\S]*?)<\/p>/)?.[1] || '';
				// A caption can be emphasized in Markdown without changing its gallery style.
				const caption = captionHTML.replace(/^<em>([\s\S]*)<\/em>$/, '$1');
				item = item.replace(/(<a\b[^>]*\bhref=")[^"]*(")/, (_, a, b) => a + (match[1] || attrs.src) + b);
				item = item.replace(/<img\b[^>]*>/, (image) => image
					.replace(/\bsrc="[^"]*"/, () => `src="${attrs.src}"`)
					.replace(/\balt="[^"]*"/, () => `alt="${attrs.alt || ''}"`));
				if (/<figcaption\b/.test(item)) item = item.replace(/<figcaption[^>]*>[\s\S]*?<\/figcaption>/, () => caption ? `<figcaption>${caption}</figcaption>` : '');
				else if (caption) item = item.replace('</li>', `<figcaption>${caption}</figcaption></li>`);
				photos.push(item);
			});
			return spec.shell.replace('__CONTENT_ITEMS__', () => photos.join(''));
		}
		function renderBlock(source, spec, file) {
			if (spec.type === 'gallery') return renderGallery(source, spec, file);
			if (spec.type === 'heading') return inline(source, file);
			const html = renderMarkdown(source, file);
			if (spec.type === 'text') {
				return html.replace(/<(?:p|h[1-6])(?:\s[^>]*)?>/g, '<span class="p">').replace(/<\/(?:p|h[1-6])>/g, '</span>');
			}
			if (spec.type === 'table') {
				const table = html.match(/<table>([\s\S]*?)<\/table>/);
				if (!table) throw new Error(`Missing Markdown table in ${spec.key}`);
				const caption = html.slice(0, table.index).replace(/^<p>|<\/p>$/g, '').replace(/^<strong>|<\/strong>$/g, '').trim();
				return (caption ? `<caption>${caption}</caption>` : '') + table[1];
			}
			if (spec.type === 'button-notice') {
				return `<span class="alt-aquarium-button" aria-disabled="true"><span>${escapeHTML(source.trim())}</span></span>`;
			}
			if (spec.type === 'buttons') {
				return [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => `<a class="alt-aquarium-button" role="button" href="${m[1]}"${spec.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : ''}><span>${m[2]}</span></a>`).join('');
			}
			if (spec.type === 'list') {
				let list = html.replace(/^<(?:ul|ol)>\s*/, '').replace(/\s*<\/(?:ul|ol)>$/, '');
				if (spec.openInNewTab) list = list.replace(/<a\b/g, '<a target="_blank" rel="noopener noreferrer"');
				let index = 0;
				return list.replace(/<li>/g, () => `<li class="n${String(++index).padStart(2, '0')}">`);
			}
			return html;
		}
		return { renderBlock, inline };
	}
	return { parseFile, createRenderer, escapeHTML, siteURL };
});
