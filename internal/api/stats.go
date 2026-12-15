package api

import (
	"database/sql"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"

	"amaldar/internal/store"
)

func getStats(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		user := c.MustGet("user").(store.User)
		stats, err := store.UserStats(c.Request.Context(), db, user.ID)
		if err != nil {
			log.Printf("get stats: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "internal_error"})
			return
		}
		c.JSON(http.StatusOK, stats)
	}
}

func getTrainingProfile(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		user := c.MustGet("user").(store.User)
		profile, err := store.UserTrainingProfile(c.Request.Context(), db, user.ID)
		if err != nil {
			log.Printf("get training profile: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "internal_error"})
			return
		}
		// Между проверкой сессии и запросом профиля аккаунт может
		// смениться в соседней вкладке. Клиент сверяет владельца ответа.
		c.JSON(http.StatusOK, struct {
			UserID int64 `json:"user_id"`
			store.TrainingProfile
		}{user.ID, profile})
	}
}
