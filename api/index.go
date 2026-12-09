// Package handler запускает API как функцию Vercel.
//
// Vercel раздаёт собранный фронтенд сам, а все запросы к /api/* по правилу
// из vercel.json приходят сюда.
package handler

import (
	"log"
	"net/http"
	"sync"

	"amaldar/server"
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
	// Без Turso база лежит в /tmp и живёт только до перезапуска экземпляра
	// функции. Для production задайте AMALDAR_DB_URL и AMALDAR_DB_TOKEN.
	handler, err := server.NewAPI("/tmp/amaldar.db", true)
	if err != nil {
		log.Printf("start api: %v", err)
		return
	}
	router = handler
}
