package seo

import (
	"fmt"
	"strings"
	"time"

	"go.laravel.com/config"
	"go.laravel.com/date"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Robots(r *web.Request) *web.Response {
	baseURL := strings.TrimRight(config.From(r).App.URL, "/")
	body := fmt.Sprintf("User-agent: *\nAllow: /\nDisallow: /studio\nDisallow: /login\n\nSitemap: %s/sitemap.xml\n", baseURL)

	return web.Text(body)
}

func Sitemap(r *web.Request) *web.Response {
	baseURL := strings.TrimRight(config.From(r).App.URL, "/")
	now := date.Now(r)

	posts, err := model.Query[models.Post]().
		WhereEq("status", models.StatusPublished).
		WhereNotNull("published_at").
		Where("published_at", "<=", now).
		Latest("published_at").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	var b strings.Builder
	b.WriteString(`<?xml version="1.0" encoding="UTF-8"?>` + "\n")
	b.WriteString(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` + "\n")
	b.WriteString(fmt.Sprintf("  <url>\n    <loc>%s/</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n", xmlEscape(baseURL)))

	for _, post := range posts {
		lastmod := post.UpdatedAt
		if post.PublishedAt != nil && post.PublishedAt.After(lastmod) {
			lastmod = *post.PublishedAt
		}
		b.WriteString(fmt.Sprintf(
			"  <url>\n    <loc>%s/posts/%s</loc>\n    <lastmod>%s</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n",
			xmlEscape(baseURL),
			xmlEscape(post.Slug),
			lastmod.UTC().Format(time.RFC3339),
		))
	}

	b.WriteString(`</urlset>`)

	return web.Text(b.String()).WithHeader("Content-Type", "application/xml; charset=utf-8")
}

func xmlEscape(s string) string {
	r := strings.NewReplacer(
		"&", "&amp;",
		"<", "&lt;",
		">", "&gt;",
		`"`, "&quot;",
		"'", "&apos;",
	)
	return r.Replace(s)
}
