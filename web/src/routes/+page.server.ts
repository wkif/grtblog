import { getHomeActivityPulse, getHomeInspirationStats } from '$lib/features/home/api';
import { resolveHomeThemeConfig } from '$lib/features/home/theme';
import { getAlbumList } from '$lib/features/album/api';
import { getFootprintOverview } from '$lib/features/footprint/api';
import { getRecentPosts } from '$lib/features/post/api';
import { getRecentMoments } from '$lib/features/moment/api';
import { trackISRDeps } from '$lib/server/isr-deps';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { fetch } = event;
	const parentData = await event.parent();
	const homeTheme = resolveHomeThemeConfig(parentData.websiteInfo);
	const configuredRangeDays = homeTheme.activityPulse?.rangeDays;
	const activityDays =
		configuredRangeDays === 'all'
			? 'all'
			: configuredRangeDays && configuredRangeDays > 0
				? configuredRangeDays
				: 365;

	trackISRDeps(
		event,
		'home:recent-posts',
		'home:recent-moments',
		'home:recent-footprints',
		'home:recent-albums',
		'home:activity-pulse',
		'home:inspiration-stats'
	);

	const [
		recentPosts,
		recentMoments,
		footprintOverview,
		recentAlbums,
		activityPulse,
		inspirationStats
	] = await Promise.all([
		getRecentPosts(fetch),
		getRecentMoments(fetch),
		getFootprintOverview(fetch),
		getAlbumList(fetch, { pageSize: 4 }),
		getHomeActivityPulse(fetch, { days: activityDays }),
		getHomeInspirationStats(fetch, { githubUsername: homeTheme.inspiration?.github?.username })
	]);
	const recentFootprints = footprintOverview.places
		.flatMap((place) => place.journeys)
		.sort((a, b) => b.journeyDate.localeCompare(a.journeyDate))
		.slice(0, 4);

	return {
		recentPosts,
		recentMoments,
		recentFootprints,
		recentAlbums,
		activityPulse,
		inspirationStats,
		homeTheme
	};
};
