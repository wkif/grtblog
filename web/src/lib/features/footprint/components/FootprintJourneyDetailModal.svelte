<script lang="ts">
	import { CalendarDays, Clock3, ExternalLink, Images, MapPin, Route } from 'lucide-svelte';
	import { formatDistance, formatDuration, formatJourneyDate } from '../format';
	import type { FootprintJourney } from '../types';

	let { journey, onClose }: { journey: FootprintJourney; onClose: () => void } = $props();

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') onClose();
	}

	$effect(() => {
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = previousOverflow;
		};
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="fixed inset-0 z-[1000] flex items-center justify-center p-3 sm:p-6">
	<button
		type="button"
		class="absolute inset-0 cursor-default bg-ink-950/75 backdrop-blur-sm"
		aria-label="关闭行程详情"
		onclick={onClose}
	></button>
	<div
		class="relative z-10 max-h-[min(860px,calc(100vh-1.5rem))] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-ink-50 shadow-2xl dark:bg-ink-950 sm:max-h-[calc(100vh-3rem)]"
		role="dialog"
		aria-modal="true"
		aria-labelledby="footprint-journey-detail-title"
	>
		{#if journey.cover || journey.albums[0]?.cover}
			<div class="relative h-52 overflow-hidden sm:h-72">
				<img
					src={journey.cover || journey.albums[0]?.cover || ''}
					alt=""
					class="h-full w-full object-cover"
				/>
				<div
					class="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-ink-950/65"
				></div>
			</div>
		{/if}

		<button
			type="button"
			class="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-ink-950/55 text-lg text-white/90 backdrop-blur transition hover:bg-ink-950/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-400"
			aria-label="关闭行程详情"
			onclick={onClose}>×</button
		>

		<div class="p-5 sm:p-8">
			<div
				class="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-jade-700 dark:text-jade-300"
			>
				<MapPin size={13} />{journey.place.cityName}
				<span class="text-ink-300 dark:text-ink-700">/</span>
				<CalendarDays size={13} />{formatJourneyDate(journey.journeyDate, journey.endedAt)}
			</div>
			<h2
				id="footprint-journey-detail-title"
				class="mt-3 pr-8 font-serif text-3xl leading-tight text-ink-950 dark:text-ink-50 sm:text-4xl"
			>
				{journey.title}
			</h2>

			{#if formatDistance(journey.distanceMeters) || formatDuration(journey.durationSeconds) || journey.albums.length}
				<div
					class="mt-6 flex flex-wrap gap-x-6 gap-y-3 border-y border-ink-200/70 py-5 text-sm text-ink-600 dark:border-ink-800 dark:text-ink-300"
				>
					{#if formatDistance(journey.distanceMeters)}<span class="inline-flex items-center gap-2"
							><Route size={15} />{formatDistance(journey.distanceMeters)}</span
						>{/if}
					{#if formatDuration(journey.durationSeconds)}<span class="inline-flex items-center gap-2"
							><Clock3 size={15} />{formatDuration(journey.durationSeconds)}</span
						>{/if}
					{#if journey.albums.length}<span class="inline-flex items-center gap-2"
							><Images size={15} />{journey.albums.length} 个相册</span
						>{/if}
				</div>
			{/if}

			{#if journey.summary}
				<section class="mt-7">
					<h3
						class="font-mono text-[10px] uppercase tracking-[0.2em] text-jade-700 dark:text-jade-300"
					>
						行程记录
					</h3>
					<p
						class="mt-3 whitespace-pre-wrap font-serif text-base leading-8 text-ink-700 dark:text-ink-300"
					>
						{journey.summary}
					</p>
				</section>
			{/if}

			{#if journey.trackUrl || journey.albums.length}
				<div class="mt-7 flex flex-wrap gap-2 border-t border-ink-200/70 pt-6 dark:border-ink-800">
					{#if journey.trackUrl}<a
							href={journey.trackUrl}
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex h-10 items-center gap-2 border border-jade-600/30 px-4 text-xs font-medium text-jade-700 transition hover:border-jade-600 hover:bg-jade-500/5 dark:text-jade-300"
							><Route size={14} />查看轨迹<ExternalLink size={12} /></a
						>{/if}
					{#each journey.albums as album (album.id)}<a
							href="/albums/{album.shortUrl}"
							class="inline-flex h-10 items-center gap-2 border border-ink-200 px-4 text-xs text-ink-700 transition hover:border-jade-500/50 hover:text-jade-700 dark:border-ink-700 dark:text-ink-300 dark:hover:text-jade-300"
							><Images size={14} />{album.title}<span class="text-ink-400">{album.photoCount}</span
							></a
						>{/each}
				</div>
			{/if}
		</div>
	</div>
</div>
