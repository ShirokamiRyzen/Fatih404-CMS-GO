package apitokens

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

// User authenticates API and MCP requests using a Bearer personal access token.
func User(r *web.Request) (*models.User, error) {
	raw := strings.TrimSpace(r.BearerToken())
	if raw == "" {
		return nil, nil
	}

	sum := sha256.Sum256([]byte(raw))
	hashHex := hex.EncodeToString(sum[:])

	tok, err := model.Query[models.APIToken]().
		WhereEq("token_hash", hashHex).
		With("user").
		First(r)
	if err != nil {
		if db.IsNotFound(err) {
			return nil, nil
		}
		return nil, err
	}

	if tok.User == nil {
		return nil, nil
	}

	_, _ = db.Table("api_tokens").
		WhereEq("id", tok.ID).
		Update(r, db.Values{"last_used_at": date.Now(r)})

	return tok.User, nil
}

type StoreToken struct {
	Name string `json:"name"`
}

func (f *StoreToken) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(100)),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	tokens, err := model.Query[models.APIToken]().
		WhereEq("user_id", user.ID).
		Latest("created_at").
		Latest("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Studio/Developer/Index", inertia.Props{
		"tokens": tokens,
		"appUrl": strings.TrimRight(config.From(r).App.URL, "/"),
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreToken]()
	if err != nil {
		return web.Fail(err)
	}

	secret := make([]byte, 24)
	if _, err := rand.Read(secret); err != nil {
		return web.Fail(err)
	}

	plain := "cms_" + hex.EncodeToString(secret)
	sum := sha256.Sum256([]byte(plain))

	token := models.APIToken{
		UserID:      models.CurrentUser(r).ID,
		Name:        strings.TrimSpace(form.Name),
		TokenHash:   hex.EncodeToString(sum[:]),
		TokenPrefix: plain[:12],
	}

	if err := model.Create(r, &token); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "new_token", plain)
	inertia.Flash(r, "status", "API token created. Copy it now — it won't be shown again.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	token, err := model.FromRoute[models.APIToken](r, "token")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.DeleteAPIToken(&token)); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &token); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "API token revoked.")

	return web.Back()
}
