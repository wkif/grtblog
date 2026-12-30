import type { composeText } from './compose-text';

// All paths are local to the measured element. The same playhead moves the
// collaborator and the real content; cancelling restores its original styles.
export function composeContent(
	target: HTMLElement,
	rect: DOMRect,
	actor: HTMLElement,
	kind: string,
	text: ReturnType<typeof composeText>
) {
	const ink = actor.querySelector<SVGPathElement>('.ink path')!;
	const { width: w, height: h } = rect;
	const tracks: { anim: Animation; from: number; to: number }[] = [];
	let duration = 850;
	let tool = 'grab';
	let order: 'before' | 'during' | 'after' = 'during';
	let trace = false;
	let d = '';
	let left = rect.left;
	let top = rect.top;
	let scale = 1;

	function animate(element: Element, frames: Keyframe[], from = 0, to = 1, easing = 'ease-out') {
		const anim = element.animate(frames, {
			duration: (to - from) * 1000,
			delay: from * 1000,
			easing,
			fill: 'both'
		});
		anim.pause();
		tracks.push({ anim, from, to });
	}

	function place(element: Element, transform: string, from = 0, to = 1) {
		animate(
			element,
			[
				{ transform, opacity: 0.45 },
				{ transform: 'none', opacity: 1 }
			],
			from,
			to,
			'cubic-bezier(0.22, 1.4, 0.36, 1)'
		);
	}

	switch (kind) {
		case 'feature':
		case 'article':
		case 'note': {
			// Mark the actual headline rather than the full width of the card.
			const title = target.querySelector<HTMLElement>('.title-underline')!;
			const bounds = title.getBoundingClientRect();
			const x = bounds.left - left;
			const y = bounds.bottom - top + 3;
			const width = Math.min(w - x - 2, Math.max(42, bounds.width));
			const note = kind === 'note';
			order = 'after';
			tool = 'pen';
			trace = true;
			d = `M${x - 2} ${y} q${width * 0.45} -4 ${width} 0 l${-width * 0.24} 3`;
			if (kind === 'feature') {
				duration = 1100;
				place(target, 'perspective(720px) translateY(24px) rotateX(-8deg)', 0, 0.6);
				place(target.querySelector('.home-item-content p')!, 'translateY(-10px)', 0.4, 0.92);
			} else {
				place(
					target.querySelector('.home-item-content')!,
					`translateX(${note ? 20 : -20}px)`,
					0,
					0.45
				);
			}
			animate(title, [
				{ color: 'inherit' },
				{ color: 'var(--color-jade-600)' },
				{ color: 'inherit' }
			]);
			animate(
				target.querySelector('.home-item-arrow')!,
				[
					{ transform: 'translateX(-5px)' },
					{ transform: 'translateX(6px)', opacity: 1 },
					{ transform: 'none' }
				],
				0.48,
				1
			);
			break;
		}
		case 'journey': {
			order = 'before';
			// Lead out of the thumbnail and land at the location pin.
			const thumb = target.firstElementChild!;
			const info = target.lastElementChild!;
			const image = thumb.getBoundingClientRect();
			const pin = info.lastElementChild!.querySelector('svg')!.getBoundingClientRect();
			const x = pin.left + pin.width / 2 - left;
			const y = pin.top + pin.height / 2 - top;
			const start = image.top - top + image.height * 0.68;
			d = `M8 ${start} C30 ${start - 52} ${x - 52} ${y + 28} ${x} ${y}`;
			tool = 'pen';
			trace = true;
			place(thumb, 'translateY(12px) scale(0.68) rotate(-9deg)', 0, 0.54);
			for (const [i, row] of Array.from(info.children).entries()) {
				place(row, 'translateX(-16px)', i * 0.23, i * 0.23 + 0.48);
			}
			break;
		}
		case 'photo': {
			order = 'before';
			const [cover, caption, tag] = target.children;
			duration = 1080;
			d = `M${w * 0.08} ${h / 2} H${w}`;
			// Reveal the image, not the link hit area. Works for a letter cover as well.
			animate(
				cover,
				[
					{ clipPath: 'inset(0 92% 0 0)', filter: 'grayscale(1)' },
					{ clipPath: 'inset(0 0% 0 0)', filter: 'grayscale(0)' }
				],
				0,
				1,
				'linear'
			);
			place(caption, 'translateY(24px)', 0.45, 1);
			place(tag, 'rotate(-12deg) scale(1.45)', 0.18, 0.7);
			break;
		}
		case 'stamp': {
			duration = 700;
			if (!text) d = `M${w / 2} ${h / 2 - 22} v25 v-3`;
			const icon = target.querySelector('svg')!;
			place(icon, 'scale(0.35) rotate(-55deg)', 0, 0.75);
			place(target.lastElementChild!, 'translateY(12px) scale(0.88)', 0.24, 1);
			break;
		}
		case 'chart': {
			const columns = target.children;
			if (!columns.length) return;
			duration = 1450;
			tool = 'pen';
			trace = true;
			d = `M0 ${h / 2}`;
			for (let i = 0; i < columns.length; i++) {
				const column = columns[i];
				const [posts, moments] = column.children;
				const up = posts.getBoundingClientRect().height;
				const down = moments.getBoundingClientRect().height;
				const at = (i + 0.5) / columns.length;
				d += ` L${at * w} ${h / 2 + down - up}`;
				animate(
					column,
					[
						{ transform: 'scaleY(0.05)', opacity: 0.3 },
						{ transform: 'scaleY(1.18)' },
						{ transform: 'scaleY(1)', opacity: 1 }
					],
					Math.max(0, at - 0.12),
					Math.min(1, at + 0.14)
				);
			}
			d += ` L${w} ${h / 2}`;
			break;
		}
		case 'signature': {
			order = 'after';
			const svg = target.querySelector<SVGSVGElement>('.kif-signature')!;
			const bounds = svg.getBoundingClientRect();
			left = bounds.left;
			top = bounds.top;
			scale = bounds.width / svg.viewBox.baseVal.width;
			const stroke = svg.querySelector<SVGPathElement>('.mask-stroke')!;
			d = stroke.getAttribute('d')!;
			duration = 1360;
			tool = 'pen';
			const draw = [{ strokeDashoffset: '1' }, { strokeDashoffset: '0' }];
			animate(stroke, draw, 0, 1, 'linear');
			animate(svg.querySelector('.detail')!, draw, 0.74, 0.92);
			animate(svg.querySelector('.i-dot')!, draw, 0.92, 1);
			break;
		}
		case 'buttons':
		case 'stack':
		case 'row': {
			// Follow the actual spacing of the items, including wrapped footer links.
			const items = target.children;
			if (!items.length) return;
			duration = 650 + Math.min(items.length, 6) * 100;
			for (let i = 0; i < items.length; i++) {
				const item = items[i];
				if (!text) {
					const bounds = item.getBoundingClientRect();
					const x = bounds.left - left + (kind === 'stack' ? 5 : bounds.width / 2);
					const y = bounds.top - top + bounds.height / 2;
					d += `${i ? 'L' : 'M'}${x} ${y}`;
				}
				const at = (i / Math.max(1, items.length - 1)) * 0.62;
				if (kind === 'buttons') {
					// Keep the button's hit area stationary even mid-gesture.
					place(item.lastElementChild!, `translateX(${i ? 14 : -14}px)`, at, at + 0.38);
					animate(
						item,
						[
							{ boxShadow: '0 0 0 0 rgb(20 184 166 / 0.38)' },
							{ boxShadow: '0 0 0 10px transparent' }
						],
						at,
						at + 0.38
					);
					place(
						item.querySelector('svg')!,
						'translateY(-9px) rotate(-36deg) scale(1.6)',
						at,
						at + 0.38
					);
				} else {
					place(item, kind === 'stack' ? 'translateX(-18px)' : 'translateY(14px)', at, at + 0.38);
				}
			}
			if (!text && items.length === 1) d += 'h12';
			break;
		}
		default:
			return;
	}

	let previous = 0;
	function seek(progress: number) {
		if (progress === previous) return;
		// A chart may have dozens of columns; seek only the active wave.
		for (const track of tracks) {
			if (progress >= track.from && previous < track.to) track.anim.currentTime = progress * 1000;
		}
		previous = progress;
	}

	function clear() {
		for (const track of tracks) track.anim.cancel();
		ink.style.opacity = '';
	}

	// For labels, buttons and lists, the text itself supplies the cursor path.
	if (text && order === 'during') {
		return {
			duration: text.duration,
			tool: 'type',
			start: text.start,
			advance(progress: number) {
				seek(progress);
				return text.advance(progress);
			},
			clear
		};
	}

	ink.setAttribute('d', d);
	const length = ink.getTotalLength();
	function position(progress: number) {
		const point = ink.getPointAtLength(length * progress);
		point.x = left + point.x * scale;
		point.y = top + point.y * scale;
		return point;
	}

	// Unfold a photo before typing its caption; write a headline before underlining it.
	const typeFirst = text && order === 'after';
	const moveTime = text ? duration * 0.65 : duration;
	const transfer = 140;
	const total = text ? moveTime + transfer + text.duration : moveTime;
	const firstEnd = typeFirst ? text.duration : moveTime;
	const secondStart = firstEnd + transfer;
	const bridge = { x: 0, y: 0 };
	let lastPosition = 0;
	let point = position(0);

	return {
		duration: total,
		tool: typeFirst ? 'type' : tool,
		start: typeFirst ? text.start : point,
		advance(fraction: number, offset: number, opacity: number, arrival: number) {
			const elapsed = fraction * total;
			const first = Math.min(1, elapsed / firstEnd);
			const second = text ? Math.max(0, (elapsed - secondStart) / (total - secondStart)) : 0;
			const progress = typeFirst ? second : first;
			// Cards settle on arrival, but the pen waits until the title is complete.
			seek(typeFirst && trace ? arrival : progress);
			if (trace) {
				ink.style.transform = `translate(${left}px, ${top + offset}px)`;
				ink.style.strokeDashoffset = String(1 - progress);
				ink.style.opacity = String(opacity);
			}
			if (progress !== lastPosition) {
				point = position(progress);
				lastPosition = progress;
			}
			if (!text) return point;
			const caret = text.advance(typeFirst ? first : second);
			const from = typeFirst ? caret : point;
			const to = typeFirst ? point : caret;
			if (elapsed <= firstEnd) return from;
			if (elapsed >= secondStart) {
				this.tool = typeFirst ? tool : 'type';
				return to;
			}
			this.tool = '';
			const t = (elapsed - firstEnd) / transfer;
			bridge.x = from.x + (to.x - from.x) * t;
			bridge.y = from.y + (to.y - from.y) * t - Math.sin(Math.PI * t) * 12;
			return bridge;
		},
		clear
	};
}
