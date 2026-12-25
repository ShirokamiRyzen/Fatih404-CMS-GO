package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addParentIDToCommentsTable(ctx context.Context) error {
	return schema.Alter(ctx, "comments", func(table *schema.Blueprint) {
		table.ForeignID("parent_id").Nullable().References("comments").CascadeOnDelete()
		table.Index("parent_id")
	})
}
