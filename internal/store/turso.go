package store

import (
	"context"
	"database/sql"
	"database/sql/driver"
	"errors"
	"fmt"
	"os"
	"time"

	"github.com/tursodatabase/libsql-client-go/libsql"
)

// OpenFromEnv подключается к Turso, если задана переменная AMALDAR_DB_URL.
// Иначе открывает файл из AMALDAR_DB_PATH, а без неё файл defaultPath.
func OpenFromEnv(defaultPath string) (*sql.DB, error) {
	if url := os.Getenv("AMALDAR_DB_URL"); url != "" {
		return OpenTurso(url, os.Getenv("AMALDAR_DB_TOKEN"))
	}
	path := os.Getenv("AMALDAR_DB_PATH")
	if path == "" {
		path = defaultPath
	}
	return Open(path)
}

// OpenTurso подключается к удалённой базе по адресу вида
// libsql://<база>-<организация>.turso.io. Каждый запрос идёт по HTTP.
func OpenTurso(url, token string) (*sql.DB, error) {
	var options []libsql.Option
	if token != "" {
		options = append(options, libsql.WithAuthToken(token))
	}
	connector, err := libsql.NewConnector(url, options...)
	if err != nil {
		return nil, fmt.Errorf("connect to turso: %w", err)
	}

	db := sql.OpenDB(foreignKeysConnector{connector})
	db.SetMaxOpenConns(1)
	// Соединение держит на сервере поток запросов, который истекает после
	// нескольких секунд простоя. Закрываем соединение раньше, чтобы первый
	// запрос после паузы не попал в истёкший поток.
	db.SetConnMaxIdleTime(5 * time.Second)
	if err := migrate(context.Background(), db); err != nil {
		db.Close()
		return nil, fmt.Errorf("migrate database schema: %w", err)
	}
	return db, nil
}

// foreignKeysConnector включает внешние ключи в каждом новом соединении.
// Без них не сработает ON DELETE CASCADE. Файловая база включает их
// параметром в строке подключения, а у драйвера Turso такого параметра нет.
type foreignKeysConnector struct {
	driver.Connector
}

func (c foreignKeysConnector) Connect(ctx context.Context) (driver.Conn, error) {
	conn, err := c.Connector.Connect(ctx)
	if err != nil {
		return nil, err
	}
	execer, ok := conn.(driver.ExecerContext)
	if !ok {
		conn.Close()
		return nil, errors.New("turso connection does not support ExecContext")
	}
	if _, err := execer.ExecContext(ctx, "PRAGMA foreign_keys = ON", nil); err != nil {
		conn.Close()
		return nil, fmt.Errorf("enable foreign keys: %w", err)
	}
	return conn, nil
}
