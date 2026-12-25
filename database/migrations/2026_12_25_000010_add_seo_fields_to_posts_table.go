package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addSEOFieldsToPostsTable(ctx context.Context) error {
	return schema.Alter(ctx, "posts", func(table *schema.Blueprint) {
		table.String("meta_title").Length(160).Nullable()
		table.String("meta_description").Length(320).Nullable()
		table.String("og_image").Length(500).Nullable()
	})
}
