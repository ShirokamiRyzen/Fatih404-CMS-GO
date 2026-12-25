package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createMediaTable(ctx context.Context) error {
	return schema.Create(ctx, "media", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.String("disk").Length(40).Default("public")
		table.String("path").Length(500)
		table.String("url").Length(500)
		table.String("mime_type").Length(120)
		table.String("kind").Length(20)
		table.BigInteger("size").Default(0)
		table.Timestamps()
	})
}
