package seo

import (
	"bytes"
	"image"
	"image/color"
	"image/draw"
	_ "image/gif"
	"image/jpeg"
	_ "image/png"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"go.laravel.com/config"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"

	"app/models"
)

const (
	ogWidth    = 1200
	ogHeight   = 630
	maxOGBytes = 250 * 1024
)

var firstHTMLImgRegex = regexp.MustCompile(`(?i)<img[^>]+src=["']([^"']+)["']`)

func OGImage(r *web.Request) *web.Response {
	slug := r.PathValue("slug")
	post, err := model.Query[models.Post]().
		WhereEq("slug", slug).
		WhereEq("status", models.StatusPublished).
		First(r)
	if err != nil {
		return web.Abort(http.StatusNotFound)
	}

	source := resolvePostImageSource(&post)
	raw := loadImageBytes(r, source)

	var img image.Image
	if len(raw) > 0 {
		decoded, _, err := image.Decode(bytes.NewReader(raw))
		if err == nil {
			img = decoded
		}
	}

	if img == nil {
		if fallback, err := os.ReadFile(filepath.Join("public", "og-default.png")); err == nil {
			if decoded, _, err := image.Decode(bytes.NewReader(fallback)); err == nil {
				img = decoded
			}
		}
	}

	if img == nil {
		return web.Abort(http.StatusNotFound)
	}

	encoded, err := renderOGJPEG(img)
	if err != nil {
		return web.Fail(err)
	}

	return web.Text(string(encoded)).
		WithHeader("Content-Type", "image/jpeg").
		WithHeader("Cache-Control", "public, max-age=86400")
}

func resolvePostImageSource(post *models.Post) string {
	if post.OGImage != nil && strings.TrimSpace(*post.OGImage) != "" {
		return strings.TrimSpace(*post.OGImage)
	}
	if post.CoverImage != nil && strings.TrimSpace(*post.CoverImage) != "" {
		return strings.TrimSpace(*post.CoverImage)
	}
	if match := firstHTMLImgRegex.FindStringSubmatch(post.Content); len(match) > 1 && strings.TrimSpace(match[1]) != "" {
		return strings.TrimSpace(match[1])
	}
	return "/og-default.png"
}

func loadImageBytes(r *web.Request, source string) []byte {
	cfg := config.From(r)
	mount := "/storage"
	if diskCfg, ok := cfg.Filesystems.Disks["public"].(config.LocalDisk); ok && strings.TrimSpace(diskCfg.Mount) != "" {
		mount = "/" + strings.Trim(diskCfg.Mount, "/")
	}

	path := source
	isRemote := strings.HasPrefix(source, "http://") || strings.HasPrefix(source, "https://")
	if isRemote {
		parsedSource, err := url.Parse(source)
		parsedApp, appErr := url.Parse(cfg.App.URL)
		if err == nil && appErr == nil && strings.EqualFold(parsedSource.Host, parsedApp.Host) {
			path = parsedSource.Path
			isRemote = false
		}
	}

	if !isRemote {
		if !strings.HasPrefix(path, "/") {
			path = "/" + path
		}
		mountPrefix := strings.TrimRight(mount, "/") + "/"
		if strings.HasPrefix(path, mountPrefix) {
			rel := strings.TrimPrefix(path, mountPrefix)
			if data, err := storage.Use("public").Get(r, rel); err == nil {
				return data
			}
		}

		clean := filepath.Clean(strings.TrimPrefix(path, "/"))
		if clean != "." && !strings.HasPrefix(clean, "..") {
			if data, err := os.ReadFile(filepath.Join("public", clean)); err == nil {
				return data
			}
		}
		return nil
	}

	client := &http.Client{Timeout: 5 * time.Second}
	resp, err := client.Get(source)
	if err != nil {
		return nil
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, 10<<20))
	if err != nil {
		return nil
	}
	return data
}

func renderOGJPEG(src image.Image) ([]byte, error) {
	cropped := scaleCenterCrop(src, ogWidth, ogHeight)
	for _, quality := range []int{82, 72, 62, 52} {
		var buf bytes.Buffer
		if err := jpeg.Encode(&buf, cropped, &jpeg.Options{Quality: quality}); err != nil {
			return nil, err
		}
		if buf.Len() <= maxOGBytes || quality == 52 {
			return buf.Bytes(), nil
		}
	}
	return nil, nil
}

func scaleCenterCrop(src image.Image, dstW, dstH int) *image.RGBA {
	sb := src.Bounds()
	sw := sb.Dx()
	sh := sb.Dy()

	dst := image.NewRGBA(image.Rect(0, 0, dstW, dstH))
	bg := color.RGBA{R: 15, G: 23, B: 42, A: 255}
	draw.Draw(dst, dst.Bounds(), &image.Uniform{C: bg}, image.Point{}, draw.Src)

	if sw <= 0 || sh <= 0 {
		return dst
	}

	targetAspect := float64(dstW) / float64(dstH)
	srcAspect := float64(sw) / float64(sh)

	cropW, cropH := float64(sw), float64(sh)
	cropX, cropY := float64(sb.Min.X), float64(sb.Min.Y)

	if srcAspect > targetAspect {
		cropW = float64(sh) * targetAspect
		cropX += (float64(sw) - cropW) / 2
	} else {
		cropH = float64(sw) / targetAspect
		cropY += (float64(sh) - cropH) / 2
	}

	for y := 0; y < dstH; y++ {
		sy := cropY + (float64(y)+0.5)*cropH/float64(dstH) - 0.5
		y0 := int(sy)
		if y0 < sb.Min.Y {
			y0 = sb.Min.Y
		}
		y1 := y0 + 1
		if y1 >= sb.Max.Y {
			y1 = sb.Max.Y - 1
		}
		fy := sy - float64(y0)
		if fy < 0 {
			fy = 0
		} else if fy > 1 {
			fy = 1
		}

		for x := 0; x < dstW; x++ {
			sx := cropX + (float64(x)+0.5)*cropW/float64(dstW) - 0.5
			x0 := int(sx)
			if x0 < sb.Min.X {
				x0 = sb.Min.X
			}
			x1 := x0 + 1
			if x1 >= sb.Max.X {
				x1 = sb.Max.X - 1
			}
			fx := sx - float64(x0)
			if fx < 0 {
				fx = 0
			} else if fx > 1 {
				fx = 1
			}

			r00, g00, b00, a00 := src.At(x0, y0).RGBA()
			r10, g10, b10, a10 := src.At(x1, y0).RGBA()
			r01, g01, b01, a01 := src.At(x0, y1).RGBA()
			r11, g11, b11, a11 := src.At(x1, y1).RGBA()

			w00 := (1 - fx) * (1 - fy)
			w10 := fx * (1 - fy)
			w01 := (1 - fx) * fy
			w11 := fx * fy

			rf := (float64(r00)*w00 + float64(r10)*w10 + float64(r01)*w01 + float64(r11)*w11) / 257.0
			gf := (float64(g00)*w00 + float64(g10)*w10 + float64(g01)*w01 + float64(g11)*w11) / 257.0
			bf := (float64(b00)*w00 + float64(b10)*w10 + float64(b01)*w01 + float64(b11)*w11) / 257.0
			af := (float64(a00)*w00 + float64(a10)*w10 + float64(a01)*w01 + float64(a11)*w11) / 65535.0

			outR := uint8(rf*af + float64(bg.R)*(1-af))
			outG := uint8(gf*af + float64(bg.G)*(1-af))
			outB := uint8(bf*af + float64(bg.B)*(1-af))

			dst.SetRGBA(x, y, color.RGBA{R: outR, G: outG, B: outB, A: 255})
		}
	}

	return dst
}
