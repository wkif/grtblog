<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<svg
	class={`kif-signature ${className}`}
	viewBox="0 0 260 112"
	role="img"
	aria-label="kif 手写签名"
>
	<defs>
		<mask
			id="kif-signature-reveal"
			x="0"
			y="0"
			width="260"
			height="112"
			maskUnits="userSpaceOnUse"
			style="mask-type: luminance"
		>
			<path
				class="mask-stroke"
				pathLength="1"
				fill="none"
				stroke="white"
				stroke-width="18"
				stroke-linecap="round"
				stroke-linejoin="round"
				d="M22 80 C35 75 43 57 46 37 C48 25 44 21 39 29 C31 43 33 70 39 82 C42 88 47 79 51 70 C57 58 65 51 73 52 C81 53 80 61 74 66 C68 70 60 70 51 68 C62 70 72 80 81 85 C89 89 96 80 100 71 C103 64 105 57 107 58 C109 59 106 72 106 79 C106 87 113 88 121 80 C130 70 133 52 138 36 C142 23 149 17 155 21 C162 26 158 40 151 51 C143 63 132 69 120 72 C141 68 161 66 181 67 C198 68 215 74 237 82"
			/>
		</mask>
	</defs>

	<path
		mask="url(#kif-signature-reveal)"
		fill="none"
		stroke="currentColor"
		stroke-width="5.8"
		stroke-linecap="round"
		stroke-linejoin="round"
		d="M22 80 C35 75 43 57 46 37 C48 25 44 21 39 29 C31 43 33 70 39 82 C42 88 47 79 51 70 C57 58 65 51 73 52 C81 53 80 61 74 66 C68 70 60 70 51 68 C62 70 72 80 81 85 C89 89 96 80 100 71 C103 64 105 57 107 58 C109 59 106 72 106 79 C106 87 113 88 121 80 C130 70 133 52 138 36 C142 23 149 17 155 21 C162 26 158 40 151 51 C143 63 132 69 120 72 C141 68 161 66 181 67 C198 68 215 74 237 82"
	/>

	<path
		class="detail"
		pathLength="1"
		d="M126 51 C140 48 156 47 171 49"
		fill="none"
		stroke="currentColor"
		stroke-width="4.8"
		stroke-linecap="round"
	/>
	<path
		class="i-dot"
		pathLength="1"
		d="M108 42 L109 47"
		fill="none"
		stroke="currentColor"
		stroke-width="5.2"
		stroke-linecap="round"
	/>
</svg>

<style>
	.kif-signature {
		display: block;
		height: auto;
		overflow: visible;
	}

	@keyframes draw-main {
		0%,
		10% {
			stroke-dashoffset: 1.5;
		}
		36%,
		90% {
			stroke-dashoffset: 0;
		}
		100% {
			stroke-dashoffset: -1.5;
		}
	}

	@keyframes draw-detail {
		0%,
		35% {
			opacity: 0;
			stroke-dashoffset: 1;
		}
		39%,
		90% {
			opacity: 1;
			stroke-dashoffset: 0;
		}
		100% {
			opacity: 0;
			stroke-dashoffset: -1;
		}
	}

	@keyframes draw-dot {
		0%,
		39% {
			opacity: 0;
			stroke-dashoffset: 1;
		}
		43%,
		90% {
			opacity: 1;
			stroke-dashoffset: 0;
		}
		100% {
			opacity: 0;
			stroke-dashoffset: -1;
		}
	}

	.mask-stroke {
		stroke-dasharray: 1 2;
		stroke-dashoffset: 1.5;
		animation: draw-main 8s cubic-bezier(0.35, 0, 0.15, 1) infinite;
	}

	.detail,
	.i-dot {
		stroke-dasharray: 1 2;
		stroke-dashoffset: 1;
		opacity: 0;
	}

	.detail {
		animation: draw-detail 8s ease-out infinite;
	}

	.i-dot {
		animation: draw-dot 8s ease-out infinite;
	}

	:global([data-signature-motion='pen']) .kif-signature :is(.mask-stroke, .detail, .i-dot) {
		animation: none;
		stroke-dashoffset: 0;
		opacity: 1;
	}

	/* All three strokes are complete at 43%. Resume on the hold, not a blank frame. */
	:global([data-signature-motion='loop']) .kif-signature :is(.mask-stroke, .detail, .i-dot) {
		animation-delay: -3.5s;
	}

	@media (prefers-reduced-motion: reduce) {
		.mask-stroke,
		.detail,
		.i-dot {
			animation: none;
			stroke-dashoffset: 0;
			opacity: 1;
		}
	}
</style>
