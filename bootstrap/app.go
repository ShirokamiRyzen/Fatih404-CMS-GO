package bootstrap

import (
	"net/http"
	"os"
	"strings"

	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/mysql"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/commands"
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/jobs"
	"app/listeners"
	"app/mails"
	"app/models"
	"app/resources"
	"app/routes"
	"app/services"
)

func Options() laravel.Options {
	return laravel.Options{
		Configure: configure,
		Register:  register,
		Routes: laravel.Routes{
			Web:      routes.Web,
			API:      routes.API,
			Channels: routes.Channels,
			Health:   "/up",
		},
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			m.Proxies = trustedProxies()
			m.Web.Append(auth.Session[models.User]{Username: "login"})

			m.Web.Append(inertia.Middleware{
				Share:          share,
				ErrorPage:      "Error",
				EncryptHistory: true,
			})
		},
		Views: resources.Views,

		Head: head.Config{
			Defaults: head.Head{
				Description: "Notes, essays, and stories — minimalist publishing built with Laravel for Go.",
				Canonical:   head.CurrentURL(),
				Type:        "website",
				TwitterCard: "summary_large_image",
				Images: []head.Image{
					{URL: "/og-default.png", Width: 1200, Height: 630, Alt: "Fatih404 Journal"},
				},
				ThemeColors: []head.ThemeColor{
					{Color: "#fafaf9"},
					{Color: "#0c0c0e", Media: head.Dark},
				},
			},
			Errors: func(status int) head.Head {
				if status == http.StatusNotFound {
					return head.Head{
						Robots:      "noindex, follow",
						Description: "The page you are looking for could not be found.",
					}
				}
				return head.Head{Robots: "noindex, follow"}
			},
		},

		Users: []laravel.UserProvider{laravel.Users[models.User](models.Users{})},

		Drivers:    []db.Driver{mysql.Driver},
		Migrations: migrations.All,
		Schema:     schema.Dumps,
		Seeders:    seeders.All,

		Commands:  commands.All,
		Schedule:  commands.Schedule,
		Listeners: listeners.All,
		Jobs:      jobs.All,

		Services: laravel.BuildServices(services.New),
	}
}

func share(r *web.Request) (inertia.Props, error) {
	return inertia.Props{
		"name":   config.From(r).App.Name,
		"status": r.Session().Get("status"),
		"auth": map[string]any{
			"user": models.CurrentUser(r),
		},
	}, nil
}

func configure(cfg *config.Config, env *config.Env) {
	root := strings.TrimSpace(env.String("PUBLIC_STORAGE_ROOT"))
	mount := strings.TrimSpace(env.String("PUBLIC_STORAGE_MOUNT"))
	if root == "" && mount == "" {
		return
	}

	if root == "" {
		root = "storage/app/public"
	}
	if mount == "" {
		mount = "/storage"
	} else if !strings.HasPrefix(mount, "/") {
		mount = "/" + mount
	}

	cfg.Filesystems.Disks["public"] = config.LocalDisk{
		Root:   root,
		Mount:  mount,
		Public: true,
	}
}

func trustedProxies() []string {
	raw := strings.TrimSpace(os.Getenv("TRUSTED_PROXIES"))
	if raw == "" {
		return []string{"127.0.0.1", "::1"}
	}

	var proxies []string
	for _, p := range strings.Split(raw, ",") {
		if trimmed := strings.TrimSpace(p); trimmed != "" {
			proxies = append(proxies, trimmed)
		}
	}
	if len(proxies) == 0 {
		return []string{"127.0.0.1", "::1"}
	}

	return proxies
}

func register(app *laravel.Registrar) error {
	app.Mailer("smtp", mails.SMTP{
		Host:       app.Env().String("MAIL_HOST"),
		Port:       app.Env().String("MAIL_PORT"),
		Username:   app.Env().String("MAIL_USERNAME"),
		Password:   app.Env().String("MAIL_PASSWORD"),
		Encryption: app.Env().String("MAIL_ENCRYPTION"),
	})

	return nil
}
