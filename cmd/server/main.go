package main

import (
	"log"
	"net/http"
	"os"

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

	// Все остальные пути отдаём из собранного фронтенда.
	r.NoRoute(gin.WrapH(http.FileServer(http.FS(static))))

	log.Fatal(r.Run(":8080"))
}
