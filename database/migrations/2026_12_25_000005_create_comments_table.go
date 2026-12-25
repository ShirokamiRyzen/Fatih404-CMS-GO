package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createCommentsTable(ctx context.Context) error {
	return schema.Create(ctx, "comments", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("post_id").Constrained().CascadeOnDelete()
		table.ForeignID("user_id").Nullable().Constrained().NullOnDelete()
		table.String("author_name").Length(100)
		table.Text("body")
		table.String("link_color").Length(20).Default("#2563eb")
		table.Timestamps()

		table.Index("post_id", "created_at")
	})
}
