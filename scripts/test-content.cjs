const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const core = require('../assets/js/content-core.js');
const renderer = core.createRenderer(require('../assets/js/vendor/marked.umd.js'));
const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'content/manifest.json'), 'utf8'));

assert.equal(manifest.pages.length, 7);
let blocks = 0;
let images = 0;
for (const page of manifest.pages) {
	const parsed = core.parseFile(fs.readFileSync(path.join(root, page.file), 'utf8'));
	assert.equal(parsed.blocks.size, page.blocks.length);
	assert(parsed.metadata.home_title);
	for (const spec of page.blocks) {
		const rendered = renderer.renderBlock(parsed.blocks.get(spec.key), spec, page.file);
		assert(!rendered.includes('undefined'), `${page.file}: ${spec.key}`);
		blocks++;
		for (const match of rendered.matchAll(/<img\b[^>]*src="([^"]+)"/g)) {
			assert(fs.existsSync(path.join(root, match[1].split('?')[0])), `Missing asset ${match[1]}`);
			images++;
		}
	}
}
assert.equal(images, 43);
assert.throws(() => core.parseFile('<!-- content: a -->oops'), /closing marker/);
assert.throws(() => core.parseFile('<!-- content: a -->x<!-- /content -->\n<!-- content: a -->y<!-- /content -->'), /Duplicate/);
assert.equal(core.siteURL('../assets/photo.jpg?v=1#x', 'content/zarlab.md'), 'assets/photo.jpg?v=1#x');
assert.equal(core.siteURL('#about', 'content/articles.md'), '#about');
assert.equal(core.siteURL('javascript:alert(1)', 'content/articles.md'), '');
assert(!renderer.renderBlock('<script>alert(1)</script>', { type: 'text' }, 'content/about.md').includes('<script>'));

// Test real edits end to end in an isolated copy, including static-file fallback.
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-content-test-'));
try {
	for (const name of ['index.html', 'aquarium.html', 'scripts/content.cjs', 'assets/js/content-core.js', 'assets/js/vendor/marked.umd.js', 'content/manifest.json', ...manifest.pages.map((p) => p.file)]) {
		const target = path.join(temp, name);
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.copyFileSync(path.join(root, name), target);
	}
	const file = path.join(temp, 'content/client-photography.md');
	const originalMD = fs.readFileSync(file, 'utf8');
	fs.writeFileSync(file, originalMD.replace('Client photography', 'Edited homepage label').replace('Send me a DM or an email for more details.', 'Edited **subpage text** with a [link](#about).'));
	const run = (args = []) => execFileSync(process.execPath, ['scripts/content.cjs', ...args], { cwd: temp, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
	run();
	const index = fs.readFileSync(path.join(temp, 'index.html'), 'utf8');
	const aquarium = fs.readFileSync(path.join(temp, 'aquarium.html'), 'utf8');
	assert(index.includes('<!-- home-title:client -->Edited homepage label<!-- /home-title:client -->'));
	assert(index.includes('Edited <strong>subpage text</strong> with a <a href="#about">link</a>.'));
	assert(aquarium.includes('Edited <strong>subpage text</strong>'));
	run(['--check']);
	const first = fs.readFileSync(path.join(temp, 'index.html'), 'utf8');
	run();
	assert.equal(fs.readFileSync(path.join(temp, 'index.html'), 'utf8'), first, 'Sync must be idempotent');
	fs.writeFileSync(file, originalMD.replace('<!-- /content -->', '<!-- broken -->'));
	assert.throws(() => run());
	assert.equal(fs.readFileSync(path.join(temp, 'index.html'), 'utf8'), first, 'Invalid edits must not overwrite the last valid page');
} finally { fs.rmSync(temp, { recursive: true, force: true }); }
console.log(`Passed: ${manifest.pages.length} pages, ${blocks} blocks, ${images} images; Markdown edits reach both HTML exports and homepage labels.`);
