<script lang="ts">
	import { resolve } from '$app/paths';
	import Hero from '$lib/features/home/Hero.svelte';
	import HomeEntrance from '$lib/features/home/HomeEntrance.svelte';
	import InspirationGrid from '$lib/features/home/InspirationGrid.svelte';
	import SubscribeSection from '$lib/features/home/SubscribeSection.svelte';
	import ActivityPulse from '$lib/features/home/ActivityPulse.svelte';
	import HomeArticleItem from '$lib/features/post/components/HomeArticleItem.svelte';
	import HomeMomentItem from '$lib/features/moment/components/HomeMomentItem.svelte';
	import HomeFootprintItem from '$lib/features/footprint/components/HomeFootprintItem.svelte';
	import AlbumCard from '$lib/features/album/components/AlbumCard.svelte';
	import { StaggerList } from '$lib/ui/animation';
	import { ArrowRight } from 'lucide-svelte';
	import type { PageData } from './$types';

	let { data } = $props<{ data: PageData }>();
	let featuredPost = $derived(data.recentPosts.items[0]);
	let secondaryPosts = $derived(data.recentPosts.items.slice(1));
</script>

<div class="homepage-container">
	<Hero config={data.homeTheme?.hero} />

	<div class="max-w-300 mx-auto px-6 py-12 md:py-20">
		<section class="homepage-featured-section" data-compose-scene="featured">
			<div
				class="mb-5 flex items-end justify-between gap-4 border-b border-ink-100 pb-4 dark:border-ink-800"
			>
				<div>
					<div
						class="mb-2 flex items-center gap-3 text-[10px] font-mono uppercase tracking-[0.24em] text-jade-600 dark:text-jade-400"
					>
						<span class="h-px w-8 bg-jade-500/50"></span>
						<span>Latest dispatch</span>
					</div>
					<h2
						data-compose="type"
						class="w-fit text-2xl font-serif font-medium text-ink-950 dark:text-ink-100"
					>
						最近文章
					</h2>
				</div>
				<a
					data-compose="frame"
					href={resolve('/posts', {})}
					class="group flex shrink-0 items-center gap-1 text-xs font-mono text-ink-400 transition-colors hover:text-jade-600 dark:hover:text-jade-400"
				>
					<span>查看全部</span>
					<ArrowRight size={12} class="transition-transform group-hover:translate-x-1" />
				</a>
			</div>

			{#if featuredPost}
				<div data-compose="frame" class="homepage-featured-card">
					<HomeArticleItem post={featuredPost} featured />
				</div>
			{/if}
		</section>

		<div class="mt-16 grid grid-cols-1 gap-12 md:grid-cols-2 lg:gap-24">
			<section data-compose-scene="posts">
				<div class="mb-6 flex items-center gap-3 border-b border-ink-100 pb-4 dark:border-ink-800">
					<span class="h-px w-8 bg-jade-500/30"></span>
					<h2
						data-compose="type"
						class="text-xl font-serif font-medium text-ink-900 dark:text-ink-100"
					>
						更多文章
					</h2>
				</div>

				<StaggerList
					data-compose="frame"
					staggerDelay={120}
					y={18}
					class="flex flex-col"
					key="homepage-secondary-posts"
				>
					{#each secondaryPosts as post (post.id)}
						<HomeArticleItem {post} />
					{/each}
				</StaggerList>
			</section>

			<!-- Recent Moments -->
			<section data-compose-scene="moments">
				<div
					class="flex items-center justify-between mb-6 border-b border-ink-100 dark:border-ink-800 pb-4"
				>
					<div class="flex items-center gap-3">
						<span class="h-px w-8 bg-jade-500/40"></span>
						<h2
							data-compose="type"
							class="text-xl font-serif font-medium text-ink-900 dark:text-ink-100"
						>
							最近手记
						</h2>
					</div>
					<a
						href={resolve('/moments', {})}
						class="flex items-center gap-1 text-xs font-mono text-ink-400 hover:text-jade-600 dark:hover:text-jade-400 transition-colors group"
					>
						<span>查看全部</span>
						<ArrowRight size={12} class="group-hover:translate-x-1 transition-transform" />
					</a>
				</div>

				<StaggerList data-compose="frame" staggerDelay={100} y={16} class="flex flex-col">
					{#each data.recentMoments.items as moment (moment.id)}
						<HomeMomentItem {moment} />
					{/each}
				</StaggerList>
			</section>
		</div>

		<div class="mt-16 grid grid-cols-1 gap-12 md:grid-cols-2 lg:gap-24">
			<section data-compose-scene="footprints">
				<div
					class="mb-6 flex items-center justify-between border-b border-ink-100 pb-4 dark:border-ink-800"
				>
					<div class="flex items-center gap-3">
						<span class="h-px w-8 bg-jade-500/30"></span>
						<h2
							data-compose="type"
							class="font-serif text-xl font-medium text-ink-900 dark:text-ink-100"
						>
							最近足迹
						</h2>
					</div>
					<a
						href={resolve('/footprints', {})}
						class="group flex items-center gap-1 font-mono text-xs text-ink-400 transition-colors hover:text-jade-600 dark:hover:text-jade-400"
						><span>查看全部</span><ArrowRight
							size={12}
							class="transition-transform group-hover:translate-x-1"
						/></a
					>
				</div>
				<StaggerList
					data-compose="frame"
					staggerDelay={100}
					y={16}
					class="flex flex-col"
					key="homepage-footprints"
				>
					{#each data.recentFootprints as journey (journey.id)}<HomeFootprintItem
							{journey}
						/>{/each}
				</StaggerList>
			</section>

			<section data-compose-scene="albums">
				<div
					class="mb-6 flex items-center justify-between border-b border-ink-100 pb-4 dark:border-ink-800"
				>
					<div class="flex items-center gap-3">
						<span class="h-px w-8 bg-jade-500/40"></span>
						<h2
							data-compose="type"
							class="font-serif text-xl font-medium text-ink-900 dark:text-ink-100"
						>
							最近相册
						</h2>
					</div>
					<a
						href={resolve('/albums', {})}
						class="group flex items-center gap-1 font-mono text-xs text-ink-400 transition-colors hover:text-jade-600 dark:hover:text-jade-400"
						><span>查看全部</span><ArrowRight
							size={12}
							class="transition-transform group-hover:translate-x-1"
						/></a
					>
				</div>
				<StaggerList
					data-compose="frame"
					staggerDelay={100}
					y={16}
					class="grid grid-cols-2 gap-3 sm:gap-4"
					key="homepage-albums"
				>
					{#each data.recentAlbums.items as album (album.id)}<AlbumCard {album} />{/each}
				</StaggerList>
			</section>
		</div>

		<!-- New Inspiration Grid -->
		<InspirationGrid config={data.homeTheme?.inspiration} stats={data.inspirationStats} />

		<!-- New Activity Pulse -->
		<ActivityPulse pulse={data.activityPulse} config={data.homeTheme?.activityPulse} />

		<!-- New Subscribe Section -->
		<SubscribeSection />
	</div>

	<HomeEntrance />
</div>
