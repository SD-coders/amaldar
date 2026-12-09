package store

import (
	"context"
	"database/sql"
	"math"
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

type SeriesHistoryItem struct {
	Series
	StartedAt     int64   `json:"started_at"`
	AnswerCount   int     `json:"answer_count"`
	AverageTimeMS float64 `json:"average_time_ms"`
}

type SeriesPage struct {
	Series     []SeriesHistoryItem `json:"series"`
	NextBefore *int64              `json:"next_before"`
}

// ListSeries возвращает серии пользователя от новых к старым. Нулевой before
// запрашивает первую страницу, иначе возвращаются серии с id меньше before.
func ListSeries(ctx context.Context, db *sql.DB, userID, before int64, limit int) (SeriesPage, error) {
	maxID := int64(math.MaxInt64)
	if before > 0 {
		maxID = before - 1
	}

	rows, err := db.QueryContext(ctx, `
		SELECT s.id, s.created_at, s.solved, s.mistakes,
		       COUNT(a.series_id), COALESCE(SUM(a.time_ms), 0)
		FROM (
			SELECT id, user_id, created_at, solved, mistakes
			FROM series
			WHERE user_id = ? AND id <= ?
			ORDER BY id DESC
			LIMIT ?
		) AS s
		LEFT JOIN answers AS a ON a.series_id = s.id AND a.user_id = s.user_id
		GROUP BY s.id, s.created_at, s.solved, s.mistakes
		ORDER BY s.id DESC
	`, userID, maxID, limit+1)
	if err != nil {
		return SeriesPage{}, err
	}
	defer rows.Close()

	page := SeriesPage{Series: make([]SeriesHistoryItem, 0, limit+1)}
	for rows.Next() {
		var item SeriesHistoryItem
		var createdAt, totalTimeMS int64
		if err := rows.Scan(&item.ID, &createdAt, &item.Solved, &item.Mistakes, &item.AnswerCount, &totalTimeMS); err != nil {
			return SeriesPage{}, err
		}
		// Начало оценивается по времени сохранения и времени на примеры.
		item.StartedAt = time.Unix(createdAt, 0).UnixMilli() - totalTimeMS
		if item.AnswerCount > 0 {
			item.AverageTimeMS = float64(totalTimeMS) / float64(item.AnswerCount)
		}
		page.Series = append(page.Series, item)
	}
	if err := rows.Err(); err != nil {
		return SeriesPage{}, err
	}
	if len(page.Series) > limit {
		page.Series = page.Series[:limit]
		page.NextBefore = &page.Series[limit-1].ID
	}
	return page, nil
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
