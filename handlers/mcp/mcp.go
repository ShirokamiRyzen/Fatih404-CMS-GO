package mcp

import (
	"crypto/rand"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"path"
	"path/filepath"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/model"
	"go.laravel.com/pagination"
	"go.laravel.com/storage"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type rpcRequest struct {
	JSONRPC string          `json:"jsonrpc"`
	ID      any             `json:"id"`
	Method  string          `json:"method"`
	Params  json.RawMessage `json:"params"`
}

type rpcError struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
}

type rpcResponse struct {
	JSONRPC string    `json:"jsonrpc"`
	ID      any       `json:"id"`
	Result  any       `json:"result,omitempty"`
	Error   *rpcError `json:"error,omitempty"`
}

func Handle(r *web.Request) *web.Response {
	body, err := io.ReadAll(r.Body)
	if err != nil {
		return rpcErr(nil, -32700, "Failed to read request body")
	}

	var req rpcRequest
	if err := json.Unmarshal(body, &req); err != nil {
		return rpcErr(nil, -32700, "Invalid JSON-RPC payload")
	}

	switch req.Method {
	case "initialize":
		return rpcOK(req.ID, map[string]any{
			"protocolVersion": "2025-03-26",
			"capabilities": map[string]any{
				"tools":     map[string]any{},
				"resources": map[string]any{},
			},
			"serverInfo": map[string]any{
				"name":    "fatih404-cms",
				"version": "1.0.0",
			},
		})
	case "notifications/initialized":
		return web.NoContent()
	case "ping":
		return rpcOK(req.ID, map[string]any{})
	case "tools/list":
		return rpcOK(req.ID, map[string]any{"tools": toolDefinitions()})
	case "tools/call":
		return handleToolCall(r, req)
	case "resources/list":
		return rpcOK(req.ID, map[string]any{"resources": resourceDefinitions()})
	case "resources/read":
		return handleResourceRead(r, req)
	default:
		return rpcErr(req.ID, -32601, fmt.Sprintf("Method not found: %s", req.Method))
	}
}

func handleToolCall(r *web.Request, req rpcRequest) *web.Response {
	var params struct {
		Name      string          `json:"name"`
		Arguments json.RawMessage `json:"arguments"`
	}
	if err := json.Unmarshal(req.Params, &params); err != nil {
		return rpcErr(req.ID, -32602, "Invalid tools/call params")
	}

	user := models.CurrentUser(r)
	var result any
	var toolErr error

	switch params.Name {
	case "list_posts":
		result, toolErr = callListPosts(r, user, params.Arguments)
	case "get_post":
		result, toolErr = callGetPost(r, params.Arguments)
	case "create_post":
		result, toolErr = callCreatePost(r, user, params.Arguments)
	case "update_post":
		result, toolErr = callUpdatePost(r, params.Arguments)
	case "delete_post":
		result, toolErr = callDeletePost(r, params.Arguments)
	case "list_categories":
		result, toolErr = callListCategories(r, params.Arguments)
	case "create_category":
		result, toolErr = callCreateCategory(r, params.Arguments)
	case "list_tags":
		result, toolErr = callListTags(r, params.Arguments)
	case "list_users":
		result, toolErr = callListUsers(r, params.Arguments)
	case "list_comments":
		result, toolErr = callListComments(r, user, params.Arguments)
	case "create_comment":
		result, toolErr = callCreateComment(r, user, params.Arguments)
	case "reply_comment":
		result, toolErr = callReplyComment(r, user, params.Arguments)
	case "update_comment":
		result, toolErr = callUpdateComment(r, user, params.Arguments)
	case "delete_comment":
		result, toolErr = callDeleteComment(r, user, params.Arguments)
	case "upload_media":
		result, toolErr = callUploadMedia(r, user, params.Arguments)
	case "list_media":
		result, toolErr = callListMedia(r, user, params.Arguments)
	case "delete_media":
		result, toolErr = callDeleteMedia(r, user, params.Arguments)
	default:
		return rpcErr(req.ID, -32602, fmt.Sprintf("Unknown tool: %s", params.Name))
	}

	if toolErr != nil {
		return rpcOK(req.ID, map[string]any{
			"isError": true,
			"content": []map[string]any{{"type": "text", "text": toolErr.Error()}},
		})
	}

	encoded, err := json.MarshalIndent(result, "", "  ")
	if err != nil {
		return rpcErr(req.ID, -32603, "Failed to encode tool result")
	}

	return rpcOK(req.ID, map[string]any{
		"isError": false,
		"content": []map[string]any{{"type": "text", "text": string(encoded)}},
	})
}

func mcpPage(page, limit, defaultLimit, maxLimit int) pagination.Page {
	if page < 1 {
		page = 1
	}
	if limit <= 0 || limit > maxLimit {
		limit = defaultLimit
	}
	return pagination.Page{Number: page, Size: limit}
}

func callListPosts(r *web.Request, user *models.User, raw json.RawMessage) (any, error) {
	var args struct {
		Status       string `json:"status"`
		Query        string `json:"q"`
		CategoryID   int64  `json:"category_id"`
		CategorySlug string `json:"category_slug"`
		Page         int    `json:"page"`
		Limit        int    `json:"limit"`
	}
	_ = json.Unmarshal(raw, &args)

	q := model.Query[models.Post]().
		With("user", "category", "tags").
		WithCount("comments").
		Latest("updated_at").
		Latest("id")

	if !user.IsAdmin() {
		q = q.WhereEq("user_id", user.ID)
	}
	if args.Status == string(models.StatusDraft) || args.Status == string(models.StatusPublished) {
		q = q.WhereEq("status", args.Status)
	}
	if term := strings.TrimSpace(args.Query); term != "" {
		q = q.WhereGroup(func(pq *model.Builder[models.Post]) *model.Builder[models.Post] {
			return pq.WhereContains("title", term).OrWhereLike("excerpt", "%"+term+"%", false)
		})
	}
	if args.CategoryID > 0 {
		q = q.WhereEq("category_id", args.CategoryID)
	}
	if slug := strings.TrimSpace(args.CategorySlug); slug != "" {
		q = q.HasWhere("category", func(cq *model.Builder[models.Category]) *model.Builder[models.Category] {
			return cq.WhereEq("slug", slug)
		})
	}

	return q.Paginate(r, mcpPage(args.Page, args.Limit, 20, 50))
}

func callGetPost(r *web.Request, raw json.RawMessage) (any, error) {
	var args struct {
		ID   int64  `json:"id"`
		Slug string `json:"slug"`
	}
	if err := json.Unmarshal(raw, &args); err != nil {
		return nil, err
	}

	q := model.Query[models.Post]().With("user", "category", "tags", "comments")
	var post models.Post
	var err error
	if args.ID > 0 {
		post, err = q.Find(r, args.ID)
	} else if args.Slug != "" {
		post, err = q.WhereEq("slug", args.Slug).First(r)
	} else {
		return nil, fmt.Errorf("provide id or slug")
	}
	if err != nil {
		return nil, err
	}

	if err := auth.Authorize(r, models.UpdatePost(&post)); err != nil {
		return nil, err
	}

	return post, nil
}

func callCreatePost(r *web.Request, user *models.User, raw json.RawMessage) (any, error) {
	var args struct {
		Title           string   `json:"title"`
		Content         string   `json:"content"`
		Excerpt         string   `json:"excerpt"`
		CoverImage      string   `json:"cover_image"`
		MetaTitle       string   `json:"meta_title"`
		MetaDescription string   `json:"meta_description"`
		OGImage         string   `json:"og_image"`
		CategorySlug    string   `json:"category_slug"`
		CategoryID      *int64   `json:"category_id"`
		Tags            []string `json:"tags"`
		Status          string   `json:"status"`
	}
	if err := json.Unmarshal(raw, &args); err != nil {
		return nil, err
	}

	title := strings.TrimSpace(args.Title)
	if title == "" {
		return nil, fmt.Errorf("title is required")
	}
	if strings.TrimSpace(args.Content) == "" {
		return nil, fmt.Errorf("content is required")
	}

	catID := args.CategoryID
	if catID == nil && strings.TrimSpace(args.CategorySlug) != "" {
		cat, err := model.Query[models.Category]().WhereEq("slug", strings.TrimSpace(args.CategorySlug)).First(r)
		if err != nil {
			return nil, fmt.Errorf("category %q not found", args.CategorySlug)
		}
		catID = &cat.ID
	}

	status := models.StatusDraft
	var publishedAt *time.Time
	if args.Status == string(models.StatusPublished) {
		status = models.StatusPublished
		now := date.Now(r)
		publishedAt = &now
	}

	slug, err := actions.UniquePostSlug(r, title, publishedAt, 0)
	if err != nil {
		return nil, err
	}

	var excerpt, cover, metaTitle, metaDesc, ogImg *string
	if s := strings.TrimSpace(args.Excerpt); s != "" {
		excerpt = &s
	}
	if s := strings.TrimSpace(args.CoverImage); s != "" {
		cover = &s
	}
	if s := strings.TrimSpace(args.MetaTitle); s != "" {
		metaTitle = &s
	}
	if s := strings.TrimSpace(args.MetaDescription); s != "" {
		metaDesc = &s
	}
	if s := strings.TrimSpace(args.OGImage); s != "" {
		ogImg = &s
	}

	post := models.Post{
		UserID:          user.ID,
		CategoryID:      catID,
		Title:           title,
		Slug:            slug,
		Excerpt:         excerpt,
		Content:         args.Content,
		CoverImage:      cover,
		MetaTitle:       metaTitle,
		MetaDescription: metaDesc,
		OGImage:         ogImg,
		Status:          status,
		ReadingTime:     actions.EstimateReadingTime(args.Content),
		PublishedAt:     publishedAt,
	}

	if err := model.Create(r, &post); err != nil {
		return nil, err
	}

	if len(args.Tags) > 0 {
		if err := actions.SyncPostTags(r, &post, args.Tags); err != nil {
			return nil, err
		}
	}

	if err := model.Load(r, &post, "user", "category", "tags"); err != nil {
		return nil, err
	}

	return post, nil
}

func callUpdatePost(r *web.Request, raw json.RawMessage) (any, error) {
	var args struct {
		ID              int64    `json:"id"`
		Title           *string  `json:"title"`
		Content         *string  `json:"content"`
		Excerpt         *string  `json:"excerpt"`
		CoverImage      *string  `json:"cover_image"`
		MetaTitle       *string  `json:"meta_title"`
		MetaDescription *string  `json:"meta_description"`
		OGImage         *string  `json:"og_image"`
		CategorySlug    *string  `json:"category_slug"`
		CategoryID      *int64   `json:"category_id"`
		Tags            []string `json:"tags"`
		HasTags         bool     `json:"-"`
		Status          *string  `json:"status"`
	}
	if err := json.Unmarshal(raw, &args); err != nil {
		return nil, err
	}
	if args.ID <= 0 {
		return nil, fmt.Errorf("id is required")
	}

	var rawMap map[string]json.RawMessage
	_ = json.Unmarshal(raw, &rawMap)
	_, args.HasTags = rawMap["tags"]

	post, err := model.Find[models.Post](r, args.ID)
	if err != nil {
		return nil, err
	}

	if err := auth.Authorize(r, models.UpdatePost(&post)); err != nil {
		return nil, err
	}

	if args.Title != nil {
		title := strings.TrimSpace(*args.Title)
		if title != "" && title != post.Title {
			slug, err := actions.UniquePostSlug(r, title, post.PublishedAt, post.ID)
			if err != nil {
				return nil, err
			}
			post.Title = title
			post.Slug = slug
		}
	}
	if args.Content != nil {
		post.Content = *args.Content
		post.ReadingTime = actions.EstimateReadingTime(*args.Content)
	}
	if args.Excerpt != nil {
		s := strings.TrimSpace(*args.Excerpt)
		if s == "" {
			post.Excerpt = nil
		} else {
			post.Excerpt = &s
		}
	}
	if args.CoverImage != nil {
		s := strings.TrimSpace(*args.CoverImage)
		if s == "" {
			post.CoverImage = nil
		} else {
			post.CoverImage = &s
		}
	}
	if args.MetaTitle != nil {
		s := strings.TrimSpace(*args.MetaTitle)
		if s == "" {
			post.MetaTitle = nil
		} else {
			post.MetaTitle = &s
		}
	}
	if args.MetaDescription != nil {
		s := strings.TrimSpace(*args.MetaDescription)
		if s == "" {
			post.MetaDescription = nil
		} else {
			post.MetaDescription = &s
		}
	}
	if args.OGImage != nil {
		s := strings.TrimSpace(*args.OGImage)
		if s == "" {
			post.OGImage = nil
		} else {
			post.OGImage = &s
		}
	}
	if args.CategoryID != nil {
		post.CategoryID = args.CategoryID
	} else if args.CategorySlug != nil && strings.TrimSpace(*args.CategorySlug) != "" {
		cat, err := model.Query[models.Category]().WhereEq("slug", strings.TrimSpace(*args.CategorySlug)).First(r)
		if err != nil {
			return nil, fmt.Errorf("category %q not found", *args.CategorySlug)
		}
		post.CategoryID = &cat.ID
	}
	if args.Status != nil && (*args.Status == string(models.StatusDraft) || *args.Status == string(models.StatusPublished)) {
		post.Status = models.PostStatus(*args.Status)
		if post.Status == models.StatusPublished && post.PublishedAt == nil {
			now := date.Now(r)
			post.PublishedAt = &now
		}
	}

	if err := model.Save(r, &post); err != nil {
		return nil, err
	}

	if args.HasTags {
		if err := actions.SyncPostTags(r, &post, args.Tags); err != nil {
			return nil, err
		}
	}

	if err := model.Load(r, &post, "user", "category", "tags"); err != nil {
		return nil, err
	}

	return post, nil
}

func callDeletePost(r *web.Request, raw json.RawMessage) (any, error) {
	var args struct {
		ID int64 `json:"id"`
	}
	if err := json.Unmarshal(raw, &args); err != nil {
		return nil, err
	}
	if args.ID <= 0 {
		return nil, fmt.Errorf("id is required")
	}

	post, err := model.Find[models.Post](r, args.ID)
	if err != nil {
		return nil, err
	}

	if err := auth.Authorize(r, models.DeletePost(&post)); err != nil {
		return nil, err
	}

	if err := model.Delete(r, &post); err != nil {
		return nil, err
	}

	return map[string]any{"deleted": true, "id": args.ID}, nil
}

func callCreateCategory(r *web.Request, raw json.RawMessage) (any, error) {
	if err := auth.Authorize(r, models.ManageCategories()); err != nil {
		return nil, err
	}

	var args struct {
		Name        string `json:"name"`
		Description string `json:"description"`
	}
	if err := json.Unmarshal(raw, &args); err != nil {
		return nil, err
	}

	name := strings.TrimSpace(args.Name)
	if name == "" {
		return nil, fmt.Errorf("name is required")
	}

	slug := actions.Slugify(name)
	var desc *string
	if s := strings.TrimSpace(args.Description); s != "" {
		desc = &s
	}

	cat := models.Category{Name: name, Slug: slug, Description: desc}
	if err := model.Create(r, &cat); err != nil {
		return nil, err
	}

	return cat, nil
}

func callListCategories(r *web.Request, raw json.RawMessage) (any, error) {
	var args struct {
		Query string `json:"q"`
		Page  int    `json:"page"`
		Limit int    `json:"limit"`
	}
	_ = json.Unmarshal(raw, &args)

	q := model.Query[models.Category]().OrderBy("name").WithCount("posts")
	if term := strings.TrimSpace(args.Query); term != "" {
		q = q.WhereGroup(func(cq *model.Builder[models.Category]) *model.Builder[models.Category] {
			return cq.WhereContains("name", term).OrWhereLike("slug", "%"+term+"%", false)
		})
	}

	return q.Paginate(r, mcpPage(args.Page, args.Limit, 25, 100))
}

func callListTags(r *web.Request, raw json.RawMessage) (any, error) {
	var args struct {
		Query string `json:"q"`
		Page  int    `json:"page"`
		Limit int    `json:"limit"`
	}
	_ = json.Unmarshal(raw, &args)

	q := model.Query[models.Tag]().OrderBy("name").WithCount("posts")
	if term := strings.TrimSpace(args.Query); term != "" {
		q = q.WhereGroup(func(tq *model.Builder[models.Tag]) *model.Builder[models.Tag] {
			return tq.WhereContains("name", term).OrWhereLike("slug", "%"+term+"%", false)
		})
	}

	return q.Paginate(r, mcpPage(args.Page, args.Limit, 25, 100))
}

func callListUsers(r *web.Request, raw json.RawMessage) (any, error) {
	if err := auth.Authorize(r, models.ManageUsers()); err != nil {
		return nil, err
	}

	var args struct {
		Query string `json:"q"`
		Role  string `json:"role"`
		Page  int    `json:"page"`
		Limit int    `json:"limit"`
	}
	_ = json.Unmarshal(raw, &args)

	q := model.Query[models.User]().
		WithCount("posts").
		OrderBy("role").
		OrderBy("name")

	if term := strings.TrimSpace(args.Query); term != "" {
		q = q.WhereGroup(func(uq *model.Builder[models.User]) *model.Builder[models.User] {
			return uq.WhereContains("name", term).
				OrWhereLike("username", "%"+term+"%", false).
				OrWhereLike("email", "%"+term+"%", false)
		})
	}
	if args.Role == string(models.RoleAdmin) || args.Role == string(models.RoleWriter) {
		q = q.WhereEq("role", args.Role)
	}

	return q.Paginate(r, mcpPage(args.Page, args.Limit, 20, 50))
}

func callListComments(r *web.Request, user *models.User, raw json.RawMessage) (any, error) {
	var args struct {
		PostID int64  `json:"post_id"`
		Query  string `json:"q"`
		Type   string `json:"type"`
		Page   int    `json:"page"`
		Limit  int    `json:"limit"`
	}
	_ = json.Unmarshal(raw, &args)

	q := model.Query[models.Comment]().
		With("post", "user").
		Latest("created_at").
		Latest("id")

	if args.PostID > 0 {
		q = q.WhereEq("post_id", args.PostID)
	}
	if term := strings.TrimSpace(args.Query); term != "" {
		q = q.WhereGroup(func(cq *model.Builder[models.Comment]) *model.Builder[models.Comment] {
			return cq.WhereContains("body", term).OrWhereLike("author_name", "%"+term+"%", false)
		})
	}
	switch args.Type {
	case "root":
		q = q.WhereNull("parent_id")
	case "reply":
		q = q.WhereNotNull("parent_id")
	}
	if !user.IsAdmin() {
		q = q.HasWhere("post", func(pq *model.Builder[models.Post]) *model.Builder[models.Post] {
			return pq.WhereEq("user_id", user.ID)
		})
	}

	return q.Paginate(r, mcpPage(args.Page, args.Limit, 25, 50))
}

func callCreateComment(r *web.Request, user *models.User, raw json.RawMessage) (any, error) {
	var args struct {
		PostID   int64  `json:"post_id"`
		ParentID *int64 `json:"parent_id"`
		Body     string `json:"body"`
	}
	if err := json.Unmarshal(raw, &args); err != nil {
		return nil, err
	}
	if args.PostID <= 0 {
		return nil, fmt.Errorf("post_id is required")
	}
	body := strings.TrimSpace(args.Body)
	if body == "" {
		return nil, fmt.Errorf("body is required")
	}

	post, err := model.Query[models.Post]().Find(r, args.PostID)
	if err != nil {
		return nil, err
	}
	if post.Status != models.StatusPublished && !user.IsAdmin() && post.UserID != user.ID {
		return nil, fmt.Errorf("post not accessible")
	}

	var parentID *int64
	if args.ParentID != nil && *args.ParentID > 0 {
		parent, err := model.Query[models.Comment]().
			WhereEq("id", *args.ParentID).
			WhereEq("post_id", post.ID).
			First(r)
		if err != nil {
			return nil, fmt.Errorf("parent comment not found on this post")
		}
		parentID = &parent.ID
	}

	authorName := strings.TrimSpace(user.Name)
	if authorName == "" {
		authorName = user.Username
	}
	uid := user.ID
	comment := models.Comment{
		PostID:     post.ID,
		ParentID:   parentID,
		UserID:     &uid,
		AuthorName: authorName,
		Body:       body,
	}
	if err := model.Create(r, &comment); err != nil {
		return nil, err
	}
	_ = model.Load(r, &comment, "user", "post")
	return &comment, nil
}

func callReplyComment(r *web.Request, user *models.User, raw json.RawMessage) (any, error) {
	var args struct {
		CommentID int64  `json:"comment_id"`
		Body      string `json:"body"`
	}
	if err := json.Unmarshal(raw, &args); err != nil {
		return nil, err
	}
	if args.CommentID <= 0 {
		return nil, fmt.Errorf("comment_id is required")
	}
	body := strings.TrimSpace(args.Body)
	if body == "" {
		return nil, fmt.Errorf("body is required")
	}

	parent, err := model.Query[models.Comment]().With("post").Find(r, args.CommentID)
	if err != nil {
		return nil, err
	}
	if parent.Post == nil || (parent.Post.Status != models.StatusPublished && !user.IsAdmin() && parent.Post.UserID != user.ID) {
		return nil, fmt.Errorf("post not accessible")
	}

	authorName := strings.TrimSpace(user.Name)
	if authorName == "" {
		authorName = user.Username
	}
	uid := user.ID
	reply := models.Comment{
		PostID:     parent.PostID,
		ParentID:   &parent.ID,
		UserID:     &uid,
		AuthorName: authorName,
		Body:       body,
	}
	if err := model.Create(r, &reply); err != nil {
		return nil, err
	}
	_ = model.Load(r, &reply, "user", "post")
	return &reply, nil
}

func callUpdateComment(r *web.Request, _ *models.User, raw json.RawMessage) (any, error) {
	var args struct {
		ID   int64  `json:"id"`
		Body string `json:"body"`
	}
	if err := json.Unmarshal(raw, &args); err != nil {
		return nil, err
	}
	if args.ID <= 0 {
		return nil, fmt.Errorf("id is required")
	}
	body := strings.TrimSpace(args.Body)
	if body == "" {
		return nil, fmt.Errorf("body is required")
	}

	comment, err := model.Query[models.Comment]().Find(r, args.ID)
	if err != nil {
		return nil, err
	}
	if err := auth.Authorize(r, models.UpdateComment(&comment)); err != nil {
		return nil, err
	}

	comment.Body = body
	if err := model.Save(r, &comment); err != nil {
		return nil, err
	}
	_ = model.Load(r, &comment, "user", "post")
	return &comment, nil
}

func callDeleteComment(r *web.Request, _ *models.User, raw json.RawMessage) (any, error) {
	var args struct {
		ID int64 `json:"id"`
	}
	if err := json.Unmarshal(raw, &args); err != nil {
		return nil, err
	}
	if args.ID <= 0 {
		return nil, fmt.Errorf("id is required")
	}

	comment, err := model.Query[models.Comment]().With("post").Find(r, args.ID)
	if err != nil {
		return nil, err
	}
	if err := auth.Authorize(r, models.DeleteComment(&comment, comment.Post)); err != nil {
		return nil, err
	}
	if err := model.Delete(r, &comment); err != nil {
		return nil, err
	}

	return map[string]any{"deleted": true, "id": comment.ID}, nil
}

const maxMCPMediaBytes = 50 << 20 // 50 MB

func classifyMediaExt(ext string) (kind string, dir string, ok bool) {
	switch strings.ToLower(ext) {
	case ".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif":
		return "image", "uploads/images", true
	case ".mp4", ".webm", ".ogg", ".mov":
		return "video", "uploads/videos", true
	case ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".md", ".csv", ".json", ".zip", ".tar", ".gz":
		return "document", "uploads/documents", true
	default:
		return "", "", false
	}
}

func detectMediaMime(ext string, data []byte) string {
	switch strings.ToLower(ext) {
	case ".md":
		return "text/markdown; charset=utf-8"
	case ".csv":
		return "text/csv; charset=utf-8"
	case ".json":
		return "application/json"
	case ".pdf":
		return "application/pdf"
	case ".webp":
		return "image/webp"
	case ".avif":
		return "image/avif"
	case ".mp4":
		return "video/mp4"
	case ".webm":
		return "video/webm"
	}
	return http.DetectContentType(data)
}

func decodeBase64Payload(raw string) ([]byte, error) {
	trimmed := strings.TrimSpace(raw)
	if idx := strings.Index(trimmed, ";base64,"); idx != -1 && strings.HasPrefix(trimmed, "data:") {
		trimmed = trimmed[idx+len(";base64,"):]
	}
	if decoded, err := base64.StdEncoding.DecodeString(trimmed); err == nil {
		return decoded, nil
	}
	return base64.RawStdEncoding.DecodeString(trimmed)
}

func callUploadMedia(r *web.Request, user *models.User, raw json.RawMessage) (any, error) {
	var args struct {
		Filename      string `json:"filename"`
		ContentBase64 string `json:"content_base64"`
		SourceURL     string `json:"source_url"`
		MimeType      string `json:"mime_type"`
	}
	if err := json.Unmarshal(raw, &args); err != nil {
		return nil, err
	}

	filename := strings.TrimSpace(filepath.Base(args.Filename))
	sourceURL := strings.TrimSpace(args.SourceURL)
	if (filename == "" || filename == ".") && sourceURL != "" {
		if parsed, err := url.Parse(sourceURL); err == nil {
			filename = strings.TrimSpace(path.Base(parsed.Path))
		}
	}
	if filename == "" || filename == "." || filename == "/" {
		return nil, fmt.Errorf("filename is required")
	}

	ext := strings.ToLower(filepath.Ext(filename))
	kind, dir, ok := classifyMediaExt(ext)
	if !ok {
		return nil, fmt.Errorf("unsupported file extension %q (allowed: images/GIFs, videos, and documents like pdf/docx/xlsx/pptx/txt/md/csv/json/zip)", ext)
	}

	var data []byte
	if strings.TrimSpace(args.ContentBase64) != "" {
		decoded, err := decodeBase64Payload(args.ContentBase64)
		if err != nil {
			return nil, fmt.Errorf("invalid base64 content: %w", err)
		}
		data = decoded
	} else if sourceURL != "" {
		parsed, err := url.Parse(sourceURL)
		if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") {
			return nil, fmt.Errorf("source_url must be a valid http or https URL")
		}
		client := &http.Client{Timeout: 20 * time.Second}
		resp, err := client.Get(sourceURL)
		if err != nil {
			return nil, fmt.Errorf("failed to fetch source_url: %w", err)
		}
		defer resp.Body.Close()
		if resp.StatusCode < 200 || resp.StatusCode >= 300 {
			return nil, fmt.Errorf("source_url returned HTTP %d", resp.StatusCode)
		}
		bodyBytes, err := io.ReadAll(io.LimitReader(resp.Body, maxMCPMediaBytes+1))
		if err != nil {
			return nil, fmt.Errorf("failed to read source_url response: %w", err)
		}
		data = bodyBytes
	} else {
		return nil, fmt.Errorf("provide content_base64 or source_url")
	}

	if len(data) == 0 {
		return nil, fmt.Errorf("uploaded file is empty")
	}
	if len(data) > maxMCPMediaBytes {
		return nil, fmt.Errorf("file exceeds maximum size of 50 MB")
	}

	randBytes := make([]byte, 8)
	if _, err := rand.Read(randBytes); err != nil {
		return nil, err
	}
	baseName := strings.TrimSuffix(filename, filepath.Ext(filename))
	safeBase := actions.Slugify(baseName)
	if safeBase == "" {
		safeBase = "file"
	}
	storedPath := path.Join(dir, hex.EncodeToString(randBytes)+"_"+safeBase+ext)

	disk := storage.Use("public")
	if err := disk.Put(r, storedPath, data); err != nil {
		return nil, err
	}

	fileURL, err := disk.URL(r, storedPath)
	if err != nil {
		fileURL = "/storage/" + storedPath
	}

	mimeType := strings.TrimSpace(args.MimeType)
	if mimeType == "" {
		mimeType = detectMediaMime(ext, data)
	}

	record := models.Media{
		UserID:   user.ID,
		Disk:     "public",
		Path:     storedPath,
		URL:      fileURL,
		MimeType: mimeType,
		Kind:     kind,
		Size:     int64(len(data)),
	}
	if err := model.Create(r, &record); err != nil {
		return nil, err
	}

	return &record, nil
}

func callListMedia(r *web.Request, user *models.User, raw json.RawMessage) (any, error) {
	var args struct {
		Kind  string `json:"kind"`
		Query string `json:"q"`
		Page  int    `json:"page"`
		Limit int    `json:"limit"`
	}
	_ = json.Unmarshal(raw, &args)

	q := model.Query[models.Media]().Latest("created_at").Latest("id")
	if !user.IsAdmin() {
		q = q.WhereEq("user_id", user.ID)
	}
	if args.Kind == "image" || args.Kind == "video" || args.Kind == "document" {
		q = q.WhereEq("kind", args.Kind)
	}
	if term := strings.TrimSpace(args.Query); term != "" {
		q = q.WhereGroup(func(mq *model.Builder[models.Media]) *model.Builder[models.Media] {
			return mq.WhereContains("path", term).OrWhereLike("url", "%"+term+"%", false)
		})
	}

	return q.Paginate(r, mcpPage(args.Page, args.Limit, 20, 50))
}

func callDeleteMedia(r *web.Request, user *models.User, raw json.RawMessage) (any, error) {
	var args struct {
		ID int64 `json:"id"`
	}
	if err := json.Unmarshal(raw, &args); err != nil {
		return nil, err
	}
	if args.ID <= 0 {
		return nil, fmt.Errorf("id is required")
	}

	media, err := model.Query[models.Media]().Find(r, args.ID)
	if err != nil {
		return nil, err
	}
	if !user.IsAdmin() && media.UserID != user.ID {
		return nil, fmt.Errorf("forbidden: you do not own this media file")
	}

	diskName := media.Disk
	if diskName == "" {
		diskName = "public"
	}
	_ = storage.Use(diskName).Delete(r, media.Path)

	if err := model.Delete(r, &media); err != nil {
		return nil, err
	}

	return map[string]any{"deleted": true, "id": media.ID}, nil
}

func handleResourceRead(r *web.Request, req rpcRequest) *web.Response {
	var params struct {
		URI string `json:"uri"`
	}
	if err := json.Unmarshal(req.Params, &params); err != nil {
		return rpcErr(req.ID, -32602, "Invalid resources/read params")
	}

	var data any
	var err error
	switch params.URI {
	case "blog://posts":
		data, err = callListPosts(r, models.CurrentUser(r), nil)
	case "blog://categories":
		data, err = model.Query[models.Category]().OrderBy("name").Get(r)
	case "blog://tags":
		data, err = model.Query[models.Tag]().OrderBy("name").Get(r)
	default:
		return rpcErr(req.ID, -32602, fmt.Sprintf("Unknown resource URI: %s", params.URI))
	}
	if err != nil {
		return rpcErr(req.ID, -32603, err.Error())
	}

	encoded, _ := json.MarshalIndent(data, "", "  ")
	return rpcOK(req.ID, map[string]any{
		"contents": []map[string]any{
			{"uri": params.URI, "mimeType": "application/json", "text": string(encoded)},
		},
	})
}

func toolDefinitions() []map[string]any {
	return []map[string]any{
		{
			"name":        "list_posts",
			"description": "List paginated blog posts accessible to the authenticated user (Admin sees all, Writer sees own) with optional search, status, and category filters.",
			"inputSchema": map[string]any{
				"type": "object",
				"properties": map[string]any{
					"status":        map[string]any{"type": "string", "enum": []string{"draft", "published"}},
					"q":             map[string]any{"type": "string", "description": "Search title or excerpt"},
					"category_id":   map[string]any{"type": "integer", "description": "Filter by category ID"},
					"category_slug": map[string]any{"type": "string", "description": "Filter by category slug"},
					"page":          map[string]any{"type": "integer", "default": 1},
					"limit":         map[string]any{"type": "integer", "default": 20},
				},
			},
		},
		{
			"name":        "get_post",
			"description": "Get a single blog post by id or slug.",
			"inputSchema": map[string]any{
				"type": "object",
				"properties": map[string]any{
					"id":   map[string]any{"type": "integer"},
					"slug": map[string]any{"type": "string"},
				},
			},
		},
		{
			"name":        "create_post",
			"description": "Create a new blog post with rich HTML content (supports .grid-2, .grid-3, .callout, .callout-tip, .callout-warn, <figure>/<figcaption>, <table>, <details>/<summary>, <video>, <iframe>) and LaTeX math (<span data-type=\"inline-math\" data-latex=\"...\"></span>, <div data-type=\"block-math\" data-latex=\"...\"></div>, or $...$ / $$...$$ / \\(...\\) / \\[...\\]), optional category, hashtags/topics, SEO metadata, and draft/published status.",
			"inputSchema": map[string]any{
				"type":     "object",
				"required": []string{"title", "content"},
				"properties": map[string]any{
					"title":            map[string]any{"type": "string"},
					"content":          map[string]any{"type": "string", "description": "Rich HTML content (supports layout classes .grid-2, .grid-3, .callout, <figure>, <table>, <details>, and LaTeX math via data-latex or $...$ / $$...$$ delimiters)"},
					"excerpt":          map[string]any{"type": "string"},
					"cover_image":      map[string]any{"type": "string"},
					"meta_title":       map[string]any{"type": "string", "description": "Optional SEO title override (max 160 chars)"},
					"meta_description": map[string]any{"type": "string", "description": "Optional SEO/OpenGraph description (max 320 chars)"},
					"og_image":         map[string]any{"type": "string", "description": "Optional OpenGraph share image URL"},
					"category_slug":    map[string]any{"type": "string"},
					"category_id":      map[string]any{"type": "integer"},
					"tags":             map[string]any{"type": "array", "items": map[string]any{"type": "string"}},
					"status":           map[string]any{"type": "string", "enum": []string{"draft", "published"}, "default": "draft"},
				},
			},
		},
		{
			"name":        "update_post",
			"description": "Update an existing blog post by id (including rich HTML content, LaTeX math, and SEO metadata).",
			"inputSchema": map[string]any{
				"type":     "object",
				"required": []string{"id"},
				"properties": map[string]any{
					"id":               map[string]any{"type": "integer"},
					"title":            map[string]any{"type": "string"},
					"content":          map[string]any{"type": "string", "description": "Rich HTML content (supports LaTeX math via data-latex or $...$ / $$...$$ delimiters)"},
					"excerpt":          map[string]any{"type": "string"},
					"cover_image":      map[string]any{"type": "string"},
					"meta_title":       map[string]any{"type": "string"},
					"meta_description": map[string]any{"type": "string"},
					"og_image":         map[string]any{"type": "string"},
					"category_slug":    map[string]any{"type": "string"},
					"category_id":      map[string]any{"type": "integer"},
					"tags":             map[string]any{"type": "array", "items": map[string]any{"type": "string"}},
					"status":           map[string]any{"type": "string", "enum": []string{"draft", "published"}},
				},
			},
		},
		{
			"name":        "delete_post",
			"description": "Delete a blog post by id.",
			"inputSchema": map[string]any{
				"type":     "object",
				"required": []string{"id"},
				"properties": map[string]any{
					"id": map[string]any{"type": "integer"},
				},
			},
		},
		{
			"name":        "list_categories",
			"description": "List paginated blog categories with post counts and optional search.",
			"inputSchema": map[string]any{
				"type": "object",
				"properties": map[string]any{
					"q":     map[string]any{"type": "string", "description": "Search category name or slug"},
					"page":  map[string]any{"type": "integer", "default": 1},
					"limit": map[string]any{"type": "integer", "default": 25},
				},
			},
		},
		{
			"name":        "create_category",
			"description": "Create a new category (Admin only).",
			"inputSchema": map[string]any{
				"type":     "object",
				"required": []string{"name"},
				"properties": map[string]any{
					"name":        map[string]any{"type": "string"},
					"description": map[string]any{"type": "string"},
				},
			},
		},
		{
			"name":        "list_tags",
			"description": "List paginated topic hashtags with post counts and optional search.",
			"inputSchema": map[string]any{
				"type": "object",
				"properties": map[string]any{
					"q":     map[string]any{"type": "string", "description": "Search topic name or slug"},
					"page":  map[string]any{"type": "integer", "default": 1},
					"limit": map[string]any{"type": "integer", "default": 25},
				},
			},
		},
		{
			"name":        "list_users",
			"description": "List paginated registered accounts with post counts and optional search/role filters (Admin only).",
			"inputSchema": map[string]any{
				"type": "object",
				"properties": map[string]any{
					"q":     map[string]any{"type": "string", "description": "Search name, username, or email"},
					"role":  map[string]any{"type": "string", "enum": []string{"admin", "writer"}},
					"page":  map[string]any{"type": "integer", "default": 1},
					"limit": map[string]any{"type": "integer", "default": 20},
				},
			},
		},
		{
			"name":        "list_comments",
			"description": "List paginated comments on accessible posts with optional search, type (root/reply), and post_id filters.",
			"inputSchema": map[string]any{
				"type": "object",
				"properties": map[string]any{
					"post_id": map[string]any{"type": "integer"},
					"q":       map[string]any{"type": "string", "description": "Search comment body or author name"},
					"type":    map[string]any{"type": "string", "enum": []string{"root", "reply"}},
					"page":    map[string]any{"type": "integer", "default": 1},
					"limit":   map[string]any{"type": "integer", "default": 25},
				},
			},
		},
		{
			"name":        "create_comment",
			"description": "Create a comment (or reply when parent_id is provided) on an accessible post as the authenticated user.",
			"inputSchema": map[string]any{
				"type":     "object",
				"required": []string{"post_id", "body"},
				"properties": map[string]any{
					"post_id":   map[string]any{"type": "integer"},
					"parent_id": map[string]any{"type": "integer", "description": "Optional parent comment ID to reply to"},
					"body":      map[string]any{"type": "string"},
				},
			},
		},
		{
			"name":        "reply_comment",
			"description": "Reply to an existing comment as the authenticated user.",
			"inputSchema": map[string]any{
				"type":     "object",
				"required": []string{"comment_id", "body"},
				"properties": map[string]any{
					"comment_id": map[string]any{"type": "integer"},
					"body":       map[string]any{"type": "string"},
				},
			},
		},
		{
			"name":        "update_comment",
			"description": "Update an existing comment body (author or admin).",
			"inputSchema": map[string]any{
				"type":     "object",
				"required": []string{"id", "body"},
				"properties": map[string]any{
					"id":   map[string]any{"type": "integer"},
					"body": map[string]any{"type": "string"},
				},
			},
		},
		{
			"name":        "delete_comment",
			"description": "Delete a comment by ID (comment author, post author, or admin).",
			"inputSchema": map[string]any{
				"type":     "object",
				"required": []string{"id"},
				"properties": map[string]any{
					"id": map[string]any{"type": "integer"},
				},
			},
		},
		{
			"name":        "upload_media",
			"description": "Upload an image/GIF (.jpg, .jpeg, .png, .gif, .webp, .avif), video (.mp4, .webm, .ogg, .mov), or document (.pdf, .doc, .docx, .xls, .xlsx, .ppt, .pptx, .txt, .md, .csv, .json, .zip, .tar, .gz) up to 50 MB via base64 or remote URL, returning the stored URL for use in cover_image, og_image, or article content.",
			"inputSchema": map[string]any{
				"type": "object",
				"properties": map[string]any{
					"filename":       map[string]any{"type": "string", "description": "File name with extension (e.g. diagram.png, demo.mp4, report.pdf)"},
					"content_base64": map[string]any{"type": "string", "description": "Base64-encoded file bytes (or data URI)"},
					"source_url":     map[string]any{"type": "string", "description": "Optional remote http/https URL to fetch and store instead of content_base64"},
					"mime_type":      map[string]any{"type": "string", "description": "Optional MIME type override"},
				},
			},
		},
		{
			"name":        "list_media",
			"description": "List paginated uploaded media files (Admin sees all, Writer sees own) with optional kind and search filters.",
			"inputSchema": map[string]any{
				"type": "object",
				"properties": map[string]any{
					"kind":  map[string]any{"type": "string", "enum": []string{"image", "video", "document"}},
					"q":     map[string]any{"type": "string", "description": "Search path or URL"},
					"page":  map[string]any{"type": "integer", "default": 1},
					"limit": map[string]any{"type": "integer", "default": 20},
				},
			},
		},
		{
			"name":        "delete_media",
			"description": "Delete an uploaded media file by ID (owner or admin).",
			"inputSchema": map[string]any{
				"type":     "object",
				"required": []string{"id"},
				"properties": map[string]any{
					"id": map[string]any{"type": "integer"},
				},
			},
		},
	}
}

func resourceDefinitions() []map[string]any {
	return []map[string]any{
		{"uri": "blog://posts", "name": "Blog Posts", "mimeType": "application/json"},
		{"uri": "blog://categories", "name": "Categories", "mimeType": "application/json"},
		{"uri": "blog://tags", "name": "Topics & Hashtags", "mimeType": "application/json"},
	}
}

func rpcOK(id any, result any) *web.Response {
	return web.JSON(rpcResponse{
		JSONRPC: "2.0",
		ID:      id,
		Result:  result,
	})
}

func rpcErr(id any, code int, message string) *web.Response {
	return web.JSON(rpcResponse{
		JSONRPC: "2.0",
		ID:      id,
		Error:   &rpcError{Code: code, Message: message},
	})
}
