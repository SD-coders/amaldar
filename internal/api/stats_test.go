package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"amaldar/internal/store"
)

func TestGetStats(t *testing.T) {
	db, err := store.Open(filepath.Join(t.TempDir(), "amaldar.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()

	router := gin.New()
	Register(router.Group("/api"), db, true)
	request := func(method, path, body string, cookie *http.Cookie, status int) *httptest.ResponseRecorder {
		t.Helper()
		req := httptest.NewRequest(method, "https://amaldar.test/api/"+path, strings.NewReader(body))
		if body != "" {
			req.Header.Set("Content-Type", "application/json")
		}
		if cookie != nil {
			req.AddCookie(cookie)
		}
		response := httptest.NewRecorder()
		router.ServeHTTP(response, req)
		if response.Code != status {
			t.Fatalf("%s %s: got %d, want %d (%s)", method, path, response.Code, status, response.Body)
		}
		return response
	}
	register := func(email string) *http.Cookie {
		t.Helper()
		response := request(http.MethodPost, "auth/register", `{"email":"`+email+`","password":"password123"}`, nil, http.StatusCreated)
		cookies := response.Result().Cookies()
		if len(cookies) != 1 {
			t.Fatalf("got %d session cookies, want 1", len(cookies))
		}
		return cookies[0]
	}
	save := func(cookie *http.Cookie, answers string) {
		t.Helper()
		request(http.MethodPost, "series", `{"answers":[`+answers+`]}`, cookie, http.StatusCreated)
	}
	getStats := func(cookie *http.Cookie) store.Stats {
		t.Helper()
		response := request(http.MethodGet, "stats", "", cookie, http.StatusOK)
		var stats store.Stats
		if err := json.Unmarshal(response.Body.Bytes(), &stats); err != nil {
			t.Fatal(err)
		}
		return stats
	}

	request(http.MethodGet, "stats", "", nil, http.StatusUnauthorized)
	user := register("student@example.com")
	other := register("other@example.com")
	const otherAnswer = `{"operation":"multiply","a":7,"b":8,"given":56,"time_ms":100}`
	save(other, strings.Repeat(otherAnswer+",", 4)+otherAnswer)
	empty := getStats(user)
	if empty.Totals != (store.StatsTotals{}) || empty.Operations == nil || len(empty.Operations) != 0 ||
		empty.WeakPairs == nil || len(empty.WeakPairs) != 0 || empty.Multiplication == nil || len(empty.Multiplication) != 0 {
		t.Fatalf("unexpected empty stats: %+v", empty)
	}

	save(user, `
		{"operation":"multiply","a":7,"b":8,"given":56,"time_ms":2000},
		{"operation":"multiply","a":7,"b":8,"given":55,"time_ms":4000},
		{"operation":"multiply","a":7,"b":8,"given":null,"time_ms":10000},
		{"operation":"add","a":1,"b":1,"given":2,"time_ms":1000},
		{"operation":"divide","a":4,"b":2,"given":2,"time_ms":3000},
		{"operation":"multiply","a":11,"b":2,"given":22,"time_ms":4000}
	`)
	save(user, `
		{"operation":"add","a":1,"b":1,"given":2,"time_ms":6000},
		{"operation":"add","a":1,"b":1,"given":2,"time_ms":8000}
	`)
	stats := getStats(user)
	wantTotals := store.StatsTotals{
		AnswerStats: store.AnswerStats{Attempts: 8, Correct: 6, Accuracy: 0.75, AverageTimeMS: 4750},
		Record:      4,
	}
	if stats.Totals != wantTotals {
		t.Fatalf("totals = %+v, want %+v", stats.Totals, wantTotals)
	}
	add := store.AnswerStats{Attempts: 3, Correct: 3, Accuracy: 1, AverageTimeMS: 5000}
	wantOperations := []store.OperationStats{
		{Operation: "add", AnswerStats: add},
		{Operation: "subtract"},
		{Operation: "multiply", AnswerStats: store.AnswerStats{Attempts: 4, Correct: 2, Accuracy: 0.5, AverageTimeMS: 5000}},
		{Operation: "divide", AnswerStats: store.AnswerStats{Attempts: 1, Correct: 1, Accuracy: 1, AverageTimeMS: 3000}},
	}
	if !slices.Equal(stats.Operations, wantOperations) {
		t.Fatalf("operations = %+v, want %+v", stats.Operations, wantOperations)
	}
	weakMultiply := store.PairStats{
		Operation: "multiply", A: 7, B: 8,
		AnswerStats: store.AnswerStats{Attempts: 3, Correct: 1, Accuracy: 1.0 / 3, AverageTimeMS: 16000.0 / 3},
	}
	wantWeak := []store.PairStats{weakMultiply, {Operation: "add", A: 1, B: 1, AnswerStats: add}}
	if !slices.Equal(stats.WeakPairs, wantWeak) {
		t.Fatalf("weak pairs = %+v, want %+v", stats.WeakPairs, wantWeak)
	}
	if len(stats.Multiplication) != 100 {
		t.Fatalf("multiplication has %d pairs, want 100", len(stats.Multiplication))
	}
	for i, pair := range stats.Multiplication {
		want := store.PairStats{Operation: "multiply", A: i/10 + 1, B: i%10 + 1}
		if want.A == 7 && want.B == 8 {
			want = weakMultiply
		}
		if pair != want {
			t.Fatalf("multiplication[%d] = %+v, want %+v", i, pair, want)
		}
	}
}
