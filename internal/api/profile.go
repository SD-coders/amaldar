package api

import (
	"database/sql"
	"errors"
	"log"
	"net/http"
	"regexp"
	"slices"
	"strings"
	"unicode"
	"unicode/utf8"

	"github.com/gin-gonic/gin"

	"amaldar/internal/store"
)

const maxNameLength = 40

var nicknamePattern = regexp.MustCompile(`^[A-Za-z0-9_]{3,20}$`)

// avatars повторяет набор из web/src/features/profile/avatars.ts. Готовый
// набор проще проверить, чем отличить один эмодзи от произвольного текста.
var avatars = []string{
	"🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐸", "🐙",
	"🦉", "🐧", "🐢", "🐬", "🦄", "🐝", "🌵", "🌻",
	"🍀", "🍋", "🍉", "🚀", "⚡", "🎧", "🎲", "🧠",
}

// updateProfile меняет только те поля, которые есть в запросе. Пустая строка
// очищает поле.
func updateProfile(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.ContentType() != "application/json" {
			c.JSON(http.StatusUnsupportedMediaType, gin.H{"error": "expected_json"})
			return
		}
		var input struct {
			Name     *string `json:"name"`
			Nickname *string `json:"nickname"`
			Avatar   *string `json:"avatar"`
		}
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 4096)
		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid_request"})
			return
		}

		user := c.MustGet("user").(store.User)
		if input.Name != nil {
			user.Name = strings.TrimSpace(*input.Name)
			if utf8.RuneCountInString(user.Name) > maxNameLength || strings.ContainsFunc(user.Name, unicode.IsControl) {
				c.JSON(http.StatusBadRequest, gin.H{"error": "invalid_name"})
				return
			}
		}
		if input.Nickname != nil {
			user.Nickname = strings.TrimSpace(*input.Nickname)
			if user.Nickname != "" && !nicknamePattern.MatchString(user.Nickname) {
				c.JSON(http.StatusBadRequest, gin.H{"error": "invalid_nickname"})
				return
			}
		}
		if input.Avatar != nil {
			user.Avatar = *input.Avatar
			if user.Avatar != "" && !slices.Contains(avatars, user.Avatar) {
				c.JSON(http.StatusBadRequest, gin.H{"error": "invalid_avatar"})
				return
			}
		}

		err := store.UpdateProfile(c.Request.Context(), db, user)
		if errors.Is(err, store.ErrNicknameTaken) {
			c.JSON(http.StatusConflict, gin.H{"error": "nickname_taken"})
			return
		}
		if err != nil {
			log.Printf("profile: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "internal_error"})
			return
		}
		c.JSON(http.StatusOK, user)
	}
}
