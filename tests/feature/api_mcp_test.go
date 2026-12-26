package feature_test

import (
	"bytes"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"net/url"
	"strings"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func seedToken(t *testing.T, client *laraveltest.Client, user models.User, plain string) models.APIToken {
	t.Helper()
	sum := sha256.Sum256([]byte(plain))
	tok := models.APIToken{
		UserID:      user.ID,
		Name:        "Test Agent",
		TokenHash:   hex.EncodeToString(sum[:]),
		TokenPrefix: plain[:12],
	}
	if err := model.Create(client.Context(), &tok); err != nil {
		t.Fatal(err)
	}
	return tok
}

func TestStudioAPITokenCreationAndRevocation(t *testing.T) {
	client := tests.New(t)
	writer := client.Create(factories.User)

	client.ActingAs(&writer).Get("/studio/api-mcp").AssertOK().AssertInertia("Studio/Developer/Index")

	client.ActingAs(&writer).From("/studio/api-mcp").Post("/studio/api-tokens", url.Values{
		"name": {"My AI Agent"},
	}).AssertRedirectBack()

	client.AssertDatabaseHas("api_tokens", db.Values{
		"user_id": writer.ID,
		"name":    "My AI Agent",
	})

	tok, err := model.Query[models.APIToken]().WhereEq("user_id", writer.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&writer).From("/studio/api-mcp").Delete(client.Route("studio.tokens.destroy", &tok)).AssertRedirectBack()
	client.AssertDatabaseMissing("api_tokens", db.Values{"id": tok.ID})
}

func TestRestAPIV1WithBearerTokenAndRoleAuthorization(t *testing.T) {
	client := tests.New(t)
	writer := client.Create(factories.User)
	otherWriter := client.Create(factories.User)

	const plainToken = "cms_test_token_1234567890abcdef1234567890abcdef"
	const otherToken = "cms_other_token_1234567890abcdef1234567890abcd"
	seedToken(t, client, writer, plainToken)
	seedToken(t, client, otherWriter, otherToken)

	client.GetJSON("/api/v1/me").AssertUnauthorized()

	client.WithToken(plainToken).GetJSON("/api/v1/me").AssertOK().AssertJSON(map[string]any{
		"username": writer.Username,
		"role":     "writer",
	})

	client.WithToken(plainToken).PostJSON("/api/v1/posts", map[string]any{
		"title":   "API Published Article",
		"content": "<p>Written via REST API</p>",
		"tags":    []string{"api", "golang"},
		"status":  "published",
	}).AssertCreated().AssertJSONPath("data.title", "API Published Article")

	post, err := model.Query[models.Post]().WhereEq("title", "API Published Article").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	// Writer cannot create categories (Admin only).
	client.WithToken(plainToken).PostJSON("/api/v1/categories", map[string]any{
		"name": "Restricted",
	}).AssertForbidden()

	// Other writer's token cannot update or delete this post.
	postURL := fmt.Sprintf("/api/v1/posts/%d", post.ID)
	client.WithToken(otherToken).PutJSON(postURL, map[string]any{"title": "Hijacked"}).AssertForbidden()
	client.WithToken(otherToken).DeleteJSON(postURL).AssertForbidden()

	// Owner can update and delete.
	client.WithToken(plainToken).PutJSON(postURL, map[string]any{"title": "Updated via API"}).
		AssertOK().
		AssertJSONPath("data.title", "Updated via API")
	client.WithToken(plainToken).DeleteJSON(postURL).AssertNoContent()
}

func TestMCPServerProtocolAndTools(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	const token = "cms_mcp_admin_1234567890abcdef1234567890abcdef"
	seedToken(t, client, admin, token)

	client.PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      1,
		"method":  "initialize",
	}).AssertUnauthorized()

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      1,
		"method":  "initialize",
	}).AssertOK().AssertJSONPath("result.serverInfo.name", "fatih404-cms")

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      2,
		"method":  "tools/list",
	}).AssertOK().AssertJSONCount("result.tools", 17)

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      3,
		"method":  "tools/call",
		"params": map[string]any{
			"name": "create_post",
			"arguments": map[string]any{
				"title":   "Written by MCP Agent",
				"content": "<p>Hello from MCP!</p>",
				"tags":    []string{"mcp", "ai"},
				"status":  "published",
			},
		},
	}).AssertOK().AssertJSONPath("result.isError", false)

	client.AssertDatabaseHas("posts", db.Values{
		"title":  "Written by MCP Agent",
		"status": "published",
	})

	createdPost, err := model.Query[models.Post]().Where("title", "=", "Written by MCP Agent").First(client.Context())
	if err != nil {
		t.Fatalf("failed to load MCP created post: %v", err)
	}

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      4,
		"method":  "tools/call",
		"params": map[string]any{
			"name": "create_comment",
			"arguments": map[string]any{
				"post_id": createdPost.ID,
				"body":    "Initial MCP comment",
			},
		},
	}).AssertOK().AssertJSONPath("result.isError", false)

	client.AssertDatabaseHas("comments", db.Values{
		"post_id": createdPost.ID,
		"body":    "Initial MCP comment",
	})

	createdComment, err := model.Query[models.Comment]().Where("post_id", "=", createdPost.ID).First(client.Context())
	if err != nil {
		t.Fatalf("failed to load MCP created comment: %v", err)
	}

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      5,
		"method":  "tools/call",
		"params": map[string]any{
			"name": "update_comment",
			"arguments": map[string]any{
				"id":   createdComment.ID,
				"body": "Updated MCP comment",
			},
		},
	}).AssertOK().AssertJSONPath("result.isError", false)

	client.AssertDatabaseHas("comments", db.Values{
		"id":   createdComment.ID,
		"body": "Updated MCP comment",
	})

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      6,
		"method":  "tools/call",
		"params": map[string]any{
			"name": "reply_comment",
			"arguments": map[string]any{
				"comment_id": createdComment.ID,
				"body":       "Reply from MCP",
			},
		},
	}).AssertOK().AssertJSONPath("result.isError", false)

	client.AssertDatabaseHas("comments", db.Values{
		"parent_id": createdComment.ID,
		"body":      "Reply from MCP",
	})

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      7,
		"method":  "tools/call",
		"params": map[string]any{
			"name": "delete_comment",
			"arguments": map[string]any{
				"id": createdComment.ID,
			},
		},
	}).AssertOK().AssertJSONPath("result.isError", false)

	client.AssertDatabaseMissing("comments", db.Values{
		"id": createdComment.ID,
	})

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      8,
		"method":  "resources/list",
	}).AssertOK().AssertJSONCount("result.resources", 3)
}

func TestMCPLatexPostSupport(t *testing.T) {
	client := tests.New(t)
	writer := client.Create(factories.User)

	const token = "cms_mcp_latex_1234567890abcdef1234567890abcdef1"
	seedToken(t, client, writer, token)

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      1,
		"method":  "tools/list",
	}).AssertOK().AssertSee("LaTeX")

	latexContent := `<p>Inline <span data-type="inline-math" data-latex="E=mc^2"></span></p><div data-type="block-math" data-latex="\int_0^1 x^2\,dx = \frac{1}{3}"></div><p>Also $$a^2 + b^2 = c^2$$</p>`

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      2,
		"method":  "tools/call",
		"params": map[string]any{
			"name": "create_post",
			"arguments": map[string]any{
				"title":   "LaTeX Math Article",
				"content": latexContent,
				"status":  "published",
			},
		},
	}).AssertOK().AssertJSONPath("result.isError", false)

	post, err := model.Query[models.Post]().WhereEq("title", "LaTeX Math Article").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if post.Content != latexContent {
		t.Fatalf("expected LaTeX content preserved, got %q", post.Content)
	}
}

func TestMCPPaginatedFiltersAndListUsers(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	writer := client.Create(factories.User)
	cat := client.Create(factories.Category)
	tag := client.Create(factories.Tag)

	post := client.Create(factories.Post.For(writer), func(p *models.Post) {
		p.Title = "MCP Searchable Post"
		p.Slug = "mcp-searchable-post"
		p.CategoryID = &cat.ID
	})
	parent := client.Create(factories.Comment, func(c *models.Comment) {
		c.PostID = post.ID
		c.AuthorName = "Reader"
		c.Body = "Root question"
	})
	client.Create(factories.Comment, func(c *models.Comment) {
		c.PostID = post.ID
		c.ParentID = &parent.ID
		c.AuthorName = "Writer"
		c.Body = "Filtered MCP reply"
	})

	const adminToken = "cms_mcp_admin_filter_1234567890abcdef1234567890"
	const writerToken = "cms_mcp_writer_filter_1234567890abcdef123456789"
	seedToken(t, client, admin, adminToken)
	seedToken(t, client, writer, writerToken)

	client.WithToken(adminToken).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      1,
		"method":  "tools/call",
		"params": map[string]any{
			"name": "list_posts",
			"arguments": map[string]any{
				"q":             "Searchable",
				"category_slug": cat.Slug,
				"page":          1,
				"limit":         5,
			},
		},
	}).AssertOK().AssertJSONPath("result.isError", false).AssertSee("MCP Searchable Post")

	client.WithToken(adminToken).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      2,
		"method":  "tools/call",
		"params": map[string]any{
			"name": "list_comments",
			"arguments": map[string]any{
				"post_id": post.ID,
				"q":       "Filtered MCP",
				"type":    "reply",
				"page":    1,
				"limit":   5,
			},
		},
	}).AssertOK().AssertJSONPath("result.isError", false).AssertSee("Filtered MCP reply")

	client.WithToken(adminToken).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      3,
		"method":  "tools/call",
		"params": map[string]any{
			"name":      "list_categories",
			"arguments": map[string]any{"q": cat.Name, "page": 1, "limit": 5},
		},
	}).AssertOK().AssertJSONPath("result.isError", false).AssertSee(cat.Slug)

	client.WithToken(adminToken).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      4,
		"method":  "tools/call",
		"params": map[string]any{
			"name":      "list_tags",
			"arguments": map[string]any{"q": tag.Name, "page": 1, "limit": 5},
		},
	}).AssertOK().AssertJSONPath("result.isError", false).AssertSee(tag.Slug)

	client.WithToken(adminToken).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      5,
		"method":  "tools/call",
		"params": map[string]any{
			"name":      "list_users",
			"arguments": map[string]any{"role": "admin", "page": 1, "limit": 5},
		},
	}).AssertOK().AssertJSONPath("result.isError", false).AssertSee(admin.Username)

	client.WithToken(writerToken).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      6,
		"method":  "tools/call",
		"params": map[string]any{
			"name":      "list_users",
			"arguments": map[string]any{},
		},
	}).AssertOK().AssertJSONPath("result.isError", true)
}

func TestMCPMediaUploadListAndDelete(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("public"))
	writer := client.Create(factories.User)

	const token = "cms_mcp_media_1234567890abcdef1234567890abcdef"
	seedToken(t, client, writer, token)

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      1,
		"method":  "tools/list",
	}).AssertOK().AssertJSONCount("result.tools", 17)

	var pngBuf bytes.Buffer
	img := image.NewRGBA(image.Rect(0, 0, 4, 4))
	img.Set(0, 0, color.RGBA{R: 255, A: 255})
	if err := png.Encode(&pngBuf, img); err != nil {
		t.Fatal(err)
	}

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      2,
		"method":  "tools/call",
		"params": map[string]any{
			"name": "upload_media",
			"arguments": map[string]any{
				"filename":       "Sample Diagram.png",
				"content_base64": base64.StdEncoding.EncodeToString(pngBuf.Bytes()),
			},
		},
	}).AssertOK().AssertJSONPath("result.isError", false).AssertSee("uploads/images/")

	pdfBytes := []byte("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n")
	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      3,
		"method":  "tools/call",
		"params": map[string]any{
			"name": "upload_media",
			"arguments": map[string]any{
				"filename":       "Whitepaper 2026.pdf",
				"content_base64": base64.StdEncoding.EncodeToString(pdfBytes),
			},
		},
	}).AssertOK().AssertJSONPath("result.isError", false).AssertSee("uploads/documents/")

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      4,
		"method":  "tools/call",
		"params": map[string]any{
			"name": "upload_media",
			"arguments": map[string]any{
				"filename":       "bad.html",
				"content_base64": base64.StdEncoding.EncodeToString([]byte("<h1>nope</h1>")),
			},
		},
	}).AssertOK().AssertJSONPath("result.isError", true)

	docMedia, err := model.Query[models.Media]().WhereEq("kind", "document").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(docMedia.Path, "uploads/documents/") {
		t.Fatalf("expected document path, got %q", docMedia.Path)
	}

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      5,
		"method":  "tools/call",
		"params": map[string]any{
			"name":      "list_media",
			"arguments": map[string]any{"kind": "document", "page": 1, "limit": 10},
		},
	}).AssertOK().AssertJSONPath("result.isError", false).AssertSee(docMedia.Path)

	client.WithToken(token).PostJSON("/api/mcp", map[string]any{
		"jsonrpc": "2.0",
		"id":      6,
		"method":  "tools/call",
		"params": map[string]any{
			"name":      "delete_media",
			"arguments": map[string]any{"id": docMedia.ID},
		},
	}).AssertOK().AssertJSONPath("result.isError", false)

	client.AssertDatabaseMissing("media", db.Values{"id": docMedia.ID})
}
