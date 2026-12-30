// Only mask the untyped suffix. Links, line breaks and accessible names stay intact.
export function composeText(range: Range, highlight: Highlight, segmenter: Intl.Segmenter) {
	const target = range.commonAncestorContainer;
	const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
	const steps: { node: Text; offset: number; time: number; x: number; y: number }[] = [];
	let start: { x: number; y: number } | undefined;
	let time = 0;
	while (walker.nextNode()) {
		const node = walker.currentNode as Text;
		const clip = node.parentElement?.closest('.truncate, .line-clamp-2')?.getBoundingClientRect();
		for (const { index, segment } of segmenter.segment(node.data)) {
			const offset = index + segment.length;
			range.setStart(node, index);
			range.setEnd(node, offset);
			const rect = range.getBoundingClientRect();
			if (!rect.height || !rect.width) continue;
			const y = rect.top + rect.height / 2;
			// Range also measures characters beyond an ellipsis or a clamped line.
			if (clip && (rect.left >= clip.right || y >= clip.bottom)) break;
			start ??= { x: rect.left, y };
			// Short bursts, with a breath at punctuation and line breaks.
			if (steps.length && Math.abs(y - steps[steps.length - 1].y) > rect.height / 2) time += 2;
			time += /\s/.test(segment) ? 0.5 : 0.8 + (steps.length % 4) * 0.12;
			steps.push({
				node,
				offset,
				time,
				x: clip ? Math.min(rect.right, clip.right) : rect.right,
				y
			});
			if (/[.,!?;:，。！？；：]/.test(segment)) time += 2;
		}
	}
	if (!start) return;

	range.selectNodeContents(target);
	highlight.add(range);
	let count = 0;

	return {
		start,
		duration: Math.min(1550, 460 + time * 22),
		advance(progress: number) {
			const previous = count;
			while (count < steps.length && steps[count].time <= time * progress) count++;
			if (!count) return start;
			const step = steps[count - 1];
			if (count !== previous) range.setStart(step.node, step.offset);
			return step;
		},
		clear() {
			highlight.delete(range);
		}
	};
}
