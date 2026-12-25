package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addAvatarAndBioToUsersTable(ctx context.Context) error {
	return schema.Alter(ctx, "users", func(table *schema.Blueprint) {
		table.String("avatar").Length(500).Nullable()
		table.String("bio").Length(500).Nullable()
	})
}
