// Package store хранит данные приложения в SQLite.
package store

import (
	"database/sql"
	"fmt"
	"strings"

	_ "modernc.org/sqlite"
)

const authTables = `
	CREATE TABLE IF NOT EXISTS users (
		id INTEGER PRIMARY KEY,
		email TEXT UNIQUE,
		legacy_username TEXT UNIQUE,
		password_salt BLOB NOT NULL,
		password_hash BLOB NOT NULL,
		CHECK (email IS NOT NULL OR legacy_username IS NOT NULL)
	);
	CREATE TABLE IF NOT EXISTS sessions (
		token_hash BLOB PRIMARY KEY NOT NULL,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		expires_at INTEGER NOT NULL
	);
`

// Open открывает базу по указанному пути.
func Open(path string) (*sql.DB, error) {
	separator := "?"
	if strings.Contains(path, "?") {
		separator = "&"
	}
	db, err := sql.Open("sqlite", path+separator+"_pragma=foreign_keys(1)&_pragma=busy_timeout(5000)")
	if err != nil {
		return nil, err
	}

	// SQLite допускает только одну одновременную запись.
	db.SetMaxOpenConns(1)
	if err := initSchema(db); err != nil {
		db.Close()
		return nil, fmt.Errorf("initialize database schema: %w", err)
	}
	return db, nil
}

func initSchema(db *sql.DB) error {
	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var legacy bool
	if err := tx.QueryRow(`
		SELECT EXISTS (SELECT 1 FROM pragma_table_info('users') WHERE name = 'username')
	`).Scan(&legacy); err != nil {
		return err
	}
	if legacy {
		if _, err := tx.Exec(`
			ALTER TABLE users RENAME TO users_before_email;
			ALTER TABLE sessions RENAME TO sessions_before_email;
		`); err != nil {
			return err
		}
	}
	if _, err := tx.Exec(authTables); err != nil {
		return err
	}
	if legacy {
		if _, err := tx.Exec(`
			INSERT INTO users (id, legacy_username, password_salt, password_hash)
				SELECT id, username, password_salt, password_hash FROM users_before_email;
			INSERT INTO sessions (token_hash, user_id, expires_at)
				SELECT token_hash, user_id, expires_at FROM sessions_before_email;
			DROP TABLE sessions_before_email;
			DROP TABLE users_before_email;
		`); err != nil {
			return err
		}
	}
	if _, err := tx.Exec("CREATE INDEX IF NOT EXISTS sessions_expires_at ON sessions (expires_at)"); err != nil {
		return err
	}
	if _, err := tx.Exec(seriesTables); err != nil {
		return err
	}
	return tx.Commit()
}
