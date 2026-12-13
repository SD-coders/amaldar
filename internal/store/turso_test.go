package store

import (
	"context"
	"crypto/rand"
	"database/sql"
	"fmt"
	"os"
	"slices"
	"testing"
	"time"
)

// TestTurso проверяет настоящую базу Turso и пропускается без адреса.
// Запуск: задайте AMALDAR_TEST_TURSO_URL и AMALDAR_TEST_TURSO_TOKEN, затем
// go test ./internal/store -run TestTurso -v. Тест создаёт аккаунт со
// случайной почтой и удаляет его в конце.
func TestTurso(t *testing.T) {
	url := os.Getenv("AMALDAR_TEST_TURSO_URL")
	if url == "" {
		t.Skip("AMALDAR_TEST_TURSO_URL не задан")
	}
	ctx := context.Background()

	started := time.Now()
	db, err := OpenTurso(url, os.Getenv("AMALDAR_TEST_TURSO_TOKEN"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	t.Logf("подключение и проверка схемы: %v", time.Since(started))

	version, err := schemaVersion(ctx, db)
	if err != nil {
		t.Fatal(err)
	}
	if version != len(migrations) {
		t.Fatalf("schema version = %d, want %d", version, len(migrations))
	}

	email := fmt.Sprintf("turso-test-%s@example.com", rand.Text()[:10])
	token := []byte(rand.Text())
	started = time.Now()
	user, err := CreateAccount(ctx, db, email, []byte("salt"), []byte("hash"),
		Session{TokenHash: token, ExpiresAt: time.Now().Add(time.Hour)}, nil)
	if err != nil {
		t.Fatal(err)
	}
	t.Logf("регистрация: %v", time.Since(started))

	started = time.Now()
	got, err := SessionUser(ctx, db, token)
	if err != nil {
		t.Fatal(err)
	}
	if got.ID != user.ID {
		t.Fatalf("SessionUser вернул пользователя %d, ожидался %d", got.ID, user.ID)
	}
	t.Logf("проверка сессии: %v", time.Since(started))

	t.Run("TrainingProfile", func(t *testing.T) {
		checkTursoTrainingProfile(t, db, user.ID)
	})

	if _, err := db.ExecContext(ctx,
		"INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
		[]byte(rand.Text()), int64(-1), time.Now().Unix(),
	); err == nil {
		t.Error("сессия несуществующего пользователя сохранилась: внешние ключи выключены")
	}

	if _, err := db.ExecContext(ctx, "DELETE FROM users WHERE id = ?", user.ID); err != nil {
		t.Fatal(err)
	}
	var left int
	if err := db.QueryRowContext(ctx, "SELECT COUNT(*) FROM sessions WHERE user_id = ?", user.ID).Scan(&left); err != nil {
		t.Fatal(err)
	}
	if left != 0 {
		t.Errorf("после удаления пользователя осталось сессий: %d", left)
	}

	// Пауза длиннее срока простоя соединения: следующий запрос должен
	// открыть новое соединение, а не упасть на истёкшем потоке.
	time.Sleep(12 * time.Second)
	if err := db.PingContext(ctx); err != nil {
		t.Fatalf("запрос после паузы: %v", err)
	}
	if _, err := SessionUser(ctx, db, token); err == nil {
		t.Error("сессия удалённого пользователя всё ещё действует")
	}
}

func checkTursoTrainingProfile(t *testing.T, db *sql.DB, userID int64) {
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
	for i := range durations {
		started := time.Now()
		profile, err := UserTrainingProfile(ctx, db, userID)
		durations[i] = time.Since(started)
		if err != nil {
			t.Fatal(err)
		}
		if len(profile.Operations) != 1 || profile.Operations[0] != want ||
			len(profile.Skills) == 0 || len(profile.Skills) > 200 {
			t.Fatalf("профиль: операции %+v, навыков %d", profile.Operations, len(profile.Skills))
		}
	}
	first := durations[0]
	slices.Sort(durations[:])
	t.Logf("профиль по 10 000 ответов: первый запрос %v, медиана пяти запросов %v", first, durations[len(durations)/2])
}
