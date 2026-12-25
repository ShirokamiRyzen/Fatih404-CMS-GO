package commands

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"net/mail"
	"regexp"
	"strings"

	"go.laravel.com/console"
	"go.laravel.com/hash"
	"go.laravel.com/model"

	"app/models"
)

var usernamePattern = regexp.MustCompile(`^[a-z0-9_.-]{3,60}$`)

// CreateUser registers a new admin or writer account via interactive CLI.
type CreateUser struct {
	username string
	name     string
	email    string
	phone    string
	role     string
	password string
}

func (*CreateUser) Name() string { return "user:create" }
func (*CreateUser) Description() string {
	return "Create a new admin or writer account interactively"
}
func (*CreateUser) Aliases() []string { return []string{"register"} }

func (cmd *CreateUser) Flags(flags *flag.FlagSet) {
	flags.StringVar(&cmd.username, "username", "", "Unique username (lowercase letters, numbers, _, ., -)")
	flags.StringVar(&cmd.name, "name", "", "Full name")
	flags.StringVar(&cmd.email, "email", "", "Email address")
	flags.StringVar(&cmd.phone, "phone", "", "Optional phone number")
	flags.StringVar(&cmd.role, "role", "", "Account role (admin or writer)")
	flags.StringVar(&cmd.password, "password", "", "Password (minimum 8 characters)")
}

func (cmd *CreateUser) Run(ctx context.Context, c *console.Console) error {
	c.Info("Register a new CMS account")

	username, err := cmd.resolveUsername(ctx, c)
	if err != nil {
		return err
	}

	name, err := cmd.resolveName(ctx, c)
	if err != nil {
		return err
	}

	email, err := cmd.resolveEmail(ctx, c)
	if err != nil {
		return err
	}

	phone, err := cmd.resolvePhone(ctx, c)
	if err != nil {
		return err
	}

	role, err := cmd.resolveRole(ctx, c)
	if err != nil {
		return err
	}

	password, err := cmd.resolvePassword(ctx, c)
	if err != nil {
		return err
	}

	if !cmd.allFlagsProvided() {
		confirmed, err := c.Confirm(ctx, fmt.Sprintf("Create %s account @%s (%s)?", role, username, email), true)
		if err != nil {
			return err
		}
		if !confirmed {
			c.Warn("Account creation cancelled.")
			return nil
		}
	}

	hashed, err := hash.Make(ctx, password)
	if err != nil {
		return fmt.Errorf("hashing password: %w", err)
	}

	user := models.User{
		Username: username,
		Name:     name,
		Email:    email,
		Phone:    phone,
		Role:     role,
		Password: hashed,
	}

	if err := model.Create(ctx, &user); err != nil {
		return fmt.Errorf("creating user: %w", err)
	}

	c.Successf("Created %s account @%s (%s).", user.Role, user.Username, user.Email)

	return nil
}

func (cmd *CreateUser) allFlagsProvided() bool {
	return cmd.username != "" && cmd.name != "" && cmd.email != "" && cmd.role != "" && cmd.password != ""
}

func (cmd *CreateUser) resolveUsername(ctx context.Context, c *console.Console) (string, error) {
	if cmd.username != "" {
		u := strings.ToLower(strings.TrimSpace(cmd.username))
		if err := validateUsername(ctx, u); err != nil {
			return "", err
		}
		return u, nil
	}

	u, err := c.Ask(ctx, "Username",
		console.Placeholder("fatih404"),
		console.Hint("3-60 characters: lowercase letters, numbers, _, ., -"),
		console.Required(),
		console.Validate(func(input string) error {
			return validateUsername(ctx, strings.ToLower(strings.TrimSpace(input)))
		}),
	)
	if err != nil {
		return "", err
	}

	return strings.ToLower(strings.TrimSpace(u)), nil
}

func (cmd *CreateUser) resolveName(ctx context.Context, c *console.Console) (string, error) {
	if cmd.name != "" {
		return strings.TrimSpace(cmd.name), nil
	}

	name, err := c.Ask(ctx, "Full name",
		console.Placeholder("Fatih"),
		console.Required(),
	)
	if err != nil {
		return "", err
	}

	return strings.TrimSpace(name), nil
}

func (cmd *CreateUser) resolveEmail(ctx context.Context, c *console.Console) (string, error) {
	if cmd.email != "" {
		e := strings.ToLower(strings.TrimSpace(cmd.email))
		if err := validateEmail(ctx, e); err != nil {
			return "", err
		}
		return e, nil
	}

	e, err := c.Ask(ctx, "Email address",
		console.Placeholder("you@example.com"),
		console.Required(),
		console.Validate(func(input string) error {
			return validateEmail(ctx, strings.ToLower(strings.TrimSpace(input)))
		}),
	)
	if err != nil {
		return "", err
	}

	return strings.ToLower(strings.TrimSpace(e)), nil
}

func (cmd *CreateUser) resolvePhone(ctx context.Context, c *console.Console) (*string, error) {
	if cmd.phone != "" {
		p := strings.TrimSpace(cmd.phone)
		if p == "" {
			return nil, nil
		}
		return &p, nil
	}

	if cmd.allFlagsProvided() {
		return nil, nil
	}

	p, err := c.Ask(ctx, "Phone number (optional)",
		console.Placeholder("+6281234567890"),
		console.Hint("Press Enter to skip"),
	)
	if err != nil {
		return nil, err
	}

	p = strings.TrimSpace(p)
	if p == "" {
		return nil, nil
	}

	return &p, nil
}

func (cmd *CreateUser) resolveRole(ctx context.Context, c *console.Console) (models.Role, error) {
	if cmd.role != "" {
		r := models.Role(strings.ToLower(strings.TrimSpace(cmd.role)))
		if r != models.RoleAdmin && r != models.RoleWriter {
			return "", errors.New("role must be either admin or writer")
		}
		return r, nil
	}

	return c.Select(ctx, "Account role", []console.Item[models.Role]{
		{Value: models.RoleAdmin, Label: "Admin", Hint: "Full access: posts, categories, tags, comments, users"},
		{Value: models.RoleWriter, Label: "Writer", Hint: "Create and manage own blog posts & comments"},
	}, console.Default(models.RoleWriter))
}

func (cmd *CreateUser) resolvePassword(ctx context.Context, c *console.Console) (string, error) {
	if cmd.password != "" {
		if len(cmd.password) < 8 {
			return "", errors.New("password must be at least 8 characters")
		}
		return cmd.password, nil
	}

	for {
		pw, err := c.Secret(ctx, "Password (min 8 characters)",
			console.Required(),
			console.Validate(func(input string) error {
				if len(input) < 8 {
					return errors.New("Password must be at least 8 characters.")
				}
				return nil
			}),
		)
		if err != nil {
			return "", err
		}

		confirm, err := c.Secret(ctx, "Confirm password", console.Required())
		if err != nil {
			return "", err
		}

		if pw != confirm {
			c.Error("Passwords do not match. Please try again.")
			continue
		}

		return pw, nil
	}
}

func validateUsername(ctx context.Context, username string) error {
	if !usernamePattern.MatchString(username) {
		return errors.New("Username must be 3-60 chars of lowercase letters, numbers, '_', '.', or '-'.")
	}

	exists, err := model.Query[models.User]().WhereEq("username", username).Exists(ctx)
	if err != nil {
		return err
	}
	if exists {
		return errors.New("That username is already taken.")
	}

	return nil
}

func validateEmail(ctx context.Context, email string) error {
	if _, err := mail.ParseAddress(email); err != nil || !strings.Contains(email, "@") {
		return errors.New("Enter a valid email address.")
	}

	exists, err := model.Query[models.User]().WhereEq("email", email).Exists(ctx)
	if err != nil {
		return err
	}
	if exists {
		return errors.New("That email address is already registered.")
	}

	return nil
}
