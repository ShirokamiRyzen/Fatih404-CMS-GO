package feature_test

import (
	"fmt"
	"net/url"
	"strings"
	"testing"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestPublicBlogRendersAndAdvancedSearchFilters(t *testing.T) {
	client := tests.New(t)
	author := client.Create(factories.User, func(u *models.User) {
		u.Username = "alice"
	})
	otherAuthor := client.Create(factories.User, func(u *models.User) {
		u.Username = "bob"
	})
	catGo := client.Create(factories.Category, func(c *models.Category) {
		c.Name = "Engineering"
		c.Slug = "engineering"
	})
	catDesign := client.Create(factories.Category, func(c *models.Category) {
		c.Name = "Design"
		c.Slug = "design"
	})
	tagGo := client.Create(factories.Tag, func(tg *models.Tag) {
		tg.Name = "golang"
		tg.Slug = "golang"
	})
	tagWeb := client.Create(factories.Tag, func(tg *models.Tag) {
		tg.Name = "web"
		tg.Slug = "web"
	})

	date1 := time.Date(2025, 3, 14, 10, 0, 0, 0, time.UTC)
	date2 := time.Date(2026, 7, 20, 10, 0, 0, 0, time.UTC)
	cover := "/storage/uploads/images/cover.png"

	p1 := client.Create(factories.Post.For(author), func(p *models.Post) {
		p.Title = "Minimalist Go CMS"
		p.Slug = "minimalist-go-cms"
		p.Content = "<p>Deep dive into Go architecture</p>"
		p.CategoryID = &catGo.ID
		p.CoverImage = &cover
		p.ReadingTime = 8
		p.Views = 250
		p.PublishedAt = &date1
	})
	if err := model.Attach(client.Context(), &p1, tagGo, tagWeb); err != nil {
		t.Fatal(err)
	}

	p2 := client.Create(factories.Post.For(otherAuthor), func(p *models.Post) {
		p.Title = "Typography Notes"
		p.Slug = "typography-notes"
		p.Content = "<p>Editorial spacing and hierarchy</p>"
		p.CategoryID = &catDesign.ID
		p.ReadingTime = 3
		p.Views = 40
		p.PublishedAt = &date2
	})
	if err := model.Attach(client.Context(), &p2, tagWeb); err != nil {
		t.Fatal(err)
	}

	client.Create(factories.Post.For(author).State(factories.Draft), func(p *models.Post) {
		p.Title = "Secret Draft"
		p.Slug = "secret-draft"
		p.Content = "<p>Minimalist secret content</p>"
	})

	client.Get("/").
		AssertOK().
		AssertInertia("Blog/Index").
		AssertPropCount("posts.data", 2)

	client.Get("/search").
		AssertOK().
		AssertInertia("Blog/Search").
		AssertPropCount("posts.data", 2)

	client.Get("/search?q=Minimalist&in=title").
		AssertOK().
		AssertPropCount("posts.data", 1).
		AssertProp("posts.data.0.slug", "minimalist-go-cms")

	client.Get("/search?q=architecture&in=content").
		AssertOK().
		AssertPropCount("posts.data", 1).
		AssertProp("posts.data.0.slug", "minimalist-go-cms")

	client.Get("/search?category=engineering").
		AssertOK().
		AssertPropCount("posts.data", 1).
		AssertProp("posts.data.0.slug", "minimalist-go-cms")

	client.Get("/search?tags=golang,web&tag_mode=all").
		AssertOK().
		AssertPropCount("posts.data", 1).
		AssertProp("posts.data.0.slug", "minimalist-go-cms")

	client.Get("/search?tags=golang,web&tag_mode=any").
		AssertOK().
		AssertPropCount("posts.data", 2)

	client.Get("/search?author=alice&min_read=5&min_views=100&has_cover=1").
		AssertOK().
		AssertPropCount("posts.data", 1).
		AssertProp("posts.data.0.slug", "minimalist-go-cms")

	client.Get("/search?year=2025&month=3&day=14").
		AssertOK().
		AssertPropCount("posts.data", 1).
		AssertProp("posts.data.0.slug", "minimalist-go-cms")

	client.Get("/search?date_from=2026-01-01&date_to=2026-12-31").
		AssertOK().
		AssertPropCount("posts.data", 1).
		AssertProp("posts.data.0.slug", "typography-notes")

	client.Get("/search?sort=most_viewed").
		AssertOK().
		AssertProp("posts.data.0.slug", "minimalist-go-cms")

	client.Get("/search/suggestions?q=Minimalist").
		AssertOK().
		AssertJSON(map[string]any{
			"query": "Minimalist",
			"total": 1,
		})

	client.Get("/posts/secret-draft").AssertNotFound()
}

func TestLoginWithEmailOrUsernameAndNoPublicRegisterRoute(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User, func(u *models.User) {
		u.Username = "fatih404"
		u.Email = "fatih@example.com"
	})

	client.Get("/register").AssertNotFound()
	client.Get("/login").AssertOK().AssertInertia("Auth/Login")

	client.Post("/login", url.Values{
		"login":    {"fatih404"},
		"password": {"password"},
	}).AssertRedirect("/studio").AssertAuthenticatedAs(&user)

	client.NewBrowser().Post("/login", url.Values{
		"login":    {"fatih@example.com"},
		"password": {"password"},
	}).AssertRedirect("/studio").AssertAuthenticatedAs(&user)
}

func TestWriterAndAdminPostAuthorization(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	writerA := client.Create(factories.User)
	writerB := client.Create(factories.User)
	cat := client.Create(factories.Category)

	client.ActingAs(&writerA).PostJSON("/studio/posts", map[string]any{
		"title":       "Writer A Article",
		"content":     "<p>Hello world</p>",
		"category_id": cat.ID,
		"tags":        []string{"#golang", "cms"},
		"status":      "published",
	}).AssertRedirectContains("/studio/posts/")

	post, err := model.Query[models.Post]().WhereEq("title", "Writer A Article").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if post.ReadingTime < 1 {
		t.Errorf("expected reading_time >= 1, got %d", post.ReadingTime)
	}
	if !strings.HasPrefix(post.Slug, "writer-a-article-") {
		t.Errorf("expected month-year slug suffix, got %q", post.Slug)
	}

	// Visiting published post increments views.
	client.Get("/posts/"+post.Slug).AssertOK().AssertProp("post.views", 1)
	client.Get("/posts/"+post.Slug).AssertOK().AssertProp("post.views", 2)

	// Writer B cannot edit or delete Writer A's post.
	client.ActingAs(&writerB).GetRoute("studio.posts.edit", &post).AssertForbidden()
	client.ActingAs(&writerB).Delete(client.Route("studio.posts.destroy", &post)).AssertForbidden()

	// Admin can edit Writer A's post.
	client.ActingAs(&admin).GetRoute("studio.posts.edit", &post).AssertOK()

	// Writer cannot access Admin-only routes.
	client.ActingAs(&writerA).Get("/studio/categories").AssertForbidden()
	client.ActingAs(&writerA).Get("/studio/tags").AssertForbidden()
	client.ActingAs(&writerA).Get("/studio/users").AssertForbidden()

	// Admin can create categories.
	client.ActingAs(&admin).From("/studio/categories").Post("/studio/categories", url.Values{
		"name": {"Tutorials"},
	}).AssertRedirectBack()
	client.AssertDatabaseHas("categories", db.Values{"slug": "tutorials"})
}

func TestCommentsSupportAnonymousAndAuthenticatedUsersWithLinkColor(t *testing.T) {
	client := tests.New(t)
	writer := client.Create(factories.User)
	post := client.Create(factories.Post.For(writer), func(p *models.Post) {
		p.Slug = "comment-target"
	})

	// Anonymous requires author_name.
	client.Post("/posts/comment-target/comments", url.Values{
		"body": {"Missing name"},
	}).AssertInvalid("author_name")

	// Anonymous comment succeeds.
	client.Post("/posts/comment-target/comments", url.Values{
		"author_name": {"Guest Reader"},
		"body":        {"Check https://example.com/demo.gif"},
	}).AssertRedirect("/posts/comment-target")

	client.AssertDatabaseHas("comments", db.Values{
		"post_id":     post.ID,
		"author_name": "Guest Reader",
	})

	// Authenticated writer comment uses their account name & user_id.
	client.ActingAs(&writer).Post("/posts/comment-target/comments", url.Values{
		"body": {"Thanks for reading! https://youtu.be/dQw4w9WgXcQ"},
	}).AssertRedirect("/posts/comment-target")

	client.AssertDatabaseHas("comments", db.Values{
		"post_id":     post.ID,
		"user_id":     writer.ID,
		"author_name": writer.Name,
	})

	parentComment, err := model.Query[models.Comment]().Where("post_id", "=", post.ID).First(client.Context())
	if err != nil {
		t.Fatalf("failed to load parent comment: %v", err)
	}

	// Threaded reply links to parent_id.
	client.ActingAs(&writer).Post("/posts/comment-target/comments", url.Values{
		"parent_id": {fmt.Sprintf("%d", parentComment.ID)},
		"body":      {"Replying to guest reader!"},
	}).AssertRedirect("/posts/comment-target")

	client.AssertDatabaseHas("comments", db.Values{
		"post_id":   post.ID,
		"parent_id": parentComment.ID,
		"body":      "Replying to guest reader!",
	})
}

func TestCommentUpdateAuthorization(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	author := client.Create(factories.User)
	otherWriter := client.Create(factories.User)
	post := client.Create(factories.Post.For(author), func(p *models.Post) {
		p.Slug = "edit-comment-target"
	})

	comment := client.Create(factories.Comment, func(c *models.Comment) {
		c.PostID = post.ID
		c.UserID = &author.ID
		c.AuthorName = author.Name
		c.Body = "Original body"
	})

	// Another writer cannot edit someone else's comment.
	client.ActingAs(&otherWriter).Patch(fmt.Sprintf("/studio/comments/%d", comment.ID), url.Values{
		"body": {"Unauthorized edit"},
	}).AssertForbidden()

	// Author can edit their own comment.
	client.ActingAs(&author).From("/posts/edit-comment-target").Patch(fmt.Sprintf("/studio/comments/%d", comment.ID), url.Values{
		"body": {"Edited by author"},
	}).AssertRedirect("/posts/edit-comment-target")

	client.AssertDatabaseHas("comments", db.Values{
		"id":   comment.ID,
		"body": "Edited by author",
	})

	// Admin can edit any comment.
	client.ActingAs(&admin).From("/studio/comments").Patch(fmt.Sprintf("/studio/comments/%d", comment.ID), url.Values{
		"body": {"Edited by admin"},
	}).AssertRedirect("/studio/comments")

	client.AssertDatabaseHas("comments", db.Values{
		"id":   comment.ID,
		"body": "Edited by admin",
	})
}

func TestMediaUploadRequiresAuthAndStoresImage(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("public"))
	writer := client.Create(factories.User)

	client.Upload("/studio/media", nil, webtest.FakeImage("file", "photo.png", 100, 100)).
		AssertRedirect("/login")

	res := client.ActingAs(&writer).
		Upload("/studio/media", nil, webtest.FakeImage("file", "photo.png", 100, 100)).
		AssertOK()

	res.AssertJSON(map[string]any{"kind": "image"})
}

func TestStudioCommentReplyAndPaginatedFilters(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	cat := client.Create(factories.Category)
	tag := client.Create(factories.Tag)
	post := client.Create(factories.Post.For(admin), func(p *models.Post) {
		p.Title = "Studio Filter Target"
		p.Slug = "studio-filter-target"
		p.CategoryID = &cat.ID
	})
	parent := client.Create(factories.Comment, func(c *models.Comment) {
		c.PostID = post.ID
		c.AuthorName = "Reader"
		c.Body = "Parent question"
	})

	client.ActingAs(&admin).From("/studio/comments").
		Post(fmt.Sprintf("/studio/comments/%d/reply", parent.ID), url.Values{
			"body": {"Studio reply answer"},
		}).
		AssertRedirect("/studio/comments")

	client.AssertDatabaseHas("comments", db.Values{
		"post_id":   post.ID,
		"parent_id": parent.ID,
		"body":      "Studio reply answer",
	})

	client.ActingAs(&admin).
		Get(fmt.Sprintf("/studio/comments?q=Studio+reply&type=reply&post_id=%d", post.ID)).
		AssertOK().
		AssertInertia("Studio/Comments/Index")

	client.ActingAs(&admin).
		Get(fmt.Sprintf("/studio/posts?q=Target&status=published&category_id=%d", cat.ID)).
		AssertOK().
		AssertInertia("Studio/Posts/Index")

	client.ActingAs(&admin).
		Get(fmt.Sprintf("/studio/categories?q=%s", url.QueryEscape(cat.Name))).
		AssertOK().
		AssertInertia("Studio/Categories/Index")

	client.ActingAs(&admin).
		Get(fmt.Sprintf("/studio/tags?q=%s", url.QueryEscape(tag.Name))).
		AssertOK().
		AssertInertia("Studio/Tags/Index")

	client.ActingAs(&admin).
		Get("/studio/users?role=admin").
		AssertOK().
		AssertInertia("Studio/Users/Index")
}
