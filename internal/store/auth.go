package store

import (
	"context"
	"database/sql"
	"errors"
	"time"
)

var ErrUsernameTaken = errors.New("username already exists")

type User struct {
	ID       int64  `json:"id"`
	Username string `json:"username"`
}

type Session struct {
	TokenHash []byte
	ExpiresAt time.Time
}

func CreateAccount(ctx context.Context, db *sql.DB, username string, salt, hash []byte, session Session, previousToken []byte) (User, error) {
	user := User{Username: username}
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return User{}, err
	}
	defer tx.Rollback()

	err = tx.QueryRowContext(ctx, `
		INSERT INTO users (username, password_salt, password_hash) VALUES (?, ?, ?)
		ON CONFLICT(username) DO NOTHING RETURNING id
	`, username, salt, hash).Scan(&user.ID)
	if errors.Is(err, sql.ErrNoRows) {
		return User{}, ErrUsernameTaken
	}
	if err != nil {
		return User{}, err
	}
	if err := saveSession(ctx, tx, user.ID, session, previousToken); err != nil {
		return User{}, err
	}
	return user, tx.Commit()
}

func Credentials(ctx context.Context, db *sql.DB, username string) (User, []byte, []byte, error) {
	user := User{Username: username}
	var salt, hash []byte
	err := db.QueryRowContext(ctx, `
		SELECT id, password_salt, password_hash FROM users WHERE username = ?
	`, username).Scan(&user.ID, &salt, &hash)
	return user, salt, hash, err
}

func CreateSession(ctx context.Context, db *sql.DB, userID int64, session Session, previousToken []byte) error {
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	if err := saveSession(ctx, tx, userID, session, previousToken); err != nil {
		return err
	}
	return tx.Commit()
}

func saveSession(ctx context.Context, tx *sql.Tx, userID int64, session Session, previousToken []byte) error {
	if _, err := tx.ExecContext(ctx, "DELETE FROM sessions WHERE expires_at <= ?", time.Now().Unix()); err != nil {
		return err
	}
	if previousToken != nil {
		if _, err := tx.ExecContext(ctx, "DELETE FROM sessions WHERE token_hash = ?", previousToken); err != nil {
			return err
		}
	}
	_, err := tx.ExecContext(ctx, `
		INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)
	`, session.TokenHash, userID, session.ExpiresAt.Unix())
	return err
}

func SessionUser(ctx context.Context, db *sql.DB, tokenHash []byte) (User, error) {
	var user User
	err := db.QueryRowContext(ctx, `
		SELECT u.id, u.username FROM sessions s JOIN users u ON u.id = s.user_id
		WHERE s.token_hash = ? AND s.expires_at > ?
	`, tokenHash, time.Now().Unix()).Scan(&user.ID, &user.Username)
	return user, err
}

func DeleteSession(ctx context.Context, db *sql.DB, tokenHash []byte) error {
	_, err := db.ExecContext(ctx, "DELETE FROM sessions WHERE token_hash = ?", tokenHash)
	return err
}
