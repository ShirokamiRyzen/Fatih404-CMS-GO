package routes

import (
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/apitokens"
	"app/handlers/apiv1"
	"app/handlers/mcp"
	"app/handlers/media"
)

func API(route *routing.Router, cfg *config.Config) {
	route.Get("/version", version)

	route.Middleware(auth.Via(apitokens.User)).Group(func(route *routing.Router) {
		route.Post("/mcp", mcp.Handle)

		route.Get("/v1/me", apiv1.Me)
		route.Get("/v1/posts", apiv1.ListPosts)
		route.Post("/v1/posts", apiv1.CreatePost)
		route.Get("/v1/posts/{post}", apiv1.ShowPost)
		route.Put("/v1/posts/{post}", apiv1.UpdatePost)
		route.Delete("/v1/posts/{post}", apiv1.DeletePost)

		route.Get("/v1/categories", apiv1.ListCategories)
		route.Post("/v1/categories", apiv1.CreateCategory)
		route.Get("/v1/tags", apiv1.ListTags)
		route.Get("/v1/comments", apiv1.ListComments)
		route.Post("/v1/media", media.Store)
	})
}

func version(*web.Request) *web.Response {
	return web.JSON(map[string]string{"laravel": laravel.Version})
}
