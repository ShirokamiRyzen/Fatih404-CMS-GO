package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createPostsTable(ctx context.Context) error {
	return schema.Create(ctx, "posts", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.ForeignID("category_id").Nullable().Constrained().NullOnDelete()
		table.String("title")
		table.String("slug").Unique()
		table.Text("excerpt").Nullable()
		table.LongText("content")
		table.String("cover_image").Length(500).Nullable()
		table.String("status").Length(20).Default("draft")
		table.Timestamp("published_at").Nullable()
		table.Timestamps()

		table.Index("status", "published_at")
		table.Index("category_id", "published_at")
		table.Index("user_id", "published_at")
	})
}
