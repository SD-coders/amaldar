package api

import (
	"database/sql"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"amaldar/internal/store"
)

func TestSessionLifecycle(t *testing.T) {
	path := filepath.Join(t.TempDir(), "amaldar.db")
	openDB := func() *sql.DB {
		t.Helper()
		db, err := store.Open(path)
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { db.Close() })
		return db
	}
	db := openDB()

	router := gin.New()
	Register(router.Group("/api"), db, true)
	request := func(method, path, body string, cookie *http.Cookie, status int, crossOrigin bool) *httptest.ResponseRecorder {
		t.Helper()
		req := httptest.NewRequest(method, "https://amaldar.test/api/auth/"+path, strings.NewReader(body))
		if body != "" {
			req.Header.Set("Content-Type", "application/json")
		}
		if cookie != nil {
			req.AddCookie(cookie)
		}
		if crossOrigin {
			req.Header.Set("Origin", "https://other.test")
		}
		response := httptest.NewRecorder()
		router.ServeHTTP(response, req)
		if response.Code != status {
			t.Fatalf("%s %s: got %d, want %d (%s)", method, path, response.Code, status, response.Body)
		}
		return response
	}
	getCookie := func(response *httptest.ResponseRecorder) *http.Cookie {
		t.Helper()
		cookies := response.Result().Cookies()
		if len(cookies) != 1 {
			t.Fatalf("expected one session cookie, got %d", len(cookies))
		}
		return cookies[0]
	}

	const credentials = `{"email":" Student@Example.com ","password":"пароль12"}`
	const normalizedCredentials = `{"email":"student@example.com","password":"пароль12"}`
	const oldCredentials = `{"username":"student","password":"пароль12"}`
	request("GET", "session", "", nil, http.StatusUnauthorized, false)
	request("POST", "register", credentials, nil, http.StatusForbidden, true)
	request("POST", "register", oldCredentials, nil, http.StatusBadRequest, false)
	request("POST", "register", `{"email":"Student <student@example.com>","password":"пароль12"}`, nil, http.StatusBadRequest, false)
	request("POST", "register", `{"email":"student@example.com","password":"пароль1"}`, nil, http.StatusBadRequest, false)
	registered := getCookie(request("POST", "register", credentials, nil, http.StatusCreated, false))
	if registered.Name != "__Host-amaldar_session" || !registered.HttpOnly || !registered.Secure ||
		registered.SameSite != http.SameSiteStrictMode || registered.Path != "/" ||
		registered.Domain != "" || registered.MaxAge != 24*60*60 {
		t.Fatal("incorrect attributes on the session cookie")
	}
	request("POST", "register", normalizedCredentials, registered, http.StatusConflict, false)
	request("POST", "login", oldCredentials, registered, http.StatusUnauthorized, false)
	request("POST", "login", `{"email":"student@example.com","password":"wrong password"}`, registered, http.StatusUnauthorized, false)
	if response := request("GET", "session", "", registered, http.StatusOK, false); !strings.Contains(response.Body.String(), `"email":"student@example.com"`) {
		t.Fatal("expected the normalized email")
	}

	// The session survives reopening the database.
	if err := db.Close(); err != nil {
		t.Fatal(err)
	}
	db = openDB()
	router = gin.New()
	Register(router.Group("/api"), db, true)
	request("GET", "session", "", registered, http.StatusOK, false)

	current := getCookie(request("POST", "login", normalizedCredentials, registered, http.StatusOK, false))
	if current.Value == registered.Value {
		t.Fatal("login must rotate the session")
	}
	request("GET", "session", "", registered, http.StatusUnauthorized, false)
	request("POST", "logout", "", current, http.StatusForbidden, true)
	request("GET", "session", "", current, http.StatusOK, false)
	deleted := getCookie(request("POST", "logout", "", current, http.StatusNoContent, false))
	if deleted.Name != current.Name || deleted.MaxAge >= 0 {
		t.Fatal("logout must expire the session cookie")
	}
	request("GET", "session", "", current, http.StatusUnauthorized, false)

	expired := getCookie(request("POST", "login", credentials, nil, http.StatusOK, false))
	if _, err := db.Exec("UPDATE sessions SET expires_at = 0"); err != nil {
		t.Fatal(err)
	}
	request("GET", "session", "", expired, http.StatusUnauthorized, false)
}
