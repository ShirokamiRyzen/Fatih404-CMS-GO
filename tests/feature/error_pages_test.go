package feature_test

import (
	"testing"

	"go.laravel.com/laraveltest"

	"app/tests"
)

func TestErrorPageForMissingStorageAssetUsesCustomViewAndIcon(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("public"))

	client.Get("/storage/uploads/does-not-exist.png").
		AssertNotFound().
		AssertSee("HTTP 404").
		AssertSee("/app-icon.png").
		AssertSee("Back to Articles")
}
