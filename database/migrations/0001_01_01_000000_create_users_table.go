package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createUsersTable(ctx context.Context) error {
	return schema.Create(ctx, "users", func(table *schema.Blueprint) {
		table.ID()
		table.String("username").Length(60).Unique()
		table.String("name")
		table.String("email").Unique()
		table.String("phone").Length(30).Nullable()
		table.String("role").Length(20).Default("writer")
		table.Timestamp("email_verified_at").Nullable()
		table.String("password")
		table.RememberToken()
		table.Timestamps()
	})
}
