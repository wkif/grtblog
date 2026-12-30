// Measure before any transforms. Only the untyped suffix is painted transparent;
// text nodes, line breaks and the accessible name stay intact throughout.
export function composeText(target: HTMLElement, hidden: Highlight) {
	const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
	const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
	const probe = document.createRange();
	const steps: { node: Text; offset: number; time: number; x: number; y: number }[] = [];
	let time = 0;
	while (walker.nextNode()) {
		const node = walker.currentNode as Text;
		for (const { index, segment } of segmenter.segment(node.data)) {
			probe.setStart(node, index);
			probe.collapse(true);
			const rect = probe.getBoundingClientRect();
			if (!rect.height) continue;
			steps.push({ node, offset: index, time, x: rect.left, y: rect.top + rect.height / 2 });
			time += /[.,!?。，！？]/.test(segment) ? 2.5 : 0.7 + Math.random() * 0.6;
		}
	}
	if (!steps.length) return;

	const suffix = document.createRange();
	suffix.selectNodeContents(target);
	hidden.add(suffix);
	let index = 0;

	return {
		start: steps[0],
		duration: Math.min(1350, 450 + time * 20),
		advance(progress: number) {
			const previous = index;
			while (index + 1 < steps.length && steps[index + 1].time <= time * progress) index++;
			const step = steps[index];
			if (progress === 1) hidden.delete(suffix);
			else if (index !== previous) suffix.setStart(step.node, step.offset);
			return step;
		}
	};
}
