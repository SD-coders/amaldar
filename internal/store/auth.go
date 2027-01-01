package store

import (
	"context"
	"database/sql"
	"errors"
	"time"
)

var ErrEmailTaken = errors.New("email already exists")

// User описывает аккаунт. Поля профиля необязательные, пустая строка
// означает, что пользователь их не заполнил.
type User struct {
	ID       int64  `json:"id"`
	Email    string `json:"email,omitempty"`
	Name     string `json:"name,omitempty"`
	Nickname string `json:"nickname,omitempty"`
	Avatar   string `json:"avatar,omitempty"`
}

type Session struct {
	TokenHash []byte
	ExpiresAt time.Time
}

func CreateAccount(ctx context.Context, db *sql.DB, email string, salt, hash []byte, session Session, previousToken []byte) (User, error) {
	user := User{Email: email}
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return User{}, err
	}
	defer tx.Rollback()

	err = tx.QueryRowContext(ctx, `
		INSERT INTO users (email, password_salt, password_hash) VALUES (?, ?, ?)
		ON CONFLICT(email) DO NOTHING RETURNING id
	`, email, salt, hash).Scan(&user.ID)
	if errors.Is(err, sql.ErrNoRows) {
		return User{}, ErrEmailTaken
	}
	if err != nil {
		return User{}, err
	}
	if err := saveSession(ctx, tx, user.ID, session, previousToken); err != nil {
		return User{}, err
	}
	return user, tx.Commit()
}

func Credentials(ctx context.Context, db *sql.DB, email string) (User, []byte, []byte, error) {
	user := User{Email: email}
	var salt, hash []byte
	err := db.QueryRowContext(ctx, `
		SELECT id, COALESCE(name, ''), COALESCE(nickname, ''), COALESCE(avatar, ''), password_salt, password_hash
		FROM users WHERE email = ?
	`, email).Scan(&user.ID, &user.Name, &user.Nickname, &user.Avatar, &salt, &hash)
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
		SELECT u.id, COALESCE(u.email, ''), COALESCE(u.name, ''), COALESCE(u.nickname, ''), COALESCE(u.avatar, '')
		FROM sessions s JOIN users u ON u.id = s.user_id
		WHERE s.token_hash = ? AND s.expires_at > ?
	`, tokenHash, time.Now().Unix()).Scan(&user.ID, &user.Email, &user.Name, &user.Nickname, &user.Avatar)
	return user, err
}

func DeleteSession(ctx context.Context, db *sql.DB, tokenHash []byte) error {
	_, err := db.ExecContext(ctx, "DELETE FROM sessions WHERE token_hash = ?", tokenHash)
	return err
}
