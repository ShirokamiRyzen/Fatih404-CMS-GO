package searchsuggestions

import (
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

type SuggestionQuery struct {
	Q string `json:"q"`
}

type Suggestion struct {
	ID          int64      `json:"id"`
	Title       string     `json:"title"`
	Slug        string     `json:"slug"`
	Excerpt     *string    `json:"excerpt"`
	CoverImage  *string    `json:"cover_image"`
	Category    *string    `json:"category"`
	Author      *string    `json:"author"`
	ReadingTime int        `json:"reading_time"`
	PublishedAt *time.Time `json:"published_at"`
}

func Index(r *web.Request) *web.Response {
	params, err := r.Query[SuggestionQuery]()
	if err != nil {
		return web.Fail(err)
	}

	q := strings.TrimSpace(params.Q)
	if q == "" {
		return web.JSON(map[string]any{
			"query":   "",
			"total":   0,
			"results": []Suggestion{},
		})
	}

	now := date.Now(r)
	baseQuery := model.Query[models.Post]().
		WhereEq("status", models.StatusPublished).
		WhereNotNull("published_at").
		Where("published_at", "<=", now).
		WhereGroup(func(b *model.Builder[models.Post]) *model.Builder[models.Post] {
			return b.WhereContains("title", q).
				OrWhereLike("excerpt", "%"+q+"%", false).
				OrWhereLike("content", "%"+q+"%", false)
		})

	total, err := baseQuery.Count(r)
	if err != nil {
		return web.Fail(err)
	}

	posts, err := baseQuery.
		With("user", "category").
		Latest("published_at").
		Latest("id").
		Limit(6).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	results := make([]Suggestion, 0, len(posts))
	for _, p := range posts {
		var catName *string
		if p.Category != nil {
			name := p.Category.Name
			catName = &name
		}
		var authorName *string
		if p.User != nil {
			name := p.User.Name
			authorName = &name
		}
		results = append(results, Suggestion{
			ID:          p.ID,
			Title:       p.Title,
			Slug:        p.Slug,
			Excerpt:     p.Excerpt,
			CoverImage:  p.CoverImage,
			Category:    catName,
			Author:      authorName,
			ReadingTime: p.ReadingTime,
			PublishedAt: p.PublishedAt,
		})
	}

	return web.JSON(map[string]any{
		"query":   q,
		"total":   total,
		"results": results,
	})
}
