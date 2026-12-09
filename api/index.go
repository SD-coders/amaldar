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
	dbPath := os.Getenv("AMALDAR_DB_PATH")
	if dbPath == "" {
		// Пробный вариант: файл живёт только до перезапуска экземпляра функции.
		dbPath = "/tmp/amaldar.db"
	}
	handler, err := server.NewAPI(dbPath, true)
	if err != nil {
		log.Printf("start api: %v", err)
		return
	}
	router = handler
}
