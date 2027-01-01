package store

import (
	"context"
	"database/sql"
	"errors"
)

var ErrNicknameTaken = errors.New("nickname already exists")

// UpdateProfile сохраняет имя, никнейм и аватар пользователя. Пустые значения
// хранятся как NULL, чтобы уникальный индекс не мешал аккаунтам без никнейма.
func UpdateProfile(ctx context.Context, db *sql.DB, user User) error {
	// Занятость проверяем в самом UPDATE: между отдельной проверкой и записью
	// никнейм мог бы занять другой запрос. Тип ошибки уникальности у SQLite и
	// Turso разный, поэтому на него не опираемся.
	var id int64
	err := db.QueryRowContext(ctx, `
		UPDATE users SET name = NULLIF(?, ''), nickname = NULLIF(?, ''), avatar = NULLIF(?, '')
		WHERE id = ? AND NOT EXISTS (
			SELECT 1 FROM users other WHERE other.nickname = ? COLLATE NOCASE AND other.id != ?
		)
		RETURNING id
	`, user.Name, user.Nickname, user.Avatar, user.ID, user.Nickname, user.ID).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNicknameTaken
	}
	return err
}
