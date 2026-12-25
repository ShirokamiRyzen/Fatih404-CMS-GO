package factories

import (
	"fmt"
	"strings"

	"go.laravel.com/factory"

	"app/models"
)

var User = factory.New(func(fake *factory.Faker) models.User {
	email := strings.ToLower(fake.Unique().Email())
	local := strings.Split(email, "@")[0]
	username := fmt.Sprintf("%s_%d", strings.ReplaceAll(local, ".", "_"), fake.Unique().Number(100, 999))

	return models.User{
		Username:        username,
		Name:            fake.Name(),
		Email:           email,
		Role:            models.RoleWriter,
		EmailVerifiedAt: new(fake.Now()),
		Password:        fake.Password(),
	}
})

func Admin(_ *factory.Faker, user *models.User) {
	user.Role = models.RoleAdmin
}

func Unverified(_ *factory.Faker, user *models.User) {
	user.EmailVerifiedAt = nil
}
