package main

import (
	"io/fs"
	"log"
	"net/http"
	"os"
	"path"
	"strings"

	"github.com/gin-gonic/gin"

	"amaldar/internal/api"
	"amaldar/internal/store"
	"amaldar/web"
)

func main() {
	static, err := web.Dist()
	if err != nil {
		log.Fatal(err)
	}

	r := gin.Default()
	if err := r.SetTrustedProxies(nil); err != nil {
		log.Fatal(err)
	}

	dbPath := os.Getenv("AMALDAR_DB_PATH")
	if dbPath == "" {
		dbPath = "amaldar.db"
	}
	db, err := store.Open(dbPath)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	api.Register(r.Group("/api"), db, os.Getenv("AMALDAR_INSECURE_COOKIE") != "1")

	api.Register(r.Group("/api"), db, os.Getenv("AMALDAR_INSECURE_COOKIE") != "1")

	files := http.FileServer(http.FS(static))

	// Отдаём существующие файлы из dist, а остальные пути отдаём в index.html:
	// клиентские маршруты вроде /login должны открываться и по прямой ссылке.
	r.NoRoute(func(c *gin.Context) {
		if strings.HasPrefix(c.Request.URL.Path, "/api/") {
			c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
			return
		}

		name := strings.TrimPrefix(path.Clean(c.Request.URL.Path), "/")
		if name != "" && name != "." {
			if info, err := fs.Stat(static, name); err == nil && !info.IsDir() {
				files.ServeHTTP(c.Writer, c.Request)
				return
			}
			// Отсутствующий файл с расширением не должен превращаться в страницу.
			if strings.Contains(path.Base(name), ".") {
				c.Status(http.StatusNotFound)
				return
			}
		}

		index, err := fs.ReadFile(static, "index.html")
		if err != nil {
			c.String(http.StatusInternalServerError, "index.html not found")
			return
		}
		c.Data(http.StatusOK, "text/html; charset=utf-8", index)
	})

	log.Fatal(r.Run(":8080"))
}
