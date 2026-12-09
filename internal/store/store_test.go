package store

import (
	"database/sql"
	"path/filepath"
	"testing"
)

func TestOpenMigratesUsernameAccounts(t *testing.T) {
	path := filepath.Join(t.TempDir(), "amaldar.db")
	oldDB, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	defer oldDB.Close()
	if _, err := oldDB.Exec(`
		CREATE TABLE users (
			id INTEGER PRIMARY KEY,
			username TEXT NOT NULL UNIQUE,
			password_salt BLOB NOT NULL,
			password_hash BLOB NOT NULL
		);
		CREATE TABLE sessions (
			token_hash BLOB PRIMARY KEY NOT NULL,
			user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			expires_at INTEGER NOT NULL
		);
		CREATE INDEX sessions_expires_at ON sessions (expires_at);
		INSERT INTO users VALUES (42, 'student', X'01', X'02');
		INSERT INTO sessions VALUES (X'03', 42, 4102444800);
	`); err != nil {
		t.Fatal(err)
	}
	if err := oldDB.Close(); err != nil {
		t.Fatal(err)
	}

	db, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	user, err := SessionUser(t.Context(), db, []byte{3})
	if err != nil || user != (User{ID: 42}) {
		t.Fatalf("legacy session: got %+v, %v", user, err)
	}

	var username, salt, hash string
	err = db.QueryRow("SELECT legacy_username, hex(password_salt), hex(password_hash) FROM users WHERE id = 42").Scan(&username, &salt, &hash)
	if err != nil || username != "student" || salt != "01" || hash != "02" {
		t.Fatalf("legacy account: got %q, %q, %q, %v", username, salt, hash, err)
	}
}
