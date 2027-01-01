package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"amaldar/internal/store"
)

func TestUpdateProfile(t *testing.T) {
	db, err := store.Open(filepath.Join(t.TempDir(), "amaldar.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	router := gin.New()
	Register(router.Group("/api"), db, true)
	request := func(method, path, body string, cookie *http.Cookie, origin string) *httptest.ResponseRecorder {
		req := httptest.NewRequest(method, "https://amaldar.test/api/"+path, strings.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		if cookie != nil {
			req.AddCookie(cookie)
		}
		if origin != "" {
			req.Header.Set("Origin", origin)
		}
		response := httptest.NewRecorder()
		router.ServeHTTP(response, req)
		return response
	}
	register := func(email string) *http.Cookie {
		t.Helper()
		response := request("POST", "auth/register", `{"email":"`+email+`","password":"password123"}`, nil, "")
		if response.Code != http.StatusCreated {
			t.Fatalf("register: %d %s", response.Code, response.Body)
		}
		return response.Result().Cookies()[0]
	}
	first, second := register("first@example.com"), register("second@example.com")

	for _, tc := range []struct {
		name, body, wantError string
		cookie                *http.Cookie
		origin                string
		status                int
	}{
		{"guest", `{"name":"Шам"}`, "authentication_required", nil, "", http.StatusUnauthorized},
		{"cross origin", `{"name":"Шам"}`, "cross_origin_request", first, "https://other.test", http.StatusForbidden},
		{"bad json", `{`, "invalid_request", first, "", http.StatusBadRequest},
		{"too large", `{"name":"` + strings.Repeat("a", 5000) + `"}`, "invalid_request", first, "", http.StatusBadRequest},
		{"long name", `{"name":"` + strings.Repeat("ё", 41) + `"}`, "invalid_name", first, "", http.StatusBadRequest},
		{"control character", `{"name":"a\nb"}`, "invalid_name", first, "", http.StatusBadRequest},
		{"short nickname", `{"nickname":"ab"}`, "invalid_nickname", first, "", http.StatusBadRequest},
		{"long nickname", `{"nickname":"` + strings.Repeat("a", 21) + `"}`, "invalid_nickname", first, "", http.StatusBadRequest},
		{"cyrillic nickname", `{"nickname":"шам"}`, "invalid_nickname", first, "", http.StatusBadRequest},
		{"unknown avatar", `{"avatar":"<b>"}`, "invalid_avatar", first, "", http.StatusBadRequest},
		{"all fields", `{"name":" ` + strings.Repeat("ё", 40) + ` ","nickname":"Sham_1","avatar":"🦊"}`, "", first, "", http.StatusOK},
		{"taken nickname", `{"nickname":"sham_1"}`, "nickname_taken", second, "", http.StatusConflict},
		{"only name", `{"name":"Шам"}`, "", first, "", http.StatusOK},
		{"clear avatar", `{"avatar":""}`, "", first, "", http.StatusOK},
	} {
		response := request("PATCH", "profile", tc.body, tc.cookie, tc.origin)
		if response.Code != tc.status || (tc.wantError != "" && !strings.Contains(response.Body.String(), `"`+tc.wantError+`"`)) {
			t.Fatalf("%s: got %d %s, want %d %s", tc.name, response.Code, response.Body, tc.status, tc.wantError)
		}
	}

	// Профиль приходит и в текущей сессии, и после нового входа.
	login := `{"email":"first@example.com","password":"password123"}`
	for _, response := range []*httptest.ResponseRecorder{
		request("GET", "auth/session", "", first, ""),
		request("POST", "auth/login", login, nil, ""),
	} {
		var user store.User
		if err := json.Unmarshal(response.Body.Bytes(), &user); err != nil {
			t.Fatal(err)
		}
		if user.Name != "Шам" || user.Nickname != "Sham_1" || user.Avatar != "" || user.Email != "first@example.com" {
			t.Fatalf("user = %+v", user)
		}
	}
}

// Набор эмодзи повторяется на клиенте. Если списки разойдутся, сервер
// отклонит аватар, который предложила страница.
func TestAvatarsMatchFrontend(t *testing.T) {
	source, err := os.ReadFile("../../web/src/features/profile/avatars.ts")
	if err != nil {
		t.Fatal(err)
	}
	var frontend []string
	for _, match := range regexp.MustCompile(`emoji: '([^']+)'`).FindAllStringSubmatch(string(source), -1) {
		frontend = append(frontend, match[1])
	}
	if !slices.Equal(frontend, avatars) {
		t.Fatalf("frontend avatars = %q, want %q", frontend, avatars)
	}
}
