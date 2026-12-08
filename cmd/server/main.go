package main

import (
	"log"
	"net/http"

	"github.com/gin-gonic/gin"

	"amaldar/internal/api"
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

	api.Register(r.Group("/api"))

	// Все остальные пути отдаём из собранного фронтенда.
	r.NoRoute(gin.WrapH(http.FileServer(http.FS(static))))

	log.Fatal(r.Run(":8080"))
}
