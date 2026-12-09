package store

import (
	"context"
	"database/sql"
	"time"
)

const seriesTables = `
	CREATE TABLE IF NOT EXISTS series (
		id INTEGER PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		created_at INTEGER NOT NULL,
		solved INTEGER NOT NULL,
		mistakes INTEGER NOT NULL
	);
	CREATE TABLE IF NOT EXISTS answers (
		id INTEGER PRIMARY KEY,
		series_id INTEGER NOT NULL REFERENCES series(id) ON DELETE CASCADE,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		operation TEXT NOT NULL CHECK (operation IN ('add', 'subtract', 'multiply', 'divide')),
		a INTEGER NOT NULL,
		b INTEGER NOT NULL,
		given INTEGER,
		correct INTEGER NOT NULL,
		time_ms INTEGER NOT NULL,
		created_at INTEGER NOT NULL
	);
	CREATE INDEX IF NOT EXISTS answers_user_created ON answers (user_id, created_at);
`

type Answer struct {
	Operation string
	A         int
	B         int
	Given     *int
	Correct   bool
	TimeMS    int
}

type Series struct {
	ID       int64 `json:"id"`
	Solved   int   `json:"solved"`
	Mistakes int   `json:"mistakes"`
}

// CreateSeries сохраняет серию и её ответы в одной транзакции.
func CreateSeries(ctx context.Context, db *sql.DB, userID int64, answers []Answer) (Series, error) {
	var series Series
	for _, answer := range answers {
		if answer.Correct {
			series.Solved++
		}
	}
	series.Mistakes = len(answers) - series.Solved
	createdAt := time.Now().Unix()

	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return Series{}, err
	}
	defer tx.Rollback()

	err = tx.QueryRowContext(ctx, `
		INSERT INTO series (user_id, created_at, solved, mistakes)
		VALUES (?, ?, ?, ?) RETURNING id
	`, userID, createdAt, series.Solved, series.Mistakes).Scan(&series.ID)
	if err != nil {
		return Series{}, err
	}

	insertAnswer, err := tx.PrepareContext(ctx, `
		INSERT INTO answers (series_id, user_id, operation, a, b, given, correct, time_ms, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
	`)
	if err != nil {
		return Series{}, err
	}
	defer insertAnswer.Close()

	for _, answer := range answers {
		if _, err := insertAnswer.ExecContext(ctx, series.ID, userID, answer.Operation,
			answer.A, answer.B, answer.Given, answer.Correct, answer.TimeMS, createdAt); err != nil {
			return Series{}, err
		}
	}
	if err := tx.Commit(); err != nil {
		return Series{}, err
	}
	return series, nil
}
