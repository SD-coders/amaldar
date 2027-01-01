package store

import (
	"errors"
	"path/filepath"
	"testing"
	"time"
)

func TestOpenAddsProfileFieldsToVersionThree(t *testing.T) {
	path := filepath.Join(t.TempDir(), "amaldar.db")
	raw := openRaw(t, path)
	conn, err := raw.Conn(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	for _, migration := range migrations[:3] {
		if err := migration(t.Context(), conn); err != nil {
			t.Fatal(err)
		}
	}
	conn.Close()
	setVersion(t, raw, 3)
	if _, err := raw.Exec(`
		INSERT INTO users (id, email, password_salt, password_hash) VALUES (7, 'a@example.com', X'01', X'02')
	`); err != nil {
		t.Fatal(err)
	}
	raw.Close()

	db, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	user, _, _, err := Credentials(t.Context(), db, "a@example.com")
	if err != nil || user != (User{ID: 7, Email: "a@example.com"}) {
		t.Fatalf("user after migration: %+v, %v", user, err)
	}
	if got := userVersion(t, db); got != len(migrations) {
		t.Fatalf("schema version = %d, want %d", got, len(migrations))
	}
}

func TestUpdateProfile(t *testing.T) {
	db, err := Open(filepath.Join(t.TempDir(), "amaldar.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	create := func(email string) User {
		t.Helper()
		user, err := CreateAccount(t.Context(), db, email, []byte("salt"), []byte("hash"),
			Session{TokenHash: []byte(email), ExpiresAt: time.Now().Add(time.Hour)}, nil)
		if err != nil {
			t.Fatal(err)
		}
		return user
	}
	save := func(user User, want error) {
		t.Helper()
		if err := UpdateProfile(t.Context(), db, user); !errors.Is(err, want) {
			t.Fatalf("UpdateProfile(%+v) = %v, want %v", user, err, want)
		}
	}
	first, second := create("first@example.com"), create("second@example.com")

	// Пустой никнейм не уникален: без него могут быть несколько аккаунтов.
	save(first, nil)
	save(second, nil)

	first.Name, first.Nickname, first.Avatar = "Шам", "Sham", "🦊"
	save(first, nil)
	got, err := SessionUser(t.Context(), db, []byte("first@example.com"))
	if err != nil || got != first {
		t.Fatalf("SessionUser = %+v, %v, want %+v", got, err, first)
	}

	second.Nickname = "sHAM"
	save(second, ErrNicknameTaken)
	// Свой никнейм можно оставить и поменять в нём регистр.
	first.Nickname = "sham"
	save(first, nil)
	first.Nickname = ""
	save(first, nil)
	save(second, nil)
}
