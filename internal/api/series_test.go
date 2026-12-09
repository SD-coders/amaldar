package api

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"amaldar/internal/store"
)

func TestSaveSeries(t *testing.T) {
	db, err := store.Open(filepath.Join(t.TempDir(), "amaldar.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()

	router := gin.New()
	Register(router.Group("/api"), db, true)
	request := func(t *testing.T, path, body, contentType string, cookie *http.Cookie, status int) *httptest.ResponseRecorder {
		t.Helper()
		req := httptest.NewRequest(http.MethodPost, "https://amaldar.test/api/"+path, strings.NewReader(body))
		req.Header.Set("Content-Type", contentType)
		if cookie != nil {
			req.AddCookie(cookie)
		}
		response := httptest.NewRecorder()
		router.ServeHTTP(response, req)
		if response.Code != status {
			t.Fatalf("POST %s: got %d, want %d (%s)", path, response.Code, status, response.Body)
		}
		return response
	}

	const jsonType = "application/json"
	const answer = `{"operation":"add","a":0,"b":999,"given":999,"time_ms":0}`
	const valid = `{"answers":[` + answer + `]}`
	request(t, "series", valid, jsonType, nil, http.StatusUnauthorized)
	registered := request(t, "auth/register", `{"email":"student@example.com","password":"password123"}`, jsonType, nil, http.StatusCreated)
	cookies := registered.Result().Cookies()
	if len(cookies) != 1 {
		t.Fatalf("got %d session cookies, want 1", len(cookies))
	}
	cookie := cookies[0]
	var user store.User
	if err := json.Unmarshal(registered.Body.Bytes(), &user); err != nil {
		t.Fatal(err)
	}

	assertCounts := func(t *testing.T, wantSeries, wantAnswers int) {
		t.Helper()
		var series, answers int
		if err := db.QueryRow("SELECT (SELECT count(*) FROM series), (SELECT count(*) FROM answers)").Scan(&series, &answers); err != nil {
			t.Fatal(err)
		}
		if series != wantSeries || answers != wantAnswers {
			t.Fatalf("got %d series and %d answers, want %d and %d", series, answers, wantSeries, wantAnswers)
		}
	}

	for _, tc := range []struct {
		name string
		body string
	}{
		{"empty", `{"answers":[]}`},
		{"too many answers", `{"answers":[` + strings.Repeat(answer+",", 500) + answer + `]}`},
		{"divide by zero after a valid answer", `{"answers":[` + answer + `,{"operation":"divide","a":8,"b":0,"given":0,"time_ms":1}]}`},
		{"nonintegral division", `{"answers":[{"operation":"divide","a":8,"b":3,"given":2,"time_ms":1}]}`},
		{"negative difference", `{"answers":[{"operation":"subtract","a":2,"b":8,"given":0,"time_ms":1}]}`},
		{"unknown operation", strings.Replace(valid, "add", "power", 1)},
		{"operand outside range", strings.Replace(valid, `"a":0`, `"a":-1`, 1)},
		{"answer outside range", strings.Replace(valid, `"given":999`, `"given":1000`, 1)},
		{"time outside range", strings.Replace(valid, `"time_ms":0`, `"time_ms":10001`, 1)},
		{"missing operand", strings.Replace(valid, `"a":0,`, "", 1)},
		{"missing answer", strings.Replace(valid, `"given":999,`, "", 1)},
		{"trailing JSON", valid + `{}`},
		{"body too large", valid + strings.Repeat(" ", 64*1024)},
	} {
		t.Run(tc.name, func(t *testing.T) {
			response := request(t, "series", tc.body, jsonType, cookie, http.StatusBadRequest)
			if response.Body.String() != `{"error":"invalid_request"}` {
				t.Fatalf("unexpected error response: %s", response.Body)
			}
			assertCounts(t, 0, 0)
		})
	}
	request(t, "series", valid, "text/plain", cookie, http.StatusBadRequest)
	assertCounts(t, 0, 0)

	const mixed = `{"answers":[` + answer + `,
		{"operation":"subtract","a":3,"b":3,"given":0,"time_ms":20},
		{"operation":"multiply","a":7,"b":8,"given":54,"time_ms":6800,"correct":true},
		{"operation":"divide","a":6,"b":3,"given":2,"time_ms":30},
		{"operation":"divide","a":9,"b":3,"given":null,"time_ms":10000}
	]}`
	response := request(t, "series", mixed, jsonType+"; charset=utf-8", cookie, http.StatusCreated)
	var result store.Series
	if err := json.Unmarshal(response.Body.Bytes(), &result); err != nil {
		t.Fatal(err)
	}
	if result.ID <= 0 || result.Solved != 3 || result.Mistakes != 2 {
		t.Fatalf("unexpected series result: %+v", result)
	}
	assertCounts(t, 1, 5)
	var savedUser, createdAt int64
	var solved, mistakes int
	if err := db.QueryRow("SELECT user_id, created_at, solved, mistakes FROM series WHERE id = ?", result.ID).
		Scan(&savedUser, &createdAt, &solved, &mistakes); err != nil {
		t.Fatal(err)
	}
	if savedUser != user.ID || createdAt <= 0 || solved != result.Solved || mistakes != result.Mistakes {
		t.Fatalf("unexpected saved series: user=%d created_at=%d solved=%d mistakes=%d", savedUser, createdAt, solved, mistakes)
	}

	for _, want := range []struct {
		operation string
		a, b      int
		given     sql.NullInt64
		correct   bool
		timeMS    int
	}{
		{"add", 0, 999, sql.NullInt64{Int64: 999, Valid: true}, true, 0},
		{"subtract", 3, 3, sql.NullInt64{Valid: true}, true, 20},
		{"multiply", 7, 8, sql.NullInt64{Int64: 54, Valid: true}, false, 6800},
		{"divide", 6, 3, sql.NullInt64{Int64: 2, Valid: true}, true, 30},
		{"divide", 9, 3, sql.NullInt64{}, false, 10000},
	} {
		var a, b, timeMS int
		var given sql.NullInt64
		var correct bool
		err := db.QueryRow(`
			SELECT a, b, given, correct, time_ms FROM answers
			WHERE series_id = ? AND user_id = ? AND created_at = ? AND operation = ? AND a = ?
		`, result.ID, user.ID, createdAt, want.operation, want.a).Scan(&a, &b, &given, &correct, &timeMS)
		if err != nil {
			t.Fatal(err)
		}
		if a != want.a || b != want.b || given != want.given || correct != want.correct || timeMS != want.timeMS {
			t.Fatalf("%s: got a=%d b=%d given=%+v correct=%t time_ms=%d", want.operation, a, b, given, correct, timeMS)
		}
	}

	if _, err := db.Exec(`
		CREATE TRIGGER fail_answer BEFORE INSERT ON answers
		WHEN NEW.operation = 'multiply'
		BEGIN SELECT RAISE(ABORT, 'forced answer write failure'); END
	`); err != nil {
		t.Fatal(err)
	}
	request(t, "series", mixed, jsonType, cookie, http.StatusInternalServerError)
	assertCounts(t, 1, 5)
}
