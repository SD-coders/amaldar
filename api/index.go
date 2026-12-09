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
	mu     sync.Mutex
	router http.Handler
)

// Handler обрабатывает запросы к /api/*.
func Handler(w http.ResponseWriter, r *http.Request) {
	h, err := apiRouter()
	if err != nil {
		log.Printf("start api: %v", err)
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		w.Write([]byte(`{"error":"internal_error"}`))
		return
	}
	h.ServeHTTP(w, r)
}

// apiRouter собирает API при первом запросе. Если база не ответила, следующий
// запрос попробует снова, а не будет получать 500 до перезапуска экземпляра.
func apiRouter() (http.Handler, error) {
	mu.Lock()
	defer mu.Unlock()
	if router != nil {
		return router, nil
	}
	// Без Turso база лежит в /tmp и живёт только до перезапуска экземпляра
	// функции. Для production задайте AMALDAR_DB_URL и AMALDAR_DB_TOKEN.
	h, err := server.NewAPI("/tmp/amaldar.db", true)
	if err != nil {
		return nil, err
	}
	router = h
	return h, nil
}
