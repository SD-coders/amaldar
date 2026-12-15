package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"slices"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"amaldar/internal/store"
)

func TestGetTrainingProfile(t *testing.T) {
	db, err := store.Open(filepath.Join(t.TempDir(), "amaldar.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()

	router := gin.New()
	Register(router.Group("/api"), db, true)
	type responseProfile struct {
		UserID int64 `json:"user_id"`
		store.TrainingProfile
	}
	get := func(cookie *http.Cookie, wantStatus int) responseProfile {
		t.Helper()
		req := httptest.NewRequest(http.MethodGet, "https://amaldar.test/api/training/profile", nil)
		if cookie != nil {
			req.AddCookie(cookie)
		}
		response := httptest.NewRecorder()
		router.ServeHTTP(response, req)
		if response.Code != wantStatus {
			t.Fatalf("GET training profile: got %d, want %d (%s)", response.Code, wantStatus, response.Body)
		}
		var profile responseProfile
		if err := json.Unmarshal(response.Body.Bytes(), &profile); err != nil {
			t.Fatal(err)
		}
		return profile
	}
	account := func(email string) (int64, *http.Cookie) {
		t.Helper()
		token, session := newSession()
		user, err := store.CreateAccount(t.Context(), db, email, []byte{1}, []byte{2}, session, nil)
		if err != nil {
			t.Fatal(err)
		}
		return user.ID, &http.Cookie{Name: "__Host-amaldar_session", Value: token}
	}
	save := func(userID, answeredAt int64, answers ...store.Answer) {
		t.Helper()
		series, err := store.CreateSeries(t.Context(), db, userID, answers)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := db.Exec("UPDATE answers SET created_at = ? WHERE series_id = ?", answeredAt, series.ID); err != nil {
			t.Fatal(err)
		}
	}

	get(nil, http.StatusUnauthorized)
	userID, cookie := account("student@example.com")
	otherID, _ := account("other@example.com")
	now := time.Now().Unix()
	yesterday := now - 86400
	old := now - 30*86400
	product, sum := 56, 5
	multiply := store.Answer{Operation: "multiply", A: 8, B: 7, Given: &product, Correct: true, TimeMS: 1000}
	save(otherID, now, multiply)

	empty := get(cookie, http.StatusOK)
	if empty.UserID != userID || empty.Operations == nil || len(empty.Operations) != 0 || empty.Skills == nil || len(empty.Skills) != 0 {
		t.Fatalf("unexpected empty profile: %+v", empty)
	}

	save(userID, yesterday, multiply)
	single := get(cookie, http.StatusOK)
	wantSingle := store.TrainingSkill{
		Operation: "multiply", A: 7, B: 8, LastAt: yesterday,
		TrainingMetrics: store.TrainingMetrics{Attempts: 1, Correct: 1, AverageTimeMS: 1000},
	}
	if !slices.Equal(single.Skills, []store.TrainingSkill{wantSingle}) {
		t.Fatalf("unexpected profile for one pair: %+v", single)
	}

	save(userID, now, store.Answer{Operation: "divide", A: 56, B: 7, TimeMS: 10000})
	save(userID, old,
		store.Answer{Operation: "add", A: 2, B: 3, Given: &sum, Correct: true, TimeMS: 1000},
		store.Answer{Operation: "subtract", A: 3, B: 2, TimeMS: 10000},
	)
	profile := get(cookie, http.StatusOK)
	wantOperations := []store.TrainingOperation{
		{Operation: "add", TrainingMetrics: store.TrainingMetrics{Attempts: 1, Correct: 1, AverageTimeMS: 1000}},
		{Operation: "divide", TrainingMetrics: store.TrainingMetrics{Attempts: 1, AverageTimeMS: 10000}},
		{Operation: "multiply", TrainingMetrics: store.TrainingMetrics{Attempts: 1, Correct: 1, AverageTimeMS: 1000}},
		{Operation: "subtract", TrainingMetrics: store.TrainingMetrics{Attempts: 1, AverageTimeMS: 10000}},
	}
	wantSkills := []store.TrainingSkill{
		{Operation: "multiply", A: 7, B: 8, LastAt: now, LastWrong: true, TrainingMetrics: store.TrainingMetrics{Attempts: 2, Correct: 1, AverageTimeMS: 5500}},
		{Operation: "subtract", A: 3, B: 2, LastAt: old, LastWrong: true, TrainingMetrics: store.TrainingMetrics{Attempts: 1, AverageTimeMS: 10000}},
	}
	if !slices.Equal(profile.Operations, wantOperations) || !slices.Equal(profile.Skills, wantSkills) {
		t.Fatalf("unexpected profile: %+v", profile)
	}

	// Порядок записи серий может отличаться от времени ответа. При одинаковом
	// времени у всех ответов серии решает их порядок внутри серии.
	save(userID, yesterday, multiply)
	late := get(cookie, http.StatusOK)
	if len(late.Skills) == 0 || late.Skills[0].LastAt != now || !late.Skills[0].LastWrong {
		t.Fatalf("поздняя запись старой серии изменила последнюю ошибку: %+v", late.Skills)
	}
	save(userID, now, store.Answer{Operation: "divide", A: 56, B: 8, TimeMS: 10000}, multiply)
	sameTime := get(cookie, http.StatusOK)
	if len(sameTime.Skills) == 0 || sameTime.Skills[0].LastWrong || sameTime.Skills[0].Attempts != 5 {
		t.Fatalf("последний ответ серии должен быть верным: %+v", sameTime.Skills)
	}

	largeID, largeCookie := account("large@example.com")
	var weak, recent []store.Answer
	for i := range 120 {
		weak = append(weak, store.Answer{Operation: "add", A: i, B: i, TimeMS: 10000})
		operand := i + 120
		answer := operand * 2
		recent = append(recent, store.Answer{Operation: "add", A: operand, B: operand, Given: &answer, Correct: true, TimeMS: 1000})
	}
	save(largeID, old, weak...)
	save(largeID, now, recent...)
	large := get(largeCookie, http.StatusOK)
	if large.UserID != largeID || len(large.Skills) != 200 || len(large.Operations) != 1 || large.Operations[0].Attempts != 240 {
		t.Fatalf("unexpected profile size: %d skills, operations %+v", len(large.Skills), large.Operations)
	}
	for i, skill := range large.Skills {
		wantAt, wantOperand := old, i-100
		if i < 100 {
			// Время одно для всей серии. В сотню входят последние 100 ответов.
			wantAt, wantOperand = now, i+140
		}
		if skill.LastAt != wantAt || skill.A != wantOperand || skill.B != wantOperand {
			t.Fatalf("skill %d: %+v, want (%d, %d) at %d", i, skill, wantOperand, wantOperand, wantAt)
		}
	}
}
