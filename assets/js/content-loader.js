/* Load the editable Markdown without replacing page layouts or animation nodes. */
(() => {
	'use strict';
	if (location.protocol === 'file:') return; // The sync command maintains the file:// fallback.
	const core = window.PortfolioContent;
	const renderer = core.createRenderer(window.marked);
	const fileCache = new Map();
	let pages = [];
	let refreshing = false;

	// Reconcile existing nodes so gallery click handlers and focused links survive edits.
	function patchChildren(parent, desired) {
		const current = [...parent.childNodes];
		const incoming = [...desired.childNodes];
		for (let i = 0; i < incoming.length; i++) {
			const next = incoming[i];
			const old = current[i];
			if (!old) { parent.append(next); continue; }
			if (old.nodeType !== next.nodeType || (old.nodeType === 1 && old.tagName !== next.tagName)) {
				old.replaceWith(next); continue;
			}
			if (old.nodeType !== 1) {
				if (old.nodeValue !== next.nodeValue) old.nodeValue = next.nodeValue;
				continue;
			}
			for (const attr of [...old.attributes]) if (!next.hasAttribute(attr.name)) old.removeAttribute(attr.name);
			for (const attr of [...next.attributes]) if (old.getAttribute(attr.name) !== attr.value) old.setAttribute(attr.name, attr.value);
			patchChildren(old, next);
		}
		for (let i = incoming.length; i < current.length; i++) current[i].remove();
	}

	function applyPage(page, parsed) {
		const section = document.getElementById(`${page.route}-section`);
		if (!section) return;
		const updates = [];
		// Validate/render the whole page before changing any of it.
		for (const block of page.blocks) {
			if (!parsed.blocks.has(block.key)) throw new Error(`${page.file}: missing ${block.key}`);
			const target = section.querySelector(`[data-content-key="${block.key}"]`);
			if (!target) throw new Error(`Missing page target: ${block.key}`);
			const template = document.createElement('template');
			template.innerHTML = renderer.renderBlock(parsed.blocks.get(block.key), block, page.file);
			updates.push([target, template.content]);
		}
		for (const [target, fragment] of updates) {
			// Static sync markers are not content nodes. Remove them before matching
			// children so the existing gallery wrappers and their listeners survive.
			for (const node of [...target.childNodes]) {
				if (node.nodeType === 8 && /^\/?content:/.test(node.nodeValue.trim())) node.remove();
			}
			patchChildren(target, fragment);
		}
		const row = document.querySelector(`[data-alt-project="${page.route}"]`);
		if (row) {
			const title = row.querySelector('h2 a');
			const subtitle = row.querySelector('.alt-project-copy > p');
			if (title && parsed.metadata.home_title !== undefined) title.textContent = parsed.metadata.home_title;
			if (subtitle && parsed.metadata.home_subtitle !== undefined) subtitle.textContent = parsed.metadata.home_subtitle;
		}
		document.dispatchEvent(new CustomEvent('portfolio:content-updated', { detail: { route: page.route } }));
	}

	async function refresh(page) {
		const response = await fetch(page.file, { cache: 'no-store' });
		if (!response.ok) throw new Error(`Cannot load ${page.file}: ${response.status}`);
		const source = await response.text();
		if (fileCache.get(page.route) === source) return;
		const parsed = core.parseFile(source);
		applyPage(page, parsed);
		fileCache.set(page.route, source);
	}

	async function refreshVisible() {
		if (refreshing || document.hidden) return;
		refreshing = true;
		try {
			const route = location.hash.slice(1);
			const selected = pages.find((page) => page.route === route);
			const results = await Promise.allSettled((selected ? [selected] : pages).map(refresh));
			for (const result of results) if (result.status === 'rejected') console.warn('Markdown content:', result.reason.message);
		} finally { refreshing = false; }
	}

	fetch('content/manifest.json', { cache: 'no-store' })
		.then((response) => { if (!response.ok) throw new Error('Content manifest unavailable'); return response.json(); })
		.then(async (manifest) => {
			pages = manifest.pages;
			const results = await Promise.allSettled(pages.map(refresh));
			for (const result of results) if (result.status === 'rejected') console.warn('Markdown content:', result.reason.message);
			window.addEventListener('hashchange', refreshVisible);
			window.addEventListener('focus', refreshVisible);
			// Only local editing previews poll; the deployed site updates on refresh/navigation.
			if (['localhost', '127.0.0.1'].includes(location.hostname)) setInterval(refreshVisible, 2000);
		})
		.catch((error) => console.warn('Using the static page content:', error.message));
})();
