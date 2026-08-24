<script lang="ts">
	import { CalendarDays, MapPin, Route } from 'lucide-svelte';
	import { formatDistance, formatJourneyDate } from '../format';
	import type { FootprintJourney } from '../types';

	let { journey }: { journey: FootprintJourney } = $props();
	const cover = $derived(journey.cover || journey.albums[0]?.cover);
</script>

<a
	href="/footprints"
	class="group grid grid-cols-[5.5rem_1fr] gap-4 border-b border-ink-100 py-4 first:pt-0 last:border-0 dark:border-ink-800"
>
	<div class="h-20 overflow-hidden rounded-sm bg-ink-100 dark:bg-ink-900">
		{#if cover}
			<img
				src={cover}
				alt=""
				loading="lazy"
				class="h-full w-full object-cover transition duration-700 group-hover:scale-105"
			/>
		{:else}
			<div class="flex h-full items-center justify-center text-jade-600/40 dark:text-jade-400/40">
				<MapPin size={24} strokeWidth={1.25} />
			</div>
		{/if}
	</div>
	<div class="min-w-0 py-0.5">
		<div
			class="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-ink-400"
		>
			<CalendarDays size={11} />{formatJourneyDate(journey.journeyDate, journey.endedAt)}
		</div>
		<h3
			class="mt-1.5 truncate font-serif text-base text-ink-900 transition group-hover:text-jade-700 dark:text-ink-100 dark:group-hover:text-jade-300"
		>
			{journey.title}
		</h3>
		<div class="mt-2 flex items-center gap-3 text-[11px] text-ink-400">
			<span class="inline-flex min-w-0 items-center gap-1"
				><MapPin size={11} />{journey.place.cityName}</span
			>
			{#if formatDistance(journey.distanceMeters)}
				<span class="inline-flex items-center gap-1"
					><Route size={11} />{formatDistance(journey.distanceMeters)}</span
				>
			{/if}
		</div>
	</div>
</a>
