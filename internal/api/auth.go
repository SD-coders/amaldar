package api

import (
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"database/sql"
	"encoding/base64"
	"errors"
	"log"
	"net/http"
	"net/mail"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/argon2"

	"amaldar/internal/store"
)

const sessionDuration = 24 * time.Hour

type authentication struct {
	db            *sql.DB
	secureCookies bool
}

type credentials struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func readCredentials(c *gin.Context) (credentials, bool) {
	var input credentials
	if c.ContentType() != "application/json" {
		c.JSON(http.StatusUnsupportedMediaType, gin.H{"error": "expected_json"})
		return input, false
	}
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 4096)
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid_request"})
		return input, false
	}
	input.Email = strings.ToLower(strings.TrimSpace(input.Email))
	return input, true
}

func validEmail(email string) bool {
	if len(email) > 254 {
		return false
	}
	addr, err := mail.ParseAddress(email)
	return err == nil && addr.Address == email
}

func hashPassword(password string, salt []byte) []byte {
	// These Argon2id parameters are part of the stored password format.
	return argon2.IDKey([]byte(password), salt, 2, 19*1024, 1, 32)
}

func (a authentication) registerAccount(c *gin.Context) {
	input, ok := readCredentials(c)
	if !ok {
		return
	}
	if !validEmail(input.Email) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid_email"})
		return
	}
	if count := utf8.RuneCountInString(input.Password); count < 8 || count > 128 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid_password"})
		return
	}

	salt := make([]byte, 16)
	rand.Read(salt)
	hash := hashPassword(input.Password, salt)
	token, session := newSession()
	user, err := store.CreateAccount(c.Request.Context(), a.db, input.Email, salt, hash, session, a.requestTokenHash(c))
	if errors.Is(err, store.ErrEmailTaken) {
		c.JSON(http.StatusConflict, gin.H{"error": "email_taken"})
		return
	}
	if err != nil {
		authError(c, err)
		return
	}
	a.setCookie(c, token, session.ExpiresAt, int(sessionDuration/time.Second))
	c.JSON(http.StatusCreated, user)
}

func (a authentication) login(c *gin.Context) {
	input, ok := readCredentials(c)
	if !ok {
		return
	}
	if !validEmail(input.Email) || utf8.RuneCountInString(input.Password) > 128 {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid_credentials"})
		return
	}

	ctx := c.Request.Context()
	user, salt, hash, err := store.Credentials(ctx, a.db, input.Email)
	missing := errors.Is(err, sql.ErrNoRows)
	if missing {
		// Выполняем ту же дорогую операцию и для неизвестного адреса.
		salt, hash = make([]byte, 16), make([]byte, 32)
	} else if err != nil {
		authError(c, err)
		return
	}
	if subtle.ConstantTimeCompare(hashPassword(input.Password, salt), hash) != 1 || missing {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid_credentials"})
		return
	}

	token, session := newSession()
	if err := store.CreateSession(ctx, a.db, user.ID, session, a.requestTokenHash(c)); err != nil {
		authError(c, err)
		return
	}
	a.setCookie(c, token, session.ExpiresAt, int(sessionDuration/time.Second))
	c.JSON(http.StatusOK, user)
}

func (a authentication) logout(c *gin.Context) {
	if tokenHash := a.requestTokenHash(c); tokenHash != nil {
		if err := store.DeleteSession(c.Request.Context(), a.db, tokenHash); err != nil {
			authError(c, err)
			return
		}
	}
	a.setCookie(c, "", time.Unix(0, 0).UTC(), -1)
	c.Status(http.StatusNoContent)
}

func (a authentication) requireSession(c *gin.Context) {
	user, err := store.SessionUser(c.Request.Context(), a.db, a.requestTokenHash(c))
	if errors.Is(err, sql.ErrNoRows) {
		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "authentication_required"})
		return
	}
	if err != nil {
		authError(c, err)
		return
	}
	c.Set("user", user)
	c.Next()
}

func newSession() (string, store.Session) {
	token := make([]byte, 32)
	rand.Read(token)
	hash := sha256.Sum256(token)
	return base64.RawURLEncoding.EncodeToString(token), store.Session{
		TokenHash: hash[:],
		ExpiresAt: time.Now().Add(sessionDuration).UTC().Truncate(time.Second),
	}
}

func (a authentication) cookieName() string {
	if a.secureCookies {
		return "__Host-amaldar_session"
	}
	return "amaldar_session"
}

func (a authentication) requestTokenHash(c *gin.Context) []byte {
	cookie, err := c.Request.Cookie(a.cookieName())
	if err != nil || len(cookie.Value) != base64.RawURLEncoding.EncodedLen(32) {
		return nil
	}
	token, err := base64.RawURLEncoding.Strict().DecodeString(cookie.Value)
	if err != nil {
		return nil
	}
	hash := sha256.Sum256(token)
	return hash[:]
}

func (a authentication) setCookie(c *gin.Context, token string, expires time.Time, maxAge int) {
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     a.cookieName(),
		Value:    token,
		Path:     "/",
		Expires:  expires,
		MaxAge:   maxAge,
		HttpOnly: true,
		Secure:   a.secureCookies,
		SameSite: http.SameSiteStrictMode,
	})
}

func authError(c *gin.Context, err error) {
	log.Printf("auth: %v", err)
	c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "internal_error"})
}
