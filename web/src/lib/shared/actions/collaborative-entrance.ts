import { cubicIn, cubicOut } from 'svelte/easing';
import { composeText } from './compose-text';
import { portal } from './portal';

const unit = (t: number) => Math.max(0, Math.min(t, 1));
const ease = (t: number) => t * t * (3 - 2 * t);

type Cue = {
	paint(elapsed: number, offset: number): boolean;
	reset(): void;
};

function plan(
	target: HTMLElement,
	actor: HTMLElement,
	index: number,
	intro: boolean,
	highlight?: Highlight
): Cue | undefined {
	const { left, top, width, height } = target.getBoundingClientRect();
	if (!width || !height || top >= innerHeight || top + height <= 0) return;

	const box = actor.querySelector<HTMLElement>('.selection')!;
	const badge = actor.querySelector<HTMLElement>('.dimensions')!;
	const pointer = actor.querySelector<HTMLElement>('.pointer')!;
	const title = target.dataset.compose === 'title';
	const draw = target.dataset.compose === 'frame';
	const text = !draw && highlight ? composeText(target, highlight) : undefined;
	const initialScale = title ? 0.68 : 1;
	const startX = text ? left + (text.start.x - left) * initialScale : left - 4;
	const startY = text ? top + (text.start.y - top) * initialScale : top - 4;
	const fromX = index % 2 ? innerWidth + 60 : -60;
	const fromY = title ? -40 : top + (index % 2 ? -110 : 150);
	const distance = Math.hypot(startX - fromX, startY - fromY);
	const travel = 140 + 65 * Math.log2(1 + distance / 48);
	const bend = (index % 2 ? -1 : 1) * Math.min(90, distance / 8);
	const work = text?.duration ?? (draw ? 540 : 900);
	const release = work + (title ? 540 : 0) + 120;
	const end = release + 470;
	const delay = index * (intro ? 140 : 90);
	let tool = '';

	box.toggleAttribute('data-guides', title);
	box.style.left = `${left - 4}px`;
	box.style.top = `${top - 4}px`;
	pointer.removeAttribute('data-tool');
	actor.hidden = true;
	if (intro) target.style.opacity = '0';

	return {
		paint(elapsed, offset) {
			const t = elapsed - delay - travel;
			if (t >= end || top + offset >= innerHeight || top + height + offset <= 0) return false;
			if (elapsed < delay) return true;
			actor.hidden = false;
			const arrival = unit(1 + t / travel);
			const progress = unit(t / work);
			const depart = unit((t - release) / 470);
			const grow = ease(unit((t - work - 150) / 390));
			const scale = initialScale + (1 - initialScale) * grow;
			const extent = draw ? ease(progress) : scale;
			const w = width * extent;
			const h = height * extent;
			const caret = text?.advance(progress);

			if (intro) {
				if (t >= 0) target.style.opacity = '';
				if (title) target.style.scale = String(scale);
				if (!text) {
					const inset = (1 - ease(progress)) * 100;
					target.style.clipPath = progress === 1 ? '' : `inset(0 ${inset}% ${draw ? inset : 0}% 0)`;
				}
			}

			box.style.transform = `translateY(${offset}px)`;
			box.style.opacity = String(unit(t / 95) * (1 - unit(depart * 2.5)));
			box.style.width = `${w + 8}px`;
			box.style.height = `${h + 8}px`;
			const dimensions = `${Math.round(w)} × ${Math.round(h)}`;
			if (badge.textContent !== dimensions) badge.textContent = dimensions;

			// Type at the current grapheme, then take the lower-right handle to resize the title.
			const grip = title ? ease(unit((t - work) / 150)) : 0;
			let x = caret ? left + (caret.x - left) * scale : left + width * ease(progress);
			let y = caret ? top + (caret.y - top) * scale : top + height / 2;
			if (draw) {
				x = left - 4 + (width + 8) * extent;
				y = top - 4 + (height + 8) * extent;
			} else if (title) {
				x += (left + w + 4 - x) * grip;
				y += (top + h + 4 - y) * grip;
			}

			if (t < 0) {
				const p = cubicOut(arrival);
				x = fromX + (startX - fromX) * p;
				y = fromY + (startY - fromY) * p + bend * Math.sin(Math.PI * p);
			} else if (depart > 0) {
				const p = cubicIn(depart);
				x += ((x < innerWidth / 2 ? -80 : innerWidth + 80) - x) * p;
				y += bend * Math.sin(Math.PI * depart);
			}
			const next = t < 0 || depart > 0 ? '' : draw ? 'frame' : grip > 0 ? 'resize' : 'type';
			if (next !== tool) {
				tool = next;
				if (tool) pointer.dataset.tool = tool;
				else delete pointer.dataset.tool;
			}
			pointer.toggleAttribute('data-flip', x > innerWidth - 80);
			pointer.style.transform = `translate3d(${x}px, ${y + offset}px, 0)`;
			pointer.style.opacity = String(1 - depart ** 3);
			return true;
		},
		reset() {
			actor.hidden = true;
			text?.advance(1);
			if (!intro) return;
			target.style.opacity = '';
			target.style.scale = '';
			target.style.clipPath = '';
		}
	};
}

/** A page mount owns one pool of pointers. Only targets that start playing are retired. */
export function collaborativeEntrance(layer: HTMLElement) {
	const page = layer.parentElement!;
	const hero = page.querySelector<HTMLElement>('[data-compose-scene="intro"]')!;
	const motion = matchMedia('(prefers-reduced-motion: reduce)');
	if (motion.matches || document.documentElement.dataset.navType === 'back') {
		hero.dataset.ready = '';
		return;
	}

	const compact = matchMedia('(width < 48rem), (pointer: coarse)');
	const outlet = portal(layer);
	const controller = new AbortController();
	const { signal } = controller;
	const pending = new Set<HTMLElement>();
	const jobs: Cue[] = [];
	let observer: IntersectionObserver | undefined;
	let timer = 0;
	let frame = 0;
	let opening = !location.hash && !document.hidden && hero.getBoundingClientRect().bottom > 0;
	const canType =
		'highlights' in CSS &&
		typeof Highlight !== 'undefined' &&
		'add' in Highlight.prototype &&
		typeof Intl.Segmenter !== 'undefined';

	function settle() {
		opening = false;
		clearTimeout(timer);
		timer = 0;
		cancelAnimationFrame(frame);
		frame = 0;
		layer.hidden = true;
		hero.dataset.ready = '';
		for (const job of jobs) job.reset();
		jobs.length = 0;
		CSS.highlights?.delete('home-untyped');
	}

	// Yield the current viewport to the reader, not the rest of the page.
	function interrupt() {
		pending.clear();
		settle();
	}

	function destroy() {
		controller.abort();
		observer?.disconnect();
		interrupt();
		outlet.destroy();
	}

	function schedule() {
		if (opening || frame || timer || !pending.size || document.hidden) return;
		timer = window.setTimeout(() => play(false), 90);
	}

	function play(intro: boolean) {
		let highlight: Highlight | undefined;
		const targets = intro ? hero.querySelectorAll<HTMLElement>('[data-compose]') : pending;
		const capacity = !intro && compact.matches ? 3 : layer.childElementCount;
		for (const actor of layer.children) (actor as HTMLElement).hidden = true;
		for (const target of targets) {
			if (!intro) pending.delete(target);
			if (target.contains(document.activeElement)) continue;
			const actor = layer.children[jobs.length] as HTMLElement;
			if (canType && target.dataset.compose !== 'frame') highlight ??= new Highlight();
			const job = plan(target, actor, jobs.length, intro, highlight);
			if (!job) continue;
			observer?.unobserve(target);
			jobs.push(job);
			if (jobs.length === capacity) break;
		}
		if (!jobs.length) return settle();
		if (highlight?.size) CSS.highlights.set('home-untyped', highlight);
		hero.dataset.ready = '';
		layer.hidden = false;
		const origin = scrollY;
		const speed = compact.matches ? 1.7 : intro ? 1 : 1.3;
		let elapsed = 0;
		let previous = performance.now();
		function tick(now: number) {
			// A busy hydration frame must not skip a collaborator's entire stroke.
			elapsed += Math.max(0, Math.min(now - previous, 80)) * speed;
			previous = now;
			// All geometry is measured once per batch. Keep frames anchored while scrolling.
			const offset = origin - scrollY;
			for (let i = jobs.length - 1; i >= 0; i--) {
				const job = jobs[i];
				if (!job.paint(elapsed, offset)) {
					job.reset();
					jobs.splice(i, 1);
				}
			}
			if (!jobs.length) {
				settle();
				schedule();
				return;
			}
			frame = requestAnimationFrame(tick);
		}
		frame = requestAnimationFrame(tick);
	}

	function startHero() {
		if (!opening || frame) return;
		clearTimeout(timer);
		play(true);
	}

	if (opening) {
		timer = window.setTimeout(startHero, 400);
		void document.fonts.ready.then(startHero);
	} else {
		hero.dataset.ready = '';
	}

	// Observe individual elements: a long grid can span several screens on mobile.
	if ('IntersectionObserver' in window) {
		observer = new IntersectionObserver(
			(entries) => {
				if (signal.aborted) return;
				for (const entry of entries) {
					const target = entry.target as HTMLElement;
					if (entry.isIntersecting) pending.add(target);
					else pending.delete(target);
				}
				schedule();
			},
			{ rootMargin: '0px 0px -48px 0px' }
		);
		const targets = document.querySelectorAll<HTMLElement>(
			'[data-compose-scene]:not([data-compose-scene="intro"]) [data-compose]'
		);
		for (const target of targets) observer.observe(target);
	}

	window.addEventListener(
		'scroll',
		() => {
			if (!opening || scrollY === 0) return;
			settle();
			schedule();
		},
		{ signal, passive: true }
	);
	window.addEventListener(
		'resize',
		() => {
			settle();
			schedule();
		},
		{ signal }
	);
	window.addEventListener('pagehide', interrupt, { signal });
	window.addEventListener('pointerdown', interrupt, { signal, capture: true, passive: true });
	window.addEventListener('keydown', interrupt, { signal, capture: true });
	page.addEventListener('focusin', interrupt, { signal });
	document.addEventListener(
		'visibilitychange',
		() => {
			if (document.hidden) settle();
			else schedule();
		},
		{ signal }
	);
	motion.addEventListener('change', destroy, { signal });
	return { destroy };
}
