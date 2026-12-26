package media

import (
	"path/filepath"
	"strings"

	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type UploadMedia struct {
	File *web.Upload `json:"file"`
}

func (f *UploadMedia) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.File,
			rule.Required,
			rule.Mimes("jpg", "jpeg", "png", "gif", "webp", "avif", "mp4", "webm", "ogg", "mov", "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "md", "csv", "json", "zip"),
			rule.Max(51200),
		),
	)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[UploadMedia]()
	if err != nil {
		return web.Fail(err)
	}

	kind := "document"
	dir := "uploads/documents"
	mime := strings.ToLower(form.File.ContentType())
	ext := strings.ToLower(filepath.Ext(form.File.Name))
	if strings.HasPrefix(mime, "video/") || ext == ".mp4" || ext == ".webm" || ext == ".ogg" || ext == ".mov" {
		kind = "video"
		dir = "uploads/videos"
	} else if strings.HasPrefix(mime, "image/") || ext == ".jpg" || ext == ".jpeg" || ext == ".png" || ext == ".gif" || ext == ".webp" || ext == ".avif" {
		kind = "image"
		dir = "uploads/images"
	}

	disk := storage.Use("public")
	storedPath, err := form.File.Store(r, disk, dir)
	if err != nil {
		return web.Fail(err)
	}

	fileURL, err := disk.URL(r, storedPath)
	if err != nil {
		fileURL = "/storage/" + storedPath
	}

	record := models.Media{
		UserID:   models.CurrentUser(r).ID,
		Disk:     "public",
		Path:     storedPath,
		URL:      fileURL,
		MimeType: form.File.ContentType(),
		Kind:     kind,
		Size:     form.File.Size,
	}

	if err := model.Create(r, &record); err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{
		"id":        record.ID,
		"url":       record.URL,
		"kind":      record.Kind,
		"mime_type": record.MimeType,
	})
}
