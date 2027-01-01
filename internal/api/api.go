// Package api содержит обработчики запросов.
package api

import (
	"database/sql"
	"net/http"

	"github.com/gin-gonic/gin"
)

// Register подключает маршруты к группе /api.
func Register(r *gin.RouterGroup, db *sql.DB, secureCookies bool) {
	auth := authentication{db: db, secureCookies: secureCookies}
	crossOrigin := http.NewCrossOriginProtection()
	r.Use(func(c *gin.Context) {
		c.Header("Cache-Control", "no-store")
		if err := crossOrigin.Check(c.Request); err != nil {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "cross_origin_request"})
			return
		}
		c.Next()
	})

	r.POST("/auth/register", auth.registerAccount)
	r.POST("/auth/login", auth.login)
	r.POST("/auth/logout", auth.logout)

	protected := r.Group("", auth.requireSession)
	protected.GET("/auth/session", func(c *gin.Context) {
		c.JSON(http.StatusOK, c.MustGet("user"))
	})
	protected.PATCH("/profile", updateProfile(db))
	protected.POST("/series", createSeries(db))
	protected.GET("/series", listSeries(db))
	protected.GET("/stats", getStats(db))
	protected.GET("/training/profile", getTrainingProfile(db))
}
