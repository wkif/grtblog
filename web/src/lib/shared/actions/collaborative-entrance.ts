import { backOut, cubicOut } from 'svelte/easing';
import { composeContent } from './compose-content';
import { composeText } from './compose-text';
import { portal } from './portal';

const unit = (t: number) => Math.max(0, Math.min(t, 1));
const ease = (t: number) => t * t * (3 - 2 * t);

const titleStart = 0.72;
const resizeTime = 440;
const scaleAt = (time: number) => titleStart + (1 - titleStart) * backOut(unit(time / resizeTime));

type Handle = {
	at: number;
	left: number;
	top: number;
	width: number;
	height: number;
};

type Cue = {
	actor: HTMLElement;
	at: number;
	done: number;
	color: string;
	handle?: Handle;
	paint(time: number, scroll: number): boolean;
	reset(): void;
};

// A frame grows with the drag. Text has only a caret; show measurements on
// large objects and during the title resize, not on every line of copy.
function selection(
	actor: HTMLElement,
	rect: DOMRect,
	kind: string,
	compact: boolean,
	assistant?: Cue
) {
	const box = actor.querySelector<HTMLElement>('.selection')!;
	box.hidden = kind !== 'title' && kind !== 'frame';
	if (box.hidden) return;
	const badge = actor.querySelector<HTMLElement>('.dimensions')!;
	const { left, top, width, height } = rect;
	const measure = !compact && width >= 100 && height >= 48 && top >= 32;
	box.style.left = `${left - 4}px`;
	box.style.top = `${top - 4}px`;
	box.style.setProperty('--handle-color', assistant?.color ?? 'var(--accent)');
	let lastExtent = -1;
	let lastOffset = NaN;

	return (extent: number, opacity: number, resizing: boolean, offset: number) => {
		if (offset !== lastOffset) {
			box.style.transform = `translateY(${offset}px)`;
			lastOffset = offset;
		}
		box.style.opacity = String(opacity);
		box.toggleAttribute('data-guides', resizing);
		badge.hidden = !measure || (kind === 'title' ? !resizing : extent < 0.38);
		if (extent === lastExtent) return;
		lastExtent = extent;
		const w = width * extent;
		const h = height * extent;
		box.style.width = `${w + 8}px`;
		box.style.height = `${h + 8}px`;
		if (measure) badge.textContent = `${Math.round(w)} × ${Math.round(h)}`;
	};
}

function copyRange(target: HTMLElement) {
	const kind = target.dataset.compose ?? target.parentElement!.dataset.composeItems;
	if (kind === 'frame' || kind === 'chart') return;
	// Album tags and the cover's fallback initial belong to the artwork.
	const range = document.createRange();
	range.selectNodeContents(kind === 'photo' ? target.children[1] : target);
	return range;
}

function plan(
	target: HTMLElement,
	actor: HTMLElement,
	index: number,
	intro: boolean,
	compact: boolean,
	writer?: { highlight: Highlight; segmenter: Intl.Segmenter },
	range?: Range,
	assistant?: Cue
): Cue | undefined {
	const rect = target.getBoundingClientRect();
	const { left, top, width, height } = rect;
	const viewportWidth = innerWidth;
	const viewportHeight = innerHeight;
	if (!width || !height || top >= viewportHeight || top + height <= 0) return;

	const kind = target.dataset.compose ?? target.parentElement!.dataset.composeItems!;
	const title = kind === 'title';
	const draw = kind === 'frame';
	const pointer = actor.querySelector<HTMLElement>('.pointer')!;
	const paintBox = selection(actor, rect, kind, compact, assistant);
	const copy = intro && writer ? copyRange(target) : range;
	const text = writer && copy ? composeText(copy, writer.highlight, writer.segmenter) : undefined;
	const content =
		!intro && kind !== 'type' ? composeContent(target, rect, actor, kind, text) : undefined;
	if (!intro && !content && !text) return;
	const initialScale = title ? titleStart : 1;
	const startX =
		content?.start.x ?? (text ? left + (text.start.x - left) * initialScale : left - 4);
	const startY = content?.start.y ?? (text ? top + (text.start.y - top) * initialScale : top - 4);
	const direction = index % 2 ? 1 : -1;
	const reach = intro ? Math.min(420, viewportWidth * 0.42) : 145;
	const fromX = Math.max(-40, Math.min(viewportWidth + 40, startX + direction * reach));
	const fromY = startY + (index < 2 ? -1 : 1) * (intro ? 155 : 80);
	const distance = Math.hypot(startX - fromX, startY - fromY);
	const travel = 140 + 65 * Math.log2(1 + distance / 48);
	const bend = -direction * Math.min(60, distance / 7);
	const origin = scrollY;
	const delay = index * (intro ? 125 : 60);
	const work = content?.duration ?? text?.duration ?? (draw ? 560 : 800);
	const done = delay + travel + work;
	// The portrait editor takes the handle as the writer finishes. Both use
	// the same clock and geometry, including the small snap past the final size.
	const grip = title
		? { at: Math.max(done + 200, (assistant?.done ?? 0) + 440), left, top, width, height }
		: undefined;
	if (grip && assistant) assistant.handle = grip;
	const boxEnd = grip ? grip.at + resizeTime : done;
	let tool = '';

	pointer.removeAttribute('data-tool');
	actor.hidden = true;
	if (intro) target.style.opacity = '0';

	return {
		actor,
		at: 0,
		done,
		color: actor.style.getPropertyValue('--accent'),
		handle: assistant ? undefined : grip,
		paint(time, scroll) {
			const elapsed = time - this.at;
			const offset = origin - scroll;
			const hand = this.handle;
			const pointerEnd = hand ? hand.at + resizeTime : done;
			if (
				elapsed >= Math.max(boxEnd, pointerEnd) + 380 ||
				top + offset >= viewportHeight ||
				top + height + offset <= 0
			)
				return false;
			if (elapsed < delay) return true;
			actor.hidden = false;
			const t = elapsed - delay - travel;
			const progress = unit(t / work);
			const scale = grip ? scaleAt(elapsed - grip.at) : 1;
			const extent = draw ? ease(progress) : scale;

			if (intro) {
				if (t >= 0) target.style.opacity = '';
				if (title) target.style.scale = String(scale);
				if (!text) {
					const inset = (1 - ease(progress)) * 100;
					target.style.clipPath = progress === 1 ? '' : `inset(0 ${inset}% ${draw ? inset : 0}% 0)`;
				}
			}

			paintBox?.(
				extent,
				unit(t / 85) * (1 - unit((elapsed - boxEnd - 60) / 180)),
				!!grip && elapsed >= grip.at - 40,
				offset
			);

			// Clear the writer's label before the other cursor reaches the handle.
			const depart = ease(
				unit(assistant ? (elapsed - done) / 200 : (elapsed - pointerEnd - 90) / 290)
			);
			const caret =
				content?.advance(progress, offset, 1 - depart, unit(1 + t / travel)) ??
				text?.advance(progress);
			let x: number;
			let y: number;
			let next = content?.tool ?? (draw ? 'frame' : 'type');
			if (draw) {
				x = left - 4 + (width + 8) * extent;
				y = top - 4 + (height + 8) * extent;
			} else {
				x = caret ? left + (caret.x - left) * scale : left + width * ease(progress);
				y = caret ? top + (caret.y - top) * scale : top + height / 2;
			}

			if (t < 0) {
				const p = cubicOut(unit(1 + t / travel));
				x = fromX + (startX - fromX) * p;
				y = fromY + (startY - fromY) * p + bend * Math.sin(Math.PI * p);
				next = '';
			} else if (hand && elapsed >= done) {
				const transfer = hand === grip ? 200 : 360;
				const p = ease(unit(1 + (elapsed - hand.at) / transfer));
				const size = scaleAt(elapsed - hand.at);
				const arc = 44 * Math.sin(Math.PI * p);
				x += (hand.left + hand.width * size + 4 - x) * p + (compact ? arc : 0);
				y += (hand.top + hand.height * size + 4 - y) * p - (compact ? 0 : arc);
				next = p === 1 ? 'resize' : '';
			}
			if (depart > 0) {
				x += direction * 48 * depart;
				y += (index % 3 ? -32 : 26) * depart;
				next = '';
			}

			if (next !== tool) {
				tool = next;
				if (tool) pointer.dataset.tool = tool;
				else delete pointer.dataset.tool;
			}
			pointer.toggleAttribute('data-flip', x > viewportWidth - 76);
			const nearBottom = y + offset > viewportHeight - 48;
			const firstLine = !intro && next === 'type' && y < top + height / 2 && y + offset > 44;
			pointer.toggleAttribute('data-above', nearBottom || firstLine);
			pointer.style.transform = `translate3d(${x}px, ${y + offset}px, 0)`;
			pointer.style.opacity = String(unit((elapsed - delay) / 100) * (1 - depart));
			return true;
		},
		reset() {
			actor.hidden = true;
			text?.clear();
			content?.clear();
			if (kind === 'signature') target.dataset.signatureMotion = 'loop';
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
	const pending = new Map<HTMLElement, Range | undefined>();
	const jobs: Cue[] = [];
	let observer: IntersectionObserver | undefined;
	let signature: HTMLElement | undefined;
	let timer = 0;
	let frame = 0;
	let opening = !location.hash && hero.getBoundingClientRect().bottom > 0;
	const available = Array.from(layer.children) as HTMLElement[];
	for (const actor of available) actor.hidden = true;
	let elapsed = 0;
	let previous = 0;
	const canType =
		'highlights' in CSS &&
		typeof Highlight !== 'undefined' &&
		'add' in Highlight.prototype &&
		typeof Intl.Segmenter !== 'undefined';
	const writer = canType
		? {
				highlight: new Highlight(),
				segmenter: new Intl.Segmenter(undefined, { granularity: 'grapheme' })
			}
		: undefined;

	// Reserve the final line wrapping as soon as a target enters the viewport.
	// Queued text must not flash fully written before an editor becomes available.
	function enqueue(target: HTMLElement) {
		const range = writer && copyRange(target);
		if (writer && range) {
			writer.highlight.add(range);
			if (writer.highlight.size === 1) CSS.highlights.set('home-untyped', writer.highlight);
		}
		pending.set(target, range);
	}

	function dequeue(target: HTMLElement) {
		const range = pending.get(target);
		if (range) writer?.highlight.delete(range);
		pending.delete(target);
		return range;
	}

	function retire(job: Cue) {
		job.reset();
		available.push(job.actor);
	}

	function settle() {
		opening = false;
		clearTimeout(timer);
		timer = 0;
		cancelAnimationFrame(frame);
		frame = 0;
		layer.hidden = true;
		hero.dataset.ready = '';
		for (const job of jobs) retire(job);
		jobs.length = 0;
		elapsed = 0;
		if (!writer?.highlight.size) CSS.highlights?.delete('home-untyped');
	}

	// Yield the current viewport to the reader, not the rest of the page.
	function interrupt() {
		// A queued signature has no running cue to release it during settle().
		if (signature && pending.has(signature)) {
			observer?.unobserve(signature);
			signature.dataset.signatureMotion = 'loop';
		}
		pending.clear();
		writer?.highlight.clear();
		settle();
	}

	function destroy() {
		controller.abort();
		observer?.disconnect();
		interrupt();
		if (signature) delete signature.dataset.signatureMotion;
		outlet.destroy();
	}

	const capacity = () => (compact.matches ? 3 : layer.childElementCount);

	// Give queued copy to the next free writer instead of waiting for the
	// longest pen stroke or caption in the previous group to finish.
	function schedule() {
		if (opening || timer || !pending.size || jobs.length >= capacity() || document.hidden) return;
		timer = window.setTimeout(() => play(false), 32);
	}

	// Give each visible column an editor before assigning another to the same list.
	function priority(target: HTMLElement) {
		if (target.parentElement?.dataset.composeItems && target.previousElementSibling) return 2;
		return target.dataset.compose === 'stamp' ? 1 : 0;
	}

	function play(intro: boolean) {
		timer = 0;
		const slots = intro ? available.length : capacity() - jobs.length;
		const targets = intro
			? hero.querySelectorAll<HTMLElement>('[data-compose]')
			: pending.size > slots
				? Array.from(pending.keys()).sort((a, b) => priority(a) - priority(b))
				: pending.keys();
		let added = 0;
		for (const target of targets) {
			const range = intro ? undefined : dequeue(target);
			if (target.contains(document.activeElement)) continue;
			const assistant = intro && target.dataset.compose === 'title' ? jobs[0] : undefined;
			const job = plan(
				target,
				available[0],
				added,
				intro,
				compact.matches,
				writer,
				range,
				assistant
			);
			if (!job) continue;
			available.shift();
			job.at = elapsed;
			observer?.unobserve(target);
			jobs.push(job);
			if (++added === slots) break;
		}
		if (!jobs.length) return settle();
		if (writer?.highlight.size) CSS.highlights.set('home-untyped', writer.highlight);
		hero.dataset.ready = '';
		layer.hidden = false;
		if (frame) return;
		previous = performance.now();
		frame = requestAnimationFrame(tick);
	}

	function tick(now: number) {
		const speed = compact.matches ? 1.55 : opening ? 1 : 1.26;
		const pace = !opening && pending.size ? speed * 1.3 : speed;
		// A busy hydration frame must not skip a collaborator's entire stroke.
		elapsed += Math.max(0, Math.min(now - previous, 80)) * pace;
		previous = now;
		const scroll = scrollY;
		for (let i = jobs.length - 1; i >= 0; i--) {
			const job = jobs[i];
			if (!job.paint(elapsed, scroll)) {
				retire(job);
				jobs.splice(i, 1);
			}
		}
		if (jobs.length) frame = requestAnimationFrame(tick);
		else settle();
		schedule();
	}

	function startHero() {
		if (!opening || frame || document.hidden) return;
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
					if (entry.isIntersecting && entry.intersectionRatio >= 0.2) enqueue(target);
					else dequeue(target);
				}
				schedule();
			},
			{ threshold: 0.2 }
		);
		const targets = document.querySelectorAll<HTMLElement>(
			'[data-compose-scene]:not([data-compose-scene="intro"]) [data-compose], [data-compose-items] > *'
		);
		for (const target of targets) {
			if (target.dataset.compose === 'signature') {
				signature = target;
				signature.dataset.signatureMotion = 'pen';
			}
			observer.observe(target);
		}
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
			else if (opening) startHero();
			else schedule();
		},
		{ signal }
	);
	motion.addEventListener('change', destroy, { signal });
	return { destroy };
}
