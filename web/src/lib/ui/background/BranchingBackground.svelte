<script lang="ts">
	import { onMount } from 'svelte';

	let canvas: HTMLCanvasElement;

	onMount(() => {
		const context = canvas.getContext('2d');
		if (!context) return;
		const ctx = context;

		let frame = 0;
		let width = 0;
		let height = 0;
		let iterations = 0;
		let steps: Array<() => void> = [];
		const branchAngle = Math.PI / 12;

		const resize = () => {
			const rect = canvas.getBoundingClientRect();
			const ratio = Math.min(window.devicePixelRatio || 1, 2);
			width = rect.width;
			height = rect.height;
			canvas.width = Math.round(width * ratio);
			canvas.height = Math.round(height * ratio);
			ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
			start();
		};

		const point = (x: number, y: number, length: number, angle: number) => [
			x + Math.cos(angle) * length,
			y + Math.sin(angle) * length
		];

		function start() {
			cancelAnimationFrame(frame);
			iterations = 0;
			ctx.clearRect(0, 0, width, height);
			ctx.lineWidth = 0.8;
			ctx.strokeStyle = 'rgba(13, 148, 136, 0.18)';
			const horizontal = Math.random() < 0.5;
			steps = horizontal
				? [
					() => branch(0, Math.random() * height, 0),
					() => branch(width, Math.random() * height, Math.PI)
				]
				: [
					() => branch(Math.random() * width, 0, Math.PI / 2),
					() => branch(Math.random() * width, height, -Math.PI / 2)
				];
			tick();
		}

		function branch(x: number, y: number, angle: number) {
			const length = 2 + Math.random() * 7;
			const [nextX, nextY] = point(x, y, length, angle);
			ctx.beginPath();
			ctx.moveTo(x, y);
			ctx.lineTo(nextX, nextY);
			ctx.stroke();
			if (nextX < -80 || nextX > width + 80 || nextY < -80 || nextY > height + 80) return;

			const left = angle + Math.random() * branchAngle;
			const right = angle - Math.random() * branchAngle;
			if (iterations <= 5 || Math.random() > 0.5) steps.push(() => branch(nextX, nextY, left));
			if (iterations <= 5 || Math.random() > 0.5) steps.push(() => branch(nextX, nextY, right));
		}

		function tick() {
			iterations += 1;
			const previous = steps;
			steps = [];
			previous.forEach((step) => step());
			if (steps.length) frame = requestAnimationFrame(tick);
		}

		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		if (reducedMotion.matches) {
			canvas.hidden = true;
			return;
		}
		resize();
		window.addEventListener('resize', resize, { passive: true });

		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('resize', resize);
		};
	});
</script>

<canvas bind:this={canvas} class="branching-background" aria-hidden="true"></canvas>

<style>
	.branching-background {
		position: fixed;
		inset: 0;
		z-index: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		opacity: 0.9;
	}
</style>
