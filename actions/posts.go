package actions

import (
	"context"
	"fmt"
	"regexp"
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/model"

	"app/models"
)

var (
	nonAlnumRegex = regexp.MustCompile(`[^a-z0-9]+`)
	htmlTagRegex  = regexp.MustCompile(`<[^>]*>`)
)

// Slugify converts arbitrary text into a clean lowercase URL slug.
func Slugify(input string) string {
	s := strings.ToLower(strings.TrimSpace(input))
	s = strings.TrimPrefix(s, "#")
	s = nonAlnumRegex.ReplaceAllString(s, "-")
	s = strings.Trim(s, "-")
	if s == "" {
		return "item"
	}

	return s
}

// EstimateReadingTime strips HTML tags and returns estimated reading minutes (at 200 WPM, minimum 1).
func EstimateReadingTime(htmlContent string) int {
	plain := htmlTagRegex.ReplaceAllString(htmlContent, " ")
	words := len(strings.Fields(plain))
	if words <= 0 {
		return 1
	}

	minutes := (words + 199) / 200
	if minutes < 1 {
		return 1
	}

	return minutes
}

// UniquePostSlug generates a unique slug including day, month, and year (DD-MM-YYYY).
func UniquePostSlug(ctx context.Context, title string, refTime *time.Time, ignoreID int64) (string, error) {
	t := date.Now(ctx)
	if refTime != nil && !refTime.IsZero() {
		t = *refTime
	}

	base := fmt.Sprintf("%s-%02d-%02d-%d", Slugify(title), t.Day(), int(t.Month()), t.Year())
	candidate := base

	for suffix := 2; ; suffix++ {
		q := model.Query[models.Post]().WhereEq("slug", candidate)
		if ignoreID > 0 {
			q = q.Where("id", "!=", ignoreID)
		}

		exists, err := q.Exists(ctx)
		if err != nil {
			return "", fmt.Errorf("checking post slug: %w", err)
		}
		if !exists {
			return candidate, nil
		}

		candidate = fmt.Sprintf("%s-%d", base, suffix)
	}
}

// SyncPostTags normalizes hashtag/topic names, ensures Tag rows exist, and syncs them to the post.
func SyncPostTags(ctx context.Context, post *models.Post, rawTags []string) error {
	seen := make(map[string]struct{})
	tagIDs := make([]int64, 0, len(rawTags))

	for _, raw := range rawTags {
		name := strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(raw), "#"))
		if name == "" {
			continue
		}

		slug := Slugify(name)
		if _, dup := seen[slug]; dup {
			continue
		}
		seen[slug] = struct{}{}

		tag, err := model.Query[models.Tag]().WhereEq("slug", slug).First(ctx)
		if err != nil {
			tag = models.Tag{Name: name, Slug: slug}
			if createErr := model.Create(ctx, &tag); createErr != nil {
				// Retry lookup in case of concurrent insert.
				tag, err = model.Query[models.Tag]().WhereEq("slug", slug).First(ctx)
				if err != nil {
					return fmt.Errorf("creating tag %q: %w", name, createErr)
				}
			}
		}

		tagIDs = append(tagIDs, tag.ID)
	}

	if _, err := model.Sync(ctx, post, "tags", tagIDs); err != nil {
		return fmt.Errorf("syncing post tags: %w", err)
	}

	return nil
}
