package api

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"

	"github.com/gin-gonic/gin"

	"amaldar/internal/store"
)

func TestListSeries(t *testing.T) {
	db, err := store.Open(filepath.Join(t.TempDir(), "amaldar.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()

	router := gin.New()
	Register(router.Group("/api"), db, true)
	request := func(query string, cookie *http.Cookie, status int) *httptest.ResponseRecorder {
		t.Helper()
		req := httptest.NewRequest(http.MethodGet, "https://amaldar.test/api/series"+query, nil)
		if cookie != nil {
			req.AddCookie(cookie)
		}
		response := httptest.NewRecorder()
		router.ServeHTTP(response, req)
		if response.Code != status {
			t.Fatalf("GET /api/series%s: got %d, want %d (%s)", query, response.Code, status, response.Body)
		}
		return response
	}
	account := func(email string) (store.User, *http.Cookie) {
		t.Helper()
		token, session := newSession()
		user, err := store.CreateAccount(t.Context(), db, email, []byte{1}, []byte{2}, session, nil)
		if err != nil {
			t.Fatal(err)
		}
		return user, &http.Cookie{Name: "__Host-amaldar_session", Value: token}
	}
	const savedAt int64 = 1796832000
	save := func(user store.User, answers ...store.Answer) store.Series {
		t.Helper()
		series, err := store.CreateSeries(t.Context(), db, user.ID, answers)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := db.Exec("UPDATE series SET created_at = ? WHERE id = ?", savedAt, series.ID); err != nil {
			t.Fatal(err)
		}
		return series
	}
	get := func(query string, cookie *http.Cookie) store.SeriesPage {
		t.Helper()
		response := request(query, cookie, http.StatusOK)
		var page store.SeriesPage
		if err := json.Unmarshal(response.Body.Bytes(), &page); err != nil {
			t.Fatal(err)
		}
		return page
	}

	request("", nil, http.StatusUnauthorized)
	user, cookie := account("student@example.com")
	other, otherCookie := account("other@example.com")
	for _, query := range []string{"?limit=", "?limit=0", "?limit=101", "?limit=oops", "?before=0", "?before=-1", "?before=oops"} {
		response := request(query, cookie, http.StatusBadRequest)
		if response.Body.String() != `{"error":"invalid_request"}` {
			t.Fatalf("unexpected error response for %s: %s", query, response.Body)
		}
	}

	three := 3
	correct := store.Answer{Operation: "add", A: 1, B: 2, Given: &three, Correct: true, TimeMS: 1001}
	timeout := store.Answer{Operation: "multiply", A: 2, B: 3, TimeMS: 10000}
	save(other, correct)
	if empty := get("", cookie); empty.Series == nil || len(empty.Series) != 0 || empty.NextBefore != nil {
		t.Fatalf("unexpected empty history: %+v", empty)
	}

	first := save(user, correct)
	second := save(user, correct, timeout)
	foreign := save(other, timeout)
	third := save(user, timeout)

	page := get("?limit=2", cookie)
	if len(page.Series) != 2 || page.Series[0].ID != third.ID || page.Series[1].ID != second.ID ||
		page.NextBefore == nil || *page.NextBefore != second.ID {
		t.Fatalf("unexpected first page: %+v", page)
	}
	want := store.SeriesHistoryItem{
		Series:        store.Series{ID: second.ID, Solved: 1, Mistakes: 1},
		StartedAt:     savedAt*1000 - 11001,
		AnswerCount:   2,
		AverageTimeMS: 5500.5,
	}
	if got := page.Series[1]; got != want {
		t.Fatalf("series = %+v, want %+v", got, want)
	}

	newest := save(user, correct)
	next := get(fmt.Sprintf("?limit=2&before=%d", *page.NextBefore), cookie)
	if len(next.Series) != 1 || next.Series[0].ID != first.ID || next.NextBefore != nil {
		t.Fatalf("unexpected next page after saving a new series: %+v", next)
	}
	all := get("", cookie)
	if len(all.Series) != 4 || all.Series[0].ID != newest.ID || all.NextBefore != nil {
		t.Fatalf("unexpected default page: %+v", all)
	}
	otherPage := get("?limit=1", otherCookie)
	if len(otherPage.Series) != 1 || otherPage.Series[0].ID != foreign.ID ||
		otherPage.NextBefore == nil || *otherPage.NextBefore != foreign.ID {
		t.Fatalf("unexpected history for second user: %+v", otherPage)
	}
}
