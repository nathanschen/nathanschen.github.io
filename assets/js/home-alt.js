(() => {
	'use strict';

	const home = document.querySelector('#home-section');
	if (!home) return;
	// The section router replaces className when a subpage is loaded directly.
	home.classList.add('alt-homepage');

	const filterBar = home.querySelector('.alt-symbol-bar');
	const mobileFilterSlot = home.querySelector('.alt-mobile-filter-slot');
	const mobileFilters = window.matchMedia('(max-width: 600px)');
	const outline = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
	outline.classList.add('alt-filter-outline');
	outline.setAttribute('aria-hidden', 'true');
	const outlinePath = document.createElementNS(outline.namespaceURI, 'path');
	outline.append(outlinePath);
	filterBar.prepend(outline);
	const measureFilter = document.createElement('canvas').getContext('2d');
	function alignFilterBar() {
		const target = mobileFilters.matches ? mobileFilterSlot : home;
		if (filterBar.parentElement !== target) {
			if (mobileFilters.matches) target.append(filterBar);
			else target.prepend(filterBar);
			centerFilterSymbols();
		}
		if (mobileFilters.matches) {
			filterBar.style.removeProperty('top');
			return;
		}
		const firstProject = home.querySelector('[data-category]:not([hidden])');
		if (firstProject?.offsetHeight) filterBar.style.top = `${firstProject.offsetTop}px`;
	}
	function centerFilterSymbols() {
		filterBar.querySelectorAll('button').forEach((button) => {
			const style = getComputedStyle(button);
			measureFilter.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
			const content = button.querySelector('.alt-symbol-content');
			const width = [content.firstElementChild, button.querySelector('.alt-symbol-initial'), content.lastElementChild]
				.reduce((total, span) => total + measureFilter.measureText(span.textContent).width, 0);
			button.style.setProperty('--filter-closed-width', `${width}px`);
			const fullWidth = [...content.children].reduce((total, span) => total + measureFilter.measureText(span.textContent).width, 0);
			button.style.setProperty('--filter-label-width', `${fullWidth}px`);
		});
	}
	function drawFilterOutline() {
		alignFilterBar();
		if (mobileFilters.matches) return;
		const bar = filterBar.getBoundingClientRect();
		if (!bar.height) return;
		const rows = [...filterBar.querySelectorAll('button')].map((button) => button.getBoundingClientRect());
		const points = [[0, 0], [rows[0].width, 0]];
		rows.forEach((row, index) => {
			const bottom = row.bottom - bar.top;
			points.push([row.width, bottom]);
			if (rows[index + 1]) points.push([rows[index + 1].width, bottom]);
		});
		points.push([0, bar.height]);
		const unique = points.filter((point, index) => !index || point.some((value, axis) => value !== points[index - 1][axis]));
		const corners = unique.filter((point, index) => {
			const previous = unique[(index + unique.length - 1) % unique.length];
			const next = unique[(index + 1) % unique.length];
			return (point[0] - previous[0]) * (next[1] - point[1]) !== (point[1] - previous[1]) * (next[0] - point[0]);
		});
		const segments = corners.map((point, index) => {
			const previous = corners[(index + corners.length - 1) % corners.length];
			const next = corners[(index + 1) % corners.length];
			const incoming = Math.hypot(previous[0] - point[0], previous[1] - point[1]);
			const outgoing = Math.hypot(next[0] - point[0], next[1] - point[1]);
			const radius = Math.min(8, incoming / 2, outgoing / 2);
			const approach = [0, 1].map((axis) => point[axis] + (previous[axis] - point[axis]) * radius / incoming);
			const departure = [0, 1].map((axis) => point[axis] + (next[axis] - point[axis]) * radius / outgoing);
			return `${index ? 'L' : 'M'}${approach.join(',')} Q${point.join(',')} ${departure.join(',')}`;
		});
		outlinePath.setAttribute('d', segments.join(' ') + ' Z');
	}
	alignFilterBar();
	centerFilterSymbols();
	const filterSizeObserver = new ResizeObserver(drawFilterOutline);
	filterSizeObserver.observe(filterBar);
	filterSizeObserver.observe(home.querySelector('.alt-project-stream'));
	filterBar.querySelectorAll('button').forEach((button) => filterSizeObserver.observe(button));
	document.fonts.ready.then(() => { centerFilterSymbols(); drawFilterOutline(); });
	window.addEventListener('resize', centerFilterSymbols);
	mobileFilters.addEventListener('change', () => { alignFilterBar(); drawFilterOutline(); });

	const cards = [...home.querySelectorAll('[data-alt-project]')];
	const links = [...home.querySelectorAll('[data-alt-nav]')];
	const logoFish = home.querySelector('.alt-home-logo');
	const routeHeader = document.querySelector('#header.alt-route-header');
	const identityRow = logoFish.closest('[data-alt-project="about"]');
	const identityName = identityRow.querySelector('h2');
	const logoHomeMarker = document.createComment('Homepage identity row position');
	identityRow.before(logoHomeMarker);
	let departureRect = null;
	let departureNameRect = null;
	let cancelLogoReturn = null;
	let releaseHeaderHold = null;

	// Capture the visible origin before the section router hides the old page.
	document.addEventListener('click', (event) => {
		const link = event.target.closest('a[href^="#"]');
		if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
			departureRect = logoFish.getBoundingClientRect();
			departureNameRect = identityName.getBoundingClientRect();
		}
	}, true);


	let closeActiveFish = null;
	const filterButtons = [...home.querySelectorAll('[data-project-filter]')];
	const projectCards = cards.filter((card) => card.hasAttribute('data-category'));
	const moreControls = home.querySelector('.alt-more-controls');
	const moreButton = moreControls.querySelector('button');
	const projectLimit = 4;
	let selectedCategory = null;
	let projectsExpanded = false;
	let filterRevision = 0;
	let filterAnimations = [];
	async function filterProjects(category, animate = true, expanded = false) {
		if (category === selectedCategory && expanded === projectsExpanded) return;
		selectedCategory = category;
		projectsExpanded = expanded;
		const revision = ++filterRevision;
		if (closeActiveFish) closeActiveFish();
		const oldHome = home.getBoundingClientRect();
		const localPosition = (element) => ({ top: element.getBoundingClientRect().top - oldHome.top });
		const before = new Map(projectCards.filter((card) => !card.hidden)
			.map((card) => [card, localPosition(card)]));
		const lowerControls = [moreControls, home.querySelector('.alt-side-links')];
		const controlsBefore = new Map(lowerControls.filter((element) => !element.hidden)
			.map((element) => [element, localPosition(element)]));
		filterAnimations.forEach((animation) => animation.cancel());
		filterAnimations = [];
		const matches = projectCards.filter((card) => category === 'all' || card.dataset.category.split(/\s+/).includes(category));
		const visible = new Set(expanded ? matches : matches.slice(0, projectLimit));
		const shouldShow = (card) => visible.has(card);
		moreButton.setAttribute('aria-expanded', String(expanded));
		moreButton.querySelector('span').textContent = expanded ? 'Less…' : 'More…';
		const useMotion = animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		filterButtons.forEach((button) => {
			button.setAttribute('aria-pressed', String(button.dataset.projectFilter === category));
		});
		if (useMotion) {
			const leaving = [...before.keys()].filter((card) => !shouldShow(card));
			filterAnimations = leaving.map((card) => card.animate([
				{ opacity: 1, transform: 'translateY(0)' },
				{ opacity: 0, transform: 'translateY(-6px)' }
			], { duration: 120, easing: 'ease-out', fill: 'forwards' }));
			await Promise.allSettled(filterAnimations.map((animation) => animation.finished));
			if (revision !== filterRevision) return;
		}
		projectCards.forEach((card) => { card.hidden = !shouldShow(card); });
		moreControls.hidden = matches.length <= projectLimit;
		alignFilterBar();
		filterAnimations.forEach((animation) => animation.cancel());
		filterAnimations = [];
		if (!useMotion) return;
		const newHeight = home.getBoundingClientRect().height;
		const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
		filterAnimations.push(home.animate([
			{ height: `${oldHome.height}px`, clipPath: 'inset(0 -100vw 0 -100vw)' },
			{ height: `${newHeight}px`, clipPath: 'inset(0 -100vw 0 -100vw)' }
		], { duration: 420, easing }));
		function animatePosition(element, previous, delay = 0) {
			const targetTop = element.getBoundingClientRect().top - home.getBoundingClientRect().top;
			const offset = previous ? previous.top - targetTop : 10;
			filterAnimations.push(element.animate([
				{ opacity: previous ? 1 : 0, transform: `translateY(${offset}px)` },
				{ opacity: 1, transform: 'translateY(0)' }
			], {
				duration: 420,
				delay,
				easing,
				fill: 'backwards'
			}));
		}
		projectCards.filter(shouldShow).forEach((card, index) => {
			animatePosition(card, before.get(card), before.has(card) ? 0 : index * 16);
		});
		lowerControls.filter((element) => !element.hidden).forEach((element) => animatePosition(element, controlsBefore.get(element)));
	}
	filterButtons.forEach((button) => {
		button.addEventListener('click', () => filterProjects(button.dataset.projectFilter));
	});
	moreButton.addEventListener('click', () => filterProjects(selectedCategory, true, !projectsExpanded));
	filterProjects('all', false);

	home.querySelectorAll('.alt-expanding-fish').forEach((expandingFish) => {
		const project = expandingFish.closest('[data-alt-project]').dataset.altProject;
		const fixedPhotos = expandingFish.hasAttribute('data-fixed-photos');
		const readPhotoSources = () => [...new Set(
			[...document.querySelectorAll(`#${project}-section img`)]
				.map((image) => image.dataset.src || image.getAttribute('src'))
				.filter((src) => src && !src.startsWith('data:'))
		)];
		let photoSources = readPhotoSources();
		document.addEventListener('portfolio:content-updated', (event) => {
			if (event.detail.route === project) photoSources = readPhotoSources();
		});
		const photoStrip = expandingFish.querySelector('.alt-fish-photos');
		// Keep hit testing independent of the animated visual.
		const trigger = document.createElement('a');
		trigger.className = 'alt-fish-trigger';
		trigger.href = expandingFish.getAttribute('href');
		trigger.setAttribute('aria-label', expandingFish.getAttribute('aria-label'));
		const visualFish = document.createElement('span');
		visualFish.className = expandingFish.className;
		visualFish.setAttribute('aria-hidden', 'true');
		visualFish.append(...expandingFish.childNodes);
		expandingFish.replaceWith(trigger);
		expandingFish = visualFish;
		trigger.append(expandingFish);
		let closeTimer;
		let pointerInside = false;

		function closeFish() {
			clearTimeout(closeTimer);
			trigger.classList.remove('is-open', 'is-interactive');
			if (closeActiveFish === closeFish) closeActiveFish = null;
		}

		function scheduleClose() {
			clearTimeout(closeTimer);
			closeTimer = setTimeout(() => {
				if (!pointerInside && !trigger.contains(document.activeElement)) closeFish();
			}, 450);
		}



		function randomizePhotos() {
			if (!photoStrip || fixedPhotos) return;
			const shuffled = [...photoSources];
			for (let i = shuffled.length - 1; i > 0; i--) {
				const j = Math.floor(Math.random() * (i + 1));
				[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
			}
			photoStrip.replaceChildren(...shuffled.slice(0, 2).map((src) => {
				const image = document.createElement('img');
				image.addEventListener('load', fitFishBody, { once: true });
				image.src = src;
				image.alt = '';
				return image;
			}));
		}

		function openFish() {
			clearTimeout(closeTimer);
			trigger.classList.add('is-interactive');
			if (trigger.classList.contains('is-open')) return;
			if (closeActiveFish) closeActiveFish();
			closeActiveFish = closeFish;
			randomizePhotos();
			fitFishBody();
			trigger.classList.add('is-open');
		}

		function fitFishBody() {
			const head = expandingFish.querySelector('.alt-fish-head');
			const tail = expandingFish.querySelector('.alt-fish-tail');
			const page = expandingFish.closest('.site-main');
			const rightEdge = Math.min(page.getBoundingClientRect().right, document.documentElement.clientWidth) - 16;
			const baseX = trigger.getBoundingClientRect().left;
			const closedWidth = head.getBoundingClientRect().width + tail.getBoundingClientRect().width;
			const fontSize = parseFloat(getComputedStyle(expandingFish).fontSize);
			const otherFishWidth = Math.max(...[...home.querySelectorAll('.alt-project-fish')].map((fish) => {
				const fishHead = fish.querySelector('.alt-fish-head');
				const fishTail = fish.querySelector('.alt-fish-tail');
				return fishHead ? fishHead.getBoundingClientRect().width + fishTail.getBoundingClientRect().width : fish.getBoundingClientRect().width;
			}));
			const available = Math.max(0, rightEdge - baseX - closedWidth);
			const shift = Math.min(otherFishWidth + fontSize * 0.4, Math.max(0, available - 64));
			const images = [...photoStrip.querySelectorAll('img')];
			const ratios = images.map((image) => image.naturalHeight ? image.naturalWidth / image.naturalHeight : 1.5);
			const ratioSum = ratios.reduce((sum, ratio) => sum + ratio, 0);
			const availableForBody = Math.max(0, available - shift);
			const gap = Math.min(fontSize * 0.16, availableForBody / (images.length + 1));
			const spacing = gap * (images.length + 1);
			const height = ratioSum ? Math.max(0, Math.min(
				fontSize * 2.8812 * 2,
				window.innerHeight - 48,
				(availableForBody - spacing) / ratioSum
			)) : 0;
			const bodyWidth = Math.min(availableForBody, height * ratioSum + spacing);
			expandingFish.style.setProperty('--fish-photo-gap', `${gap}px`);
			expandingFish.style.setProperty('--fish-body-width', `${bodyWidth}px`);
			expandingFish.style.setProperty('--fish-photo-height', `${height}px`);
			trigger.style.setProperty('--fish-closed-width', `${closedWidth}px`);
			trigger.style.setProperty('--fish-open-width', `${closedWidth + bodyWidth + shift}px`);
			trigger.style.setProperty('--fish-shift', `${shift}px`);
			const centerY = trigger.getBoundingClientRect().top + trigger.getBoundingClientRect().height / 2;
			const halfHeight = height / 2;
			const shiftY = Math.max(16 + halfHeight - centerY, Math.min(0, window.innerHeight - 16 - halfHeight - centerY));
			trigger.style.setProperty('--fish-shift-y', `${shiftY}px`);
			trigger.style.setProperty('--fish-hit-left', `${shift + head.getBoundingClientRect().width}px`);
			trigger.style.setProperty('--fish-hit-top', `${trigger.getBoundingClientRect().height / 2 - halfHeight + shiftY}px`);
			trigger.style.setProperty('--fish-hit-width', `${bodyWidth + tail.getBoundingClientRect().width}px`);
			trigger.style.setProperty('--fish-hit-height', `${height}px`);
			images.forEach((image, index) => {
				image.style.height = `${height}px`;
				image.style.width = `${height * ratios[index]}px`;
			});
		}

		const resizeObserver = new ResizeObserver(fitFishBody);
		resizeObserver.observe(home);
		window.addEventListener('resize', fitFishBody);
		trigger.addEventListener('pointerenter', () => {
			pointerInside = true;
			openFish();
		});
		trigger.addEventListener('pointerleave', () => {
			pointerInside = false;
			trigger.classList.remove('is-interactive');
			scheduleClose();
		});
		trigger.addEventListener('focusin', openFish);
		trigger.addEventListener('focusout', () => {
			if (!pointerInside) trigger.classList.remove('is-interactive');
			scheduleClose();
		});
		photoStrip?.querySelectorAll('img').forEach((image) => image.addEventListener('load', fitFishBody, { once: true }));
		document.fonts.ready.then(fitFishBody);
		fitFishBody();
	});

	function animateLogoReturn(origin, nameOrigin) {
		// Keep both identity elements outside the section fade until Home is opaque.
		const items = [[logoFish, origin], [identityName, nameOrigin]].map(([element, start]) => {
			const overlay = document.createElement('span');
			const style = getComputedStyle(element);
			overlay.textContent = element.textContent;
			overlay.setAttribute('aria-hidden', 'true');
			Object.assign(overlay.style, {
				position: 'fixed', left: `${start.left}px`, top: `${start.top}px`,
				width: `${start.width}px`, height: `${start.height}px`,
				display: element === logoFish ? 'inline-flex' : 'block',
				alignItems: 'center', pointerEvents: 'none', margin: '0',
				fontFamily: style.fontFamily, fontSize: style.fontSize,
				fontWeight: style.fontWeight, lineHeight: style.lineHeight,
				color: style.color, whiteSpace: 'nowrap', zIndex: '9999'
			});
			document.body.append(overlay);
			element.style.visibility = 'hidden';
			return { element, overlay, start, animation: null };
		});
		let frame;
		const cleanup = () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
			items.forEach(({ element, overlay, animation }) => {
				animation?.cancel();
				overlay.remove();
				element.style.removeProperty('visibility');
			});
			if (cancelLogoReturn === cleanup) cancelLogoReturn = null;
		};
		const observer = new MutationObserver(() => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(tryStart);
		});
		function tryStart() {
			if (home.classList.contains('inactive') || !logoFish.getBoundingClientRect().width) return;
			observer.disconnect();
			items.forEach((item) => {
				const destination = item.element.getBoundingClientRect();
				item.animation = item.overlay.animate([
					{ transform: 'translate(0, 0)' },
					{ transform: `translate(${destination.left - item.start.left}px, ${destination.top - item.start.top}px)` }
				], { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
			});
			function finishWhenHomeIsVisible() {
				if (cancelLogoReturn !== cleanup) return;
				if (parseFloat(getComputedStyle(home).opacity) >= 0.999) cleanup();
				else frame = requestAnimationFrame(finishWhenHomeIsVisible);
			}
			Promise.all(items.map((item) => item.animation.finished)).then(finishWhenHomeIsVisible, () => {});
		}
		cancelLogoReturn = cleanup;
		observer.observe(home, { attributes: true, attributeFilter: ['class', 'style'] });
		frame = requestAnimationFrame(tryStart);
	}

	function holdHeaderDuringFade() {
		const outgoing = document.querySelector('.site-main > .inner > section.active:not(#home-section)');
		if (!outgoing || outgoing.style.display === 'none') return;
		routeHeader.style.height = `${routeHeader.getBoundingClientRect().height}px`;
		document.body.classList.add('logo-returning');
		const observer = new MutationObserver(() => {
			if (outgoing.style.display === 'none') release();
		});
		function release() {
			observer.disconnect();
			document.body.classList.remove('logo-returning');
			routeHeader.style.removeProperty('height');
			if (releaseHeaderHold === release) releaseHeaderHold = null;
		}
		releaseHeaderHold = release;
		observer.observe(outgoing, { attributes: true, attributeFilter: ['style'] });
	}

	function updateHomeChrome() {
		if (cancelLogoReturn) cancelLogoReturn();
		if (releaseHeaderHold) releaseHeaderHold();
		const hash = window.location.hash;
		if (closeActiveFish) closeActiveFish();
		const isHome = !hash || hash === '#home';
		const wasInHeader = identityRow.parentElement === routeHeader;
		const origin = departureRect || logoFish.getBoundingClientRect();
		const nameOrigin = departureNameRect || identityName.getBoundingClientRect();
		departureRect = null;
		departureNameRect = null;
		if (isHome && wasInHeader) holdHeaderDuringFade();
		document.body.classList.toggle('alt-home-active', isHome);

		if (isHome) logoHomeMarker.after(identityRow);
		else routeHeader.append(identityRow);
		logoFish.setAttribute('href', isHome ? '#about' : '#home');
		logoFish.setAttribute('aria-label', isHome ? 'About Nathan S. Chen and CV' : 'Return to homepage');

		if (wasInHeader === isHome && origin.width && origin.height
			&& !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			if (isHome) {
				animateLogoReturn(origin, nameOrigin);
				return;
			}
			[[logoFish, origin], [identityName, nameOrigin]].forEach(([element, start]) => {
				element.getAnimations().forEach((animation) => animation.cancel());
				const destination = element.getBoundingClientRect();
				if (!destination.width || !destination.height) return;
				const base = getComputedStyle(element).transform;
				const restingTransform = base === 'none' ? '' : base;
				element.animate([
					{ transform: `translate(${start.left - destination.left}px, ${start.top - destination.top}px) ${restingTransform}` },
					{ transform: restingTransform || 'translate(0, 0)' }
				], { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
			});
		}
	}

	function setCurrent(project) {
		links.forEach((link) => {
			const isCurrent = link.dataset.altNav === project;
			link.dataset.current = String(isCurrent);
			if (isCurrent) link.setAttribute('aria-current', 'true');
			else link.removeAttribute('aria-current');
		});
	}

	cards.forEach((card) => {
		const project = card.dataset.altProject;
		card.addEventListener('mouseenter', () => setCurrent(project));
		card.addEventListener('focusin', () => setCurrent(project));
	});

	if ('IntersectionObserver' in window) {
		const visibleCards = new Map();
		const observer = new IntersectionObserver((entries) => {
			entries.forEach((entry) => {
				if (entry.isIntersecting) visibleCards.set(entry.target, entry.intersectionRatio);
				else visibleCards.delete(entry.target);
			});

			const current = [...visibleCards.entries()]
				.sort((a, b) => b[1] - a[1])[0]?.[0];

			if (current) setCurrent(current.dataset.altProject);
		}, {
			rootMargin: '-20% 0px -35% 0px',
			threshold: [0.1, 0.25, 0.5, 0.75]
		});

		cards.forEach((card) => observer.observe(card));
	}

	links.forEach((link) => {
		link.addEventListener('mouseenter', () => setCurrent(link.dataset.altNav));
		link.addEventListener('focus', () => setCurrent(link.dataset.altNav));
	});

	window.addEventListener('hashchange', updateHomeChrome);
	updateHomeChrome();
	setCurrent('client');
})();
