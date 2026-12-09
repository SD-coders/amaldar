package store

import (
	"database/sql"
	"fmt"
	"path/filepath"
	"testing"
)

func openRaw(t *testing.T, path string) *sql.DB {
	t.Helper()
	db, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	return db
}

func userVersion(t *testing.T, db *sql.DB) int {
	t.Helper()
	version, err := schemaVersion(t.Context(), db)
	if err != nil {
		t.Fatal(err)
	}
	return version
}

func setVersion(t *testing.T, db *sql.DB, version int) {
	t.Helper()
	if _, err := db.Exec(fmt.Sprintf(`
		CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL);
		DELETE FROM schema_version;
		INSERT INTO schema_version VALUES (%d);
	`, version)); err != nil {
		t.Fatal(err)
	}
}

func TestOpenSetsSchemaVersion(t *testing.T) {
	db, err := Open(filepath.Join(t.TempDir(), "amaldar.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if got := userVersion(t, db); got != len(migrations) {
		t.Fatalf("schema version = %d, want %d", got, len(migrations))
	}
}

func TestOpenSkipsMigrationsWhenSchemaIsCurrent(t *testing.T) {
	path := filepath.Join(t.TempDir(), "amaldar.db")
	raw := openRaw(t, path)
	setVersion(t, raw, len(migrations))
	raw.Close()

	db, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	var tables int
	if err := db.QueryRow("SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name != 'schema_version'").Scan(&tables); err != nil {
		t.Fatal(err)
	}
	if tables != 0 {
		t.Fatalf("Open created %d tables in a database that already has the current version", tables)
	}
}

// Базы, созданные до появления версий, уже содержат таблицы, но их
// таблицы schema_version нет. Первая миграция не должна терять в них данные.
func TestOpenKeepsDataInUnversionedDatabase(t *testing.T) {
	path := filepath.Join(t.TempDir(), "amaldar.db")
	db, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`
		INSERT INTO users (id, email, password_salt, password_hash) VALUES (7, 'a@example.com', X'01', X'02');
		DROP TABLE schema_version;
	`); err != nil {
		t.Fatal(err)
	}
	db.Close()

	db, err = Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	var email string
	if err := db.QueryRow("SELECT email FROM users WHERE id = 7").Scan(&email); err != nil || email != "a@example.com" {
		t.Fatalf("user after migration: %q, %v", email, err)
	}
	if got := userVersion(t, db); got != len(migrations) {
		t.Fatalf("schema version = %d, want %d", got, len(migrations))
	}
}

func TestOpenRejectsNewerSchema(t *testing.T) {
	path := filepath.Join(t.TempDir(), "amaldar.db")
	raw := openRaw(t, path)
	setVersion(t, raw, len(migrations)+1)
	raw.Close()

	if db, err := Open(path); err == nil {
		db.Close()
		t.Fatal("Open accepted a schema newer than the code")
	}
}

func TestOpenAddsStatsIndexesToVersionOne(t *testing.T) {
	path := filepath.Join(t.TempDir(), "amaldar.db")
	raw := openRaw(t, path)
	conn, err := raw.Conn(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	err = createAuthAndSeries(t.Context(), conn)
	conn.Close()
	if err != nil {
		t.Fatal(err)
	}
	setVersion(t, raw, 1)
	if err := raw.Close(); err != nil {
		t.Fatal(err)
	}

	db, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	var indexes int
	err = db.QueryRow(`
		SELECT COUNT(*) FROM sqlite_master
		WHERE type = 'index' AND name IN ('series_user_solved', 'answers_user_pair_stats')
	`).Scan(&indexes)
	if err != nil || indexes != 2 {
		t.Fatalf("stats indexes = %d, want 2 (error: %v)", indexes, err)
	}
	if got := userVersion(t, db); got != len(migrations) {
		t.Fatalf("schema version = %d, want %d", got, len(migrations))
	}
}
