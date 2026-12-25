package migrations

import "go.laravel.com/db"

var All = []db.Migration{
	{Name: "0001_01_01_000000_create_users_table", Run: createUsersTable},
	{Name: "0001_01_01_000001_create_sessions_table", Run: createSessionsTable},
	{Name: "0001_01_01_000002_create_cache_table", Run: createCacheTable},
	{Name: "0001_01_01_000003_create_jobs_table", Run: createJobsTable},
	{Name: "2026_12_25_000001_create_categories_table", Run: createCategoriesTable},
	{Name: "2026_12_25_000002_create_tags_table", Run: createTagsTable},
	{Name: "2026_12_25_000003_create_posts_table", Run: createPostsTable},
	{Name: "2026_12_25_000004_create_post_tag_table", Run: createPostTagTable},
	{Name: "2026_12_25_000005_create_comments_table", Run: createCommentsTable},
	{Name: "2026_12_25_000006_create_media_table", Run: createMediaTable},
	{Name: "2026_12_25_000007_create_api_tokens_table", Run: createAPITokensTable},
	{Name: "2026_12_25_000008_add_views_and_reading_time_to_posts_table", Run: addViewsAndReadingTimeToPostsTable},
	{Name: "2026_12_25_000009_add_avatar_and_bio_to_users_table", Run: addAvatarAndBioToUsersTable},
	{Name: "2026_12_25_000010_add_seo_fields_to_posts_table", Run: addSEOFieldsToPostsTable},
	{Name: "2026_12_25_000011_add_parent_id_to_comments_table", Run: addParentIDToCommentsTable},
}
