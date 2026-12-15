package store

import (
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"path/filepath"
	"slices"
	"testing"
	"time"
)

func TestSQLiteTrainingProfile(t *testing.T) {
	db, err := Open(filepath.Join(t.TempDir(), "amaldar.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	user, err := CreateAccount(t.Context(), db, "student@example.com", []byte("salt"), []byte("hash"),
		Session{TokenHash: []byte(rand.Text()), ExpiresAt: time.Now().Add(time.Hour)}, nil)
	if err != nil {
		t.Fatal(err)
	}
	checkTrainingProfile(t, db, user.ID)
}

func checkTrainingProfile(t *testing.T, db *sql.DB, userID int64) {
	t.Helper()
	ctx := t.Context()
	now := time.Now().Unix()
	// Наполняем только временный аккаунт. Две SQL-команды быстрее, чем
	// отправка каждого из 10 000 тестовых ответов в Turso по отдельности.
	if _, err := db.ExecContext(ctx, `
		WITH RECURSIVE batches(n) AS (
			VALUES (1) UNION ALL SELECT n + 1 FROM batches WHERE n < 20
		)
		INSERT INTO series (user_id, created_at, solved, mistakes)
		SELECT ?, ?, 400, 100 FROM batches
	`, userID, now); err != nil {
		t.Fatal(err)
	}
	if _, err := db.ExecContext(ctx, `
		WITH RECURSIVE examples(n) AS (
			VALUES (0) UNION ALL SELECT n + 1 FROM examples WHERE n < 499
		),
		batches AS (
			SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS batch
			FROM series WHERE user_id = ?
		),
		operands AS (
			SELECT id AS series_id, batch * 5 + n / 100 AS a, n % 100 AS b
			FROM batches CROSS JOIN examples
		)
		INSERT INTO answers (series_id, user_id, operation, a, b, given, correct, time_ms, created_at)
		SELECT series_id, ?, 'add', a, b,
		       CASE WHEN b % 5 = 0 THEN NULL ELSE a + b END,
		       b % 5 <> 0,
		       CASE WHEN b % 5 = 0 THEN 10000 ELSE 1000 END,
		       ?
		FROM operands
	`, userID, userID, now); err != nil {
		t.Fatal(err)
	}

	want := TrainingOperation{
		Operation:       "add",
		TrainingMetrics: TrainingMetrics{Attempts: 10000, Correct: 8000, AverageTimeMS: 2800},
	}
	var durations [5]time.Duration
	var size int
	for i := range durations {
		started := time.Now()
		profile, err := UserTrainingProfile(ctx, db, userID)
		durations[i] = time.Since(started)
		if err != nil {
			t.Fatal(err)
		}
		if i == 0 {
			body, err := json.Marshal(profile)
			if err != nil {
				t.Fatal(err)
			}
			size = len(body)
		}
		if len(profile.Operations) != 1 || profile.Operations[0] != want ||
			len(profile.Skills) == 0 || len(profile.Skills) > 200 {
			t.Fatalf("профиль: операции %+v, навыков %d", profile.Operations, len(profile.Skills))
		}
	}
	first := durations[0]
	slices.Sort(durations[:])
	t.Logf("профиль по 10 000 ответов занимает %d байт, первый запрос %v, медиана пяти запросов %v",
		size, first, durations[len(durations)/2])
}
