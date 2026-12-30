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

	.selection,
	.pointer,
	.selection i,
	.name,
	.dimensions {
		position: absolute;
	}

	.selection {
		outline: 1px solid var(--accent);
		background: color-mix(in srgb, var(--accent) 4%, transparent);
	}

	.selection:global([data-guides])::before,
	.selection:global([data-guides])::after {
		content: '';
		position: absolute;
		background: var(--color-cinnabar-400);
		opacity: 0.5;
	}

	.selection::before {
		width: 200vw;
		height: 1px;
		left: -100vw;
	}

	.selection::after {
		width: 1px;
		height: 200vh;
		top: -100vh;
	}

	.selection i {
		width: 6px;
		height: 6px;
		background: white;
		outline: 1px solid var(--accent);
		inset: -3px auto auto -3px;
	}

	.selection i:nth-child(even) {
		left: calc(100% - 3px);
	}

	.selection i:nth-child(n + 3) {
		top: calc(100% - 3px);
	}

	.name,
	.dimensions {
		background: var(--accent);
		color: white;
		white-space: nowrap;
	}

	.dimensions {
		left: 50%;
		bottom: calc(100% + 6px);
		translate: -50% 0;
		padding: 2px 5px;
		font: 500 10px/1.35 var(--font-mono);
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

	.pointer:global([data-tool]) .arrow,
	.pointer:not(:global([data-tool='frame'])) .cross,
	.pointer:not(:global([data-tool='type'])) .ibeam,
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
	}

	.pointer:global([data-flip]) .name {
		left: auto;
		right: 32px;
		border-radius: 8px 2px 8px 8px;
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
