package store

import (
	"context"
	"database/sql"
	"fmt"
)

// versionQuerier умеет выполнять запрос. Это и *sql.DB, и *sql.Conn.
type versionQuerier interface {
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
}

// migrations переводят схему базы с версии на версию. Миграция с индексом i
// переводит схему с версии i на версию i+1. Номер версии хранится в таблице
// schema_version, у новой базы её нет, и версия равна 0. PRAGMA user_version
// не подходит: Turso не даёт его менять.
//
// Уже выпущенные миграции не меняйте: на production они выполнены, и
// изменения туда не попадут. Новое изменение схемы добавляйте в конец списка.
var migrations = []func(ctx context.Context, conn *sql.Conn) error{
	createAuthAndSeries,
	createStatsIndexes,
	createSeriesHistoryIndexes,
	addProfileFields,
}

// migrate применяет миграции, которых ещё нет в базе. Если схема актуальна,
// это два коротких запроса на чтение.
func migrate(ctx context.Context, db *sql.DB) error {
	version, err := schemaVersion(ctx, db)
	if err != nil {
		return err
	}
	if version == len(migrations) {
		return nil
	}
	if version > len(migrations) {
		return fmt.Errorf("database schema version %d is newer than this build (%d)", version, len(migrations))
	}

	// Транзакция с BEGIN IMMEDIATE сразу берёт блокировку записи. Так два
	// одновременных холодных старта не применят одну миграцию дважды.
	conn, err := db.Conn(ctx)
	if err != nil {
		return err
	}
	defer conn.Close()
	if _, err := conn.ExecContext(ctx, "BEGIN IMMEDIATE"); err != nil {
		return err
	}
	committed := false
	defer func() {
		if !committed {
			conn.ExecContext(context.Background(), "ROLLBACK")
		}
	}()

	// Пока ждали блокировку, схему мог обновить другой экземпляр.
	if version, err = schemaVersion(ctx, conn); err != nil {
		return err
	}
	if version > len(migrations) {
		return fmt.Errorf("database schema version %d is newer than this build (%d)", version, len(migrations))
	}
	for ; version < len(migrations); version++ {
		if err := migrations[version](ctx, conn); err != nil {
			return fmt.Errorf("migration to version %d: %w", version+1, err)
		}
	}
	if _, err := conn.ExecContext(ctx, `
		CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL);
		DELETE FROM schema_version;
	`); err != nil {
		return err
	}
	if _, err := conn.ExecContext(ctx, "INSERT INTO schema_version (version) VALUES (?)", len(migrations)); err != nil {
		return err
	}
	if _, err := conn.ExecContext(ctx, "COMMIT"); err != nil {
		return err
	}
	committed = true
	return nil
}

// schemaVersion возвращает версию схемы. Сначала проверяет, есть ли таблица
// schema_version: запрос к отсутствующей таблице закончился бы ошибкой, а
// ошибка у Turso закрывает поток соединения вместе с открытой транзакцией.
func schemaVersion(ctx context.Context, q versionQuerier) (int, error) {
	var exists bool
	if err := q.QueryRowContext(ctx,
		"SELECT EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'schema_version')",
	).Scan(&exists); err != nil || !exists {
		return 0, err
	}
	var version int
	err := q.QueryRowContext(ctx, "SELECT COALESCE(MAX(version), 0) FROM schema_version").Scan(&version)
	return version, err
}

// createAuthAndSeries создаёт таблицы входа по почте и серий. Базы, созданные
// до появления версий, уже содержат часть таблиц, поэтому все CREATE здесь
// с IF NOT EXISTS. Старые аккаунты с именем пользователя переносятся в новую
// таблицу users.
func createAuthAndSeries(ctx context.Context, conn *sql.Conn) error {
	var legacy bool
	if err := conn.QueryRowContext(ctx, `
		SELECT EXISTS (SELECT 1 FROM pragma_table_info('users') WHERE name = 'username')
	`).Scan(&legacy); err != nil {
		return err
	}
	if legacy {
		if _, err := conn.ExecContext(ctx, `
			ALTER TABLE users RENAME TO users_before_email;
			ALTER TABLE sessions RENAME TO sessions_before_email;
		`); err != nil {
			return err
		}
	}
	if _, err := conn.ExecContext(ctx, authTables); err != nil {
		return err
	}
	if legacy {
		if _, err := conn.ExecContext(ctx, `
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
	if _, err := conn.ExecContext(ctx, "CREATE INDEX IF NOT EXISTS sessions_expires_at ON sessions (expires_at)"); err != nil {
		return err
	}
	_, err := conn.ExecContext(ctx, seriesTables)
	return err
}

func createStatsIndexes(ctx context.Context, conn *sql.Conn) error {
	_, err := conn.ExecContext(ctx, `
		CREATE INDEX IF NOT EXISTS series_user_solved ON series (user_id, solved);
		CREATE INDEX IF NOT EXISTS answers_user_pair_stats ON answers (user_id, operation, a, b, correct, time_ms, given);
	`)
	return err
}

func createSeriesHistoryIndexes(ctx context.Context, conn *sql.Conn) error {
	_, err := conn.ExecContext(ctx, `
		CREATE INDEX IF NOT EXISTS series_user_id ON series (user_id, id);
		CREATE INDEX IF NOT EXISTS answers_series_user_time ON answers (series_id, user_id, time_ms);
	`)
	return err
}

// addProfileFields добавляет поля профиля. У ALTER TABLE нет IF NOT EXISTS,
// поэтому наличие колонок проверяем сами, как и в остальных миграциях.
func addProfileFields(ctx context.Context, conn *sql.Conn) error {
	var exists bool
	if err := conn.QueryRowContext(ctx, `
		SELECT EXISTS (SELECT 1 FROM pragma_table_info('users') WHERE name = 'nickname')
	`).Scan(&exists); err != nil || exists {
		return err
	}
	_, err := conn.ExecContext(ctx, `
		ALTER TABLE users ADD COLUMN name TEXT;
		ALTER TABLE users ADD COLUMN nickname TEXT;
		ALTER TABLE users ADD COLUMN avatar TEXT;
		CREATE UNIQUE INDEX users_nickname ON users (nickname COLLATE NOCASE);
	`)
	return err
}
