package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addViewsAndReadingTimeToPostsTable(ctx context.Context) error {
	return schema.Alter(ctx, "posts", func(table *schema.Blueprint) {
		table.BigInteger("views").Unsigned().Default(0)
		table.Integer("reading_time").Default(1)
	})
}
