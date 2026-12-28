package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/head"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/apitokens"
	"app/handlers/blog"
	"app/handlers/categories"
	"app/handlers/comments"
	"app/handlers/dashboard"
	"app/handlers/media"
	"app/handlers/posts"
	"app/handlers/profile"
	"app/handlers/search"
	"app/handlers/searchsuggestions"
	"app/handlers/seo"
	"app/handlers/sessions"
	"app/handlers/tags"
	"app/handlers/users"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/robots.txt", seo.Robots)
	route.Get("/sitemap.xml", seo.Sitemap)
	route.Get("/og/posts/{slug}/image.jpg", seo.OGImage).Name("seo.og.post")

	route.Get("/", blog.Index).Name("home")
	route.Get("/search", search.Index).Name("blog.search")
	route.Get("/search/suggestions", searchsuggestions.Index).Name("blog.search.suggestions")
	route.Get("/posts/{slug}", blog.Show).Name("blog.show")
	route.Post("/posts/{slug}/comments", comments.Store).Name("blog.comments.store")

	route.Middleware(auth.RedirectIfAuthenticated{}).WithHead(head.Head{Robots: "noindex, nofollow"}).Group(func(route *routing.Router) {
		route.Get("/login", sessions.Create).Name("login").WithHead(head.Head{Title: "Sign in"})
		route.Post("/login", sessions.Store).Name("login.store")
	})

	route.Middleware(auth.Authenticate{}).WithHead(head.Head{Robots: "noindex, nofollow"}).Group(func(route *routing.Router) {
		route.Post("/logout", sessions.Destroy).Name("logout")

		route.Get("/studio", dashboard.Show).Name("dashboard")

		route.Get("/studio/posts", posts.Index).Name("studio.posts.index")
		route.Get("/studio/posts/create", posts.Create).Name("studio.posts.create")
		route.Post("/studio/posts", posts.Store).Name("studio.posts.store")
		route.Get("/studio/posts/{post}/edit", posts.Edit).Name("studio.posts.edit")
		route.Put("/studio/posts/{post}", posts.Update).Name("studio.posts.update")
		route.Delete("/studio/posts/{post}", posts.Destroy).Name("studio.posts.destroy")

		route.Post("/studio/media", media.Store).Name("studio.media.store")

		route.Get("/studio/categories", categories.Index).Name("studio.categories.index")
		route.Post("/studio/categories", categories.Store).Name("studio.categories.store")
		route.Put("/studio/categories/{category}", categories.Update).Name("studio.categories.update")
		route.Delete("/studio/categories/{category}", categories.Destroy).Name("studio.categories.destroy")

		route.Get("/studio/tags", tags.Index).Name("studio.tags.index")
		route.Post("/studio/tags", tags.Store).Name("studio.tags.store")
		route.Delete("/studio/tags/{tag}", tags.Destroy).Name("studio.tags.destroy")

		route.Get("/studio/comments", comments.Index).Name("studio.comments.index")
		route.Post("/studio/comments/{comment}/reply", comments.Reply).Name("studio.comments.reply")
		route.Patch("/studio/comments/{comment}", comments.Update).Name("studio.comments.update")
		route.Delete("/studio/comments/{comment}", comments.Destroy).Name("studio.comments.destroy")

		route.Get("/studio/users", users.Index).Name("studio.users.index")

		route.Get("/studio/api-mcp", apitokens.Index).Name("studio.api.index")
		route.Post("/studio/api-tokens", apitokens.Store).Name("studio.tokens.store")
		route.Delete("/studio/api-tokens/{token}", apitokens.Destroy).Name("studio.tokens.destroy")

		route.Get("/studio/profile", profile.Edit).Name("studio.profile.edit")
		route.Put("/studio/profile", profile.Update).Name("studio.profile.update")
		route.Post("/studio/profile/avatar", profile.UpdateAvatar).Name("studio.profile.avatar")
		route.Delete("/studio/profile/avatar", profile.DestroyAvatar).Name("studio.profile.avatar.destroy")
		route.Put("/studio/profile/password", profile.UpdatePassword).Name("studio.profile.password")
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
