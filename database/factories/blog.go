package factories

import (
	"fmt"
	"time"

	"go.laravel.com/factory"

	"app/actions"
	"app/models"
)

var Category = factory.New(func(fake *factory.Faker) models.Category {
	name := fmt.Sprintf("%s %d", fake.Word(), fake.Unique().Number(1, 9999))
	return models.Category{
		Name: name,
		Slug: actions.Slugify(name),
	}
})

var Tag = factory.New(func(fake *factory.Faker) models.Tag {
	name := fmt.Sprintf("%s%d", fake.Word(), fake.Unique().Number(1, 9999))
	return models.Tag{
		Name: name,
		Slug: actions.Slugify(name),
	}
})

var Post = factory.New(func(fake *factory.Faker) models.Post {
	title := fmt.Sprintf("%s %d", fake.Sentence(), fake.Unique().Number(1, 99999))
	excerpt := fake.Sentence()
	now := time.Now().UTC()

	return models.Post{
		Title:       title,
		Slug:        actions.Slugify(title),
		Excerpt:     &excerpt,
		Content:     "<p>" + fake.Paragraph() + "</p>",
		Status:      models.StatusPublished,
		PublishedAt: &now,
	}
})

func Draft(_ *factory.Faker, post *models.Post) {
	post.Status = models.StatusDraft
	post.PublishedAt = nil
}

var Comment = factory.New(func(fake *factory.Faker) models.Comment {
	return models.Comment{
		AuthorName: fake.Name(),
		Body:       fake.Sentence(),
		LinkColor:  "#2563eb",
	}
})
