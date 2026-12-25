package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createCategoriesTable(ctx context.Context) error {
	return schema.Create(ctx, "categories", func(table *schema.Blueprint) {
		table.ID()
		table.String("name").Length(100)
		table.String("slug").Length(120).Unique()
		table.String("description").Length(255).Nullable()
		table.Timestamps()
	})
}
