// Package web встраивает собранный фронтенд в бинарник.
package web

import (
	"embed"
	"io/fs"
)

//go:embed all:dist
var dist embed.FS

// Dist возвращает содержимое папки dist.
func Dist() (fs.FS, error) {
	return fs.Sub(dist, "dist")
}
