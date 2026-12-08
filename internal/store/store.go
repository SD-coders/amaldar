// Package store хранит ответы в SQLite и считает статистику.
package store

import (
	"database/sql"

	_ "modernc.org/sqlite"
)

// Open открывает базу по указанному пути.
func Open(path string) (*sql.DB, error) {
	// TODO: создать таблицы
	return sql.Open("sqlite", path)
}
