package store

import (
	"context"
	"database/sql"
	"time"
)

type TrainingMetrics struct {
	Attempts      int64   `json:"attempts"`
	Correct       int64   `json:"correct"`
	AverageTimeMS float64 `json:"average_time_ms"`
}

type TrainingOperation struct {
	Operation string `json:"operation"`
	TrainingMetrics
}

type TrainingSkill struct {
	Operation string `json:"operation"`
	A         int    `json:"a"`
	B         int    `json:"b"`
	TrainingMetrics
	LastWrong bool  `json:"last_wrong"`
	LastAt    int64 `json:"last_at"`
}

type TrainingProfile struct {
	Operations []TrainingOperation `json:"operations"`
	Skills     []TrainingSkill     `json:"skills"`
}

// Операции считаются по исходным ответам, навыки объединяют разные формы
// одного примера. Деление переводится в пару «делитель и частное».
// Для выбора последнего ответа сравниваем сначала время, затем id внутри
// одной секунды. Поля фиксированной ширины сохраняют порядок чисел в MAX.
// Последний символ хранит признак ошибки из той же строки.
const trainingProfileQuery = `
	WITH pairs AS (
		SELECT ` + answerPairColumns + `, MAX(created_at) AS last_at,
		       MAX(printf('%020d:%020d:%d', created_at, id, correct = 0 OR given IS NULL)) AS last_answer
		FROM answers
		WHERE user_id = ?
		GROUP BY operation, a, b
	),
	` + operationTotalsCTE + `,
	skill_forms AS (
		SELECT CASE WHEN operation = 'divide' THEN 'multiply' ELSE operation END AS skill_operation,
		       CASE operation
		           WHEN 'divide' THEN MIN(b, a / b)
		           WHEN 'subtract' THEN a
		           ELSE MIN(a, b)
		       END AS skill_a,
		       CASE operation
		           WHEN 'divide' THEN MAX(b, a / b)
		           WHEN 'subtract' THEN b
		           ELSE MAX(a, b)
		       END AS skill_b,
		       attempts, correct, total_time_ms, last_at, last_answer
		FROM pairs
	),
	skills AS (
		SELECT skill_operation AS operation, skill_a AS a, skill_b AS b,
		       SUM(attempts) AS attempts, SUM(correct) AS correct,
		       SUM(total_time_ms) AS total_time_ms, MAX(last_at) AS last_at, MAX(last_answer) AS last_answer
		FROM skill_forms
		GROUP BY skill_operation, skill_a, skill_b
	),
	weak AS (
		SELECT * FROM skills
		WHERE correct < attempts OR total_time_ms >= 5000 * attempts
		ORDER BY 1.0 * correct / attempts, 1.0 * total_time_ms / attempts DESC,
		         last_at DESC, operation, a, b
		LIMIT 100
	),
	recent AS (
		SELECT * FROM skills
		WHERE last_at >= ?
		ORDER BY last_at DESC, operation, a, b
		LIMIT 100
	),
	selected_skills AS (
		SELECT * FROM weak
		UNION
		SELECT * FROM recent
	)
	SELECT 0 AS kind, operation, 0 AS a, 0 AS b, attempts, correct, total_time_ms, 0 AS last_at, 0 AS last_wrong
	FROM operations
	UNION ALL
	SELECT 1, operation, a, b, attempts, correct, total_time_ms, last_at,
	       substr(last_answer, -1) = '1'
	FROM selected_skills
	ORDER BY kind, last_at DESC, operation, a, b
`

// UserTrainingProfile возвращает сводку для адаптивного выбора задач.
func UserTrainingProfile(ctx context.Context, db *sql.DB, userID int64) (TrainingProfile, error) {
	const recentWindow = 7 * 24 * time.Hour
	rows, err := db.QueryContext(ctx, trainingProfileQuery, userID, time.Now().Add(-recentWindow).Unix())
	if err != nil {
		return TrainingProfile{}, err
	}
	defer rows.Close()

	profile := TrainingProfile{
		Operations: []TrainingOperation{},
		Skills:     []TrainingSkill{},
	}
	for rows.Next() {
		var kind int
		var skill TrainingSkill
		var totalTimeMS int64
		if err := rows.Scan(&kind, &skill.Operation, &skill.A, &skill.B,
			&skill.Attempts, &skill.Correct, &totalTimeMS, &skill.LastAt, &skill.LastWrong); err != nil {
			return TrainingProfile{}, err
		}
		skill.AverageTimeMS = float64(totalTimeMS) / float64(skill.Attempts)
		if kind == 0 {
			profile.Operations = append(profile.Operations, TrainingOperation{
				Operation: skill.Operation, TrainingMetrics: skill.TrainingMetrics,
			})
		} else {
			profile.Skills = append(profile.Skills, skill)
		}
	}
	if err := rows.Err(); err != nil {
		return TrainingProfile{}, err
	}
	return profile, nil
}
