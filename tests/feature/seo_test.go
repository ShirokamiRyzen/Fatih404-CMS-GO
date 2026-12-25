package feature_test

import (
	"bytes"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"testing"

	"go.laravel.com/laraveltest"
	"go.laravel.com/storage"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestSEORobotsSitemapAndOpenGraphMeta(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("public"))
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

	expectedOG := fmt.Sprintf("http://localhost:8000/og/posts/%s/image.jpg?v=%d", post.Slug, post.UpdatedAt.Unix())

	client.Get("/posts/"+post.Slug).
		AssertOK().
		AssertMeta("og:title", metaTitle+" · Laravel").
		AssertMeta("og:type", "article").
		AssertMeta("og:url", "http://localhost:8000/posts/"+post.Slug).
		AssertMeta("og:image", expectedOG).
		AssertMeta("og:image:type", "image/jpeg").
		AssertMeta("twitter:image", expectedOG).
		AssertMeta("description", metaDesc).
		AssertSeeHTML("custom-og.png").
		AssertSeeHTML(`"@type":"Article"`)

	// Store a real PNG cover image on FakeDisk and verify /og/posts/{slug}/image.jpg returns < 300 KB JPEG.
	img := image.NewRGBA(image.Rect(0, 0, 1600, 900))
	for y := 0; y < 900; y++ {
		for x := 0; x < 1600; x++ {
			img.SetRGBA(x, y, color.RGBA{R: uint8(x % 255), G: uint8(y % 255), B: 180, A: 255})
		}
	}
	var pngBuf bytes.Buffer
	if err := png.Encode(&pngBuf, img); err != nil {
		t.Fatalf("failed to encode test png: %v", err)
	}
	if err := storage.Use("public").Put(client.Context(), "uploads/images/post-cover.png", pngBuf.Bytes()); err != nil {
		t.Fatalf("failed to store fake cover: %v", err)
	}

	cover := "/storage/uploads/images/post-cover.png"
	coverPost := client.Create(factories.Post.For(author), func(p *models.Post) {
		p.Title = "Post With Cover Image"
		p.Slug = "post-with-cover-25-12-2026"
		p.CoverImage = &cover
	})

	res := client.Get("/og/posts/" + coverPost.Slug + "/image.jpg").
		AssertOK().
		AssertHeader("Content-Type", "image/jpeg")

	if len(res.Body) == 0 || len(res.Body) > 300*1024 {
		t.Fatalf("expected OG JPEG size between 1 and 300KB, got %d bytes", len(res.Body))
	}
}
