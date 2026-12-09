// Package server собирает обработчик API для запуска вне cmd/server.
//
// Функция Vercel собирается как отдельный пакет и не может импортировать
// amaldar/internal/..., поэтому подключает API через этот пакет.
package server

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"amaldar/internal/api"
	"amaldar/internal/store"
)

// NewAPI подключается к базе и возвращает обработчик запросов /api/*.
// Базу выбирают переменные окружения, как описано у store.OpenFromEnv.
// Без них открывается файл defaultDBPath.
func NewAPI(defaultDBPath string, secureCookies bool) (http.Handler, error) {
	db, err := store.OpenFromEnv(defaultDBPath)
	if err != nil {
		return nil, err
	}

	gin.SetMode(gin.ReleaseMode)
	r := gin.New()
	r.Use(gin.Recovery())
	if err := r.SetTrustedProxies(nil); err != nil {
		db.Close()
		return nil, err
	}
	api.Register(r.Group("/api"), db, secureCookies)
	r.NoRoute(func(c *gin.Context) {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
	})
	return r, nil
}
