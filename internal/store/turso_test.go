package store

import (
	"context"
	"crypto/rand"
	"fmt"
	"os"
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
		checkTrainingProfile(t, db, user.ID)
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
