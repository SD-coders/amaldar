// Package handler запускает API как функцию Vercel.
//
// Vercel раздаёт собранный фронтенд сам, а все запросы к /api/* по правилу
// из vercel.json приходят сюда.
package handler

import (
	"log"
	"net/http"
	"os"
	"sync"

	"github.com/gin-gonic/gin"

	"amaldar/internal/api"
	"amaldar/internal/store"
)

var (
	setup  sync.Once
	router http.Handler
)

// Handler обрабатывает запросы к /api/*.
func Handler(w http.ResponseWriter, r *http.Request) {
	setup.Do(newRouter)
	if router == nil {
		http.Error(w, `{"error":"internal_error"}`, http.StatusInternalServerError)
		return
	}
	router.ServeHTTP(w, r)
}

func newRouter() {
	dbPath := os.Getenv("AMALDAR_DB_PATH")
	if dbPath == "" {
		// Пробный вариант: файл живёт только до перезапуска экземпляра функции.
		dbPath = "/tmp/amaldar.db"
	}
	db, err := store.Open(dbPath)
	if err != nil {
		log.Printf("open database: %v", err)
		return
	}

	gin.SetMode(gin.ReleaseMode)
	r := gin.New()
	r.Use(gin.Recovery())
	if err := r.SetTrustedProxies(nil); err != nil {
		log.Printf("trusted proxies: %v", err)
		return
	}
	api.Register(r.Group("/api"), db, true)
	r.NoRoute(func(c *gin.Context) {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
	})
	router = r
}
