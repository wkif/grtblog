<script lang="ts">
	import { collaborativeEntrance } from '$lib/shared/actions/collaborative-entrance';

	const collaborators = [
		['Lin', 'var(--color-jade-700)'],
		['Koa', '#3969ce'],
		['Mira', '#b45229'],
		['Nico', '#8052b6'],
		['Yun', '#ba4667']
	];
</script>

<div
	use:collaborativeEntrance
	class="compose-layer pointer-events-none fixed inset-0 z-30 overflow-hidden"
	aria-hidden="true"
	inert
	hidden
>
	{#each collaborators as [name, color] (name)}
		<div class="actor" style:--accent={color}>
			<svg class="ink" width="1" height="1" fill="none" focusable="false">
				<path pathLength="1" />
			</svg>
			<div class="selection">
				<i></i><i></i><i></i><i></i>
				<span class="dimensions"></span>
			</div>
			<div class="pointer">
				<svg width="22" height="22" viewBox="0 0 22 22" fill="none">
					<path class="arrow" d="M1 1 20 9 11 11 8 20Z" />
					<path class="cross" d="M11 1v20M1 11h20" />
					<path class="ibeam" d="M7 2h8m-4 0v18m-4 0h8" />
					<path class="resize" d="M4 4l14 14M4 11V4h7m7 7v7h-7" />
					<path class="pen" d="m3 19 1-5L16 2l4 4L8 18Z M13 5l4 4M4 14l4 4" />
					<path
						class="grab"
						d="M6 12V6a1.6 1.6 0 0 1 3.2 0v4-6a1.6 1.6 0 0 1 3.2 0v6-5a1.6 1.6 0 0 1 3.2 0v6-3a1.6 1.6 0 0 1 3.2 0v5c0 5-3 7-7 7-3 0-5-1-7-4l-3-4c-1-2 1-3 2-2Z"
					/>
				</svg>
				<span class="name">{name}</span>
			</div>
		</div>
	{/each}
</div>

<style>
	:global(::highlight(home-untyped)) {
		color: transparent;
		text-shadow: none;
	}

	.compose-layer {
		contain: layout paint;
		user-select: none;
	}

	.ink {
		position: absolute;
		inset: 0 auto auto 0;
		overflow: visible;
		stroke: var(--accent);
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1 1;
	}

	.ink path {
		opacity: 0;
	}

	.selection,
	.pointer,
	.selection i,
	.name,
	.dimensions {
		position: absolute;
	}

	.selection {
		color: var(--accent);
		outline: 1px solid currentColor;
		background: color-mix(in srgb, currentColor 4%, transparent);
		transition: color 110ms;
	}

	.selection:global([data-guides]) {
		color: var(--handle-color);
	}

	.selection:global([data-guides])::before,
	.selection:global([data-guides])::after {
		content: '';
		position: absolute;
		background: var(--color-cinnabar-400);
		opacity: 0.58;
		animation: align 180ms ease-out;
	}

	.selection::before {
		width: calc(100% + 132px);
		height: 1px;
		left: -66px;
		bottom: 0;
	}

	.selection::after {
		width: 1px;
		height: calc(100% + 96px);
		top: -48px;
		right: 0;
	}

	.selection i {
		width: 6px;
		height: 6px;
		background: white;
		outline: 1px solid currentColor;
		inset: -3px auto auto -3px;
		z-index: 1;
	}

	.selection i:nth-child(even) {
		left: calc(100% - 3px);
	}

	.selection i:nth-child(n + 3) {
		top: calc(100% - 3px);
	}

	.selection:global([data-guides]) i:last-of-type {
		background: currentColor;
		outline-color: white;
		scale: 1.5;
	}

	.name,
	.dimensions {
		background: var(--accent);
		color: white;
		white-space: nowrap;
	}

	.selection:global([data-guides]) .dimensions {
		background: var(--handle-color);
	}

	.dimensions {
		left: 50%;
		bottom: calc(100% + 6px);
		translate: -50% 0;
		padding: 2px 5px;
		font: 500 10px/1.35 var(--font-mono);
		font-variant-numeric: tabular-nums;
		border-radius: 3px;
	}

	.pointer {
		inset: 0 auto auto 0;
		will-change: transform;
		filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.15));
	}

	.pointer svg {
		stroke: var(--accent);
		stroke-width: 2;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	.pointer .arrow {
		stroke: white;
		stroke-width: 1.5;
		fill: var(--accent);
	}

	.pointer:global([data-tool]) svg {
		translate: -50% -50%;
	}

	.pointer .pen,
	.pointer .grab {
		fill: white;
		stroke-width: 1.7;
	}

	.pointer:global([data-tool='pen']) svg {
		translate: -3px -19px;
	}

	.pointer:global([data-tool])::before {
		content: '';
		position: absolute;
		width: 24px;
		height: 24px;
		translate: -50% -50%;
		border-radius: 50%;
		border: 1px solid var(--accent);
		background: color-mix(in srgb, var(--accent) 14%, transparent);
		animation: press 340ms ease-out both;
	}

	@keyframes press {
		from {
			opacity: 0.9;
			scale: 0.25;
		}
		to {
			opacity: 0;
			scale: 1.35;
		}
	}

	@keyframes align {
		from {
			scale: 0.7;
			opacity: 0;
		}
	}

	.pointer:global([data-tool]) .arrow,
	.pointer:not(:global([data-tool='frame'])) .cross,
	.pointer:not(:global([data-tool='type'])) .ibeam,
	.pointer:not(:global([data-tool='pen'])) .pen,
	.pointer:not(:global([data-tool='grab'])) .grab,
	.pointer:not(:global([data-tool='resize'])) .resize {
		display: none;
	}

	.name {
		top: 16px;
		left: 13px;
		padding: 3px 8px;
		border: 1px solid rgb(255 255 255 / 0.45);
		border-radius: 2px 8px 8px 8px;
		font: 600 12px/1.25 var(--font-sans);
		transition: translate 140ms ease-out;
	}

	.pointer:global([data-flip]) .name {
		left: auto;
		right: 32px;
		border-radius: 8px 2px 8px 8px;
	}

	.pointer:global([data-above]) .name {
		translate: 0 -50px;
		border-radius: 8px 8px 8px 2px;
	}

	.pointer:global([data-above][data-flip]) .name {
		border-radius: 8px 8px 2px 8px;
	}

	@media (prefers-reduced-motion: reduce) {
		.compose-layer {
			display: none;
		}
	}

	@media (width < 48rem), (pointer: coarse) {
		.dimensions {
			display: none;
		}

		.name {
			font-size: 10px;
			padding: 2px 5px;
			top: 11px;
		}
	}
</style>
