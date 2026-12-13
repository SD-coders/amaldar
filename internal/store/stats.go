package store

import (
	"context"
	"database/sql"
)

type AnswerStats struct {
	Attempts      int64   `json:"attempts"`
	Correct       int64   `json:"correct"`
	Accuracy      float64 `json:"accuracy"`
	AverageTimeMS float64 `json:"average_time_ms"`
}

type StatsTotals struct {
	AnswerStats
	Record int64 `json:"record"`
}

type OperationStats struct {
	Operation string `json:"operation"`
	AnswerStats
}

type PairStats struct {
	Operation string `json:"operation"`
	A         int    `json:"a"`
	B         int    `json:"b"`
	AnswerStats
}

type Stats struct {
	Totals         StatsTotals      `json:"totals"`
	Operations     []OperationStats `json:"operations"`
	WeakPairs      []PairStats      `json:"weak_pairs"`
	Multiplication []PairStats      `json:"multiplication"`
}

const answerPairColumns = `operation, a, b, COUNT(*) AS attempts,
		       SUM(CASE WHEN given IS NOT NULL AND correct = 1 THEN 1 ELSE 0 END) AS correct,
		       SUM(time_ms) AS total_time_ms`

// Суммы времени и попыток сохраняют правильные веса при объединении пар.
const operationTotalsCTE = `
	operations AS (
		SELECT operation, SUM(attempts) AS attempts, SUM(correct) AS correct,
		       SUM(total_time_ms) AS total_time_ms
		FROM pairs
		GROUP BY operation
	)`

// userStatsQuery возвращает агрегаты одним запросом к базе, включая Turso.
const userStatsQuery = `
	WITH pairs AS (
		SELECT ` + answerPairColumns + `
		FROM answers
		WHERE user_id = ?
		GROUP BY operation, a, b
	),
	` + operationTotalsCTE + `,
	weak_pairs AS (
		SELECT *, 1.0 * correct / attempts AS accuracy, 1.0 * total_time_ms / attempts AS average_time_ms
		FROM pairs
		WHERE attempts >= 3 AND (correct < attempts OR total_time_ms >= 5000 * attempts)
		ORDER BY accuracy, average_time_ms DESC, operation, a, b
		LIMIT 5
	),
	results AS (
		SELECT 'totals' AS kind, '' AS operation, 0 AS a, 0 AS b,
		       COALESCE(SUM(attempts), 0) AS attempts, COALESCE(SUM(correct), 0) AS correct,
		       COALESCE(SUM(total_time_ms), 0) AS total_time_ms,
		       (SELECT COALESCE(MAX(solved), 0) FROM series WHERE user_id = ?) AS record,
		       NULL AS weak_accuracy, NULL AS weak_time
		FROM operations
		UNION ALL
		SELECT 'operation', operation, 0, 0, attempts, correct, total_time_ms, 0, NULL, NULL FROM operations
		UNION ALL
		SELECT 'weak', operation, a, b, attempts, correct, total_time_ms, 0, accuracy, average_time_ms FROM weak_pairs
		UNION ALL
		SELECT 'multiply', operation, a, b, attempts, correct, total_time_ms, 0, NULL, NULL
		FROM pairs
		WHERE operation = 'multiply' AND a BETWEEN 1 AND 10 AND b BETWEEN 1 AND 10
	)
	SELECT kind, operation, a, b, attempts, correct, total_time_ms, record
	FROM results
	ORDER BY kind, weak_accuracy, weak_time DESC, operation, a, b
`

// UserStats считает статистику по всем сохранённым ответам пользователя.
func UserStats(ctx context.Context, db *sql.DB, userID int64) (Stats, error) {
	const tableSize = 10
	stats := Stats{
		Operations:     []OperationStats{},
		WeakPairs:      []PairStats{},
		Multiplication: []PairStats{},
	}
	operations := make(map[string]AnswerStats, 4)
	var multiplication [tableSize][tableSize]AnswerStats

	rows, err := db.QueryContext(ctx, userStatsQuery, userID, userID)
	if err != nil {
		return Stats{}, err
	}
	defer rows.Close()
	for rows.Next() {
		var kind string
		var pair PairStats
		var totalTimeMS, record int64
		if err := rows.Scan(&kind, &pair.Operation, &pair.A, &pair.B, &pair.Attempts, &pair.Correct, &totalTimeMS, &record); err != nil {
			return Stats{}, err
		}
		if pair.Attempts > 0 {
			pair.Accuracy = float64(pair.Correct) / float64(pair.Attempts)
			pair.AverageTimeMS = float64(totalTimeMS) / float64(pair.Attempts)
		}
		switch kind {
		case "totals":
			stats.Totals = StatsTotals{AnswerStats: pair.AnswerStats, Record: record}
		case "operation":
			operations[pair.Operation] = pair.AnswerStats
		case "weak":
			stats.WeakPairs = append(stats.WeakPairs, pair)
		case "multiply":
			multiplication[pair.A-1][pair.B-1] = pair.AnswerStats
		}
	}
	if err := rows.Err(); err != nil {
		return Stats{}, err
	}
	if stats.Totals.Attempts == 0 {
		return stats, nil
	}

	for _, operation := range [...]string{"add", "subtract", "multiply", "divide"} {
		stats.Operations = append(stats.Operations, OperationStats{Operation: operation, AnswerStats: operations[operation]})
	}
	stats.Multiplication = make([]PairStats, 0, tableSize*tableSize)
	for a, row := range multiplication {
		for b, metrics := range row {
			stats.Multiplication = append(stats.Multiplication, PairStats{
				Operation: "multiply", A: a + 1, B: b + 1, AnswerStats: metrics,
			})
		}
	}
	return stats, nil
}
