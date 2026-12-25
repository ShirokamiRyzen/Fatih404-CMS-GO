package feature_test

import (
	"testing"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestSEORobotsSitemapAndOpenGraphMeta(t *testing.T) {
	client := tests.New(t)
	author := client.Create(factories.User)

	metaTitle := "Custom SEO Title"
	metaDesc := "Custom OpenGraph and search description."
	ogImg := "/storage/uploads/images/custom-og.png"

	post := client.Create(factories.Post.For(author), func(p *models.Post) {
		p.Title = "Original Article Title"
		p.Slug = "original-article-25-12-2026"
		p.MetaTitle = &metaTitle
		p.MetaDescription = &metaDesc
		p.OGImage = &ogImg
	})

	client.Create(factories.Post.For(author).State(factories.Draft), func(p *models.Post) {
		p.Title = "Hidden Draft"
		p.Slug = "hidden-draft-25-12-2026"
	})

	client.Get("/robots.txt").
		AssertOK().
		AssertSee("Sitemap:").
		AssertSee("Disallow: /studio")

	client.Get("/sitemap.xml").
		AssertOK().
		AssertSee("/posts/" + post.Slug).
		AssertDontSee("hidden-draft-25-12-2026")

	client.Get("/posts/"+post.Slug).
		AssertOK().
		AssertMeta("og:title", metaTitle+" · Laravel").
		AssertMeta("og:type", "article").
		AssertMeta("description", metaDesc).
		AssertSeeHTML("custom-og.png").
		AssertSeeHTML(`"@type":"Article"`)

	cover := "/storage/uploads/images/post-cover.jpg"
	coverPost := client.Create(factories.Post.For(author), func(p *models.Post) {
		p.Title = "Post With Cover Image"
		p.Slug = "post-with-cover-25-12-2026"
		p.CoverImage = &cover
	})

	client.Get("/posts/"+coverPost.Slug).
		AssertOK().
		AssertMeta("og:image", "http://localhost:8000/storage/uploads/images/post-cover.jpg").
		AssertMeta("twitter:image", "http://localhost:8000/storage/uploads/images/post-cover.jpg").
		AssertDontSeeHTML("og-default.png")
}
