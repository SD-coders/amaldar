package api

import (
	"database/sql"
	"encoding/json"
	"io"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"

	"amaldar/internal/store"
)

type seriesAnswer struct {
	Operation string          `json:"operation"`
	A         *int            `json:"a"`
	B         *int            `json:"b"`
	Given     json.RawMessage `json:"given"`
	TimeMS    *int            `json:"time_ms"`
}

func (input seriesAnswer) validate() (store.Answer, bool) {
	var given *int
	if input.A == nil || input.B == nil || input.TimeMS == nil ||
		json.Unmarshal(input.Given, &given) != nil {
		return store.Answer{}, false
	}
	a, b, timeMS := *input.A, *input.B, *input.TimeMS
	if a < 0 || a > 999 || b < 0 || b > 999 ||
		(given != nil && (*given < 0 || *given > 999)) || timeMS < 0 || timeMS > 10000 {
		return store.Answer{}, false
	}

	var expected int
	switch input.Operation {
	case "add":
		expected = a + b
	case "subtract":
		if a < b {
			return store.Answer{}, false
		}
		expected = a - b
	case "multiply":
		expected = a * b
	case "divide":
		if b == 0 || a%b != 0 {
			return store.Answer{}, false
		}
		expected = a / b
	default:
		return store.Answer{}, false
	}

	return store.Answer{
		Operation: input.Operation,
		A:         a,
		B:         b,
		Given:     given,
		Correct:   given != nil && *given == expected,
		TimeMS:    timeMS,
	}, true
}

func createSeries(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.ContentType() != "application/json" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid_request"})
			return
		}

		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 64*1024)
		decoder := json.NewDecoder(c.Request.Body)
		var input struct {
			Answers []seriesAnswer `json:"answers"`
		}
		if err := decoder.Decode(&input); err != nil || len(input.Answers) < 1 ||
			len(input.Answers) > 500 || decoder.Decode(new(json.RawMessage)) != io.EOF {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid_request"})
			return
		}

		answers := make([]store.Answer, 0, len(input.Answers))
		for _, entry := range input.Answers {
			answer, ok := entry.validate()
			if !ok {
				c.JSON(http.StatusBadRequest, gin.H{"error": "invalid_request"})
				return
			}
			answers = append(answers, answer)
		}

		user := c.MustGet("user").(store.User)
		series, err := store.CreateSeries(c.Request.Context(), db, user.ID, answers)
		if err != nil {
			log.Printf("create series: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "internal_error"})
			return
		}
		c.JSON(http.StatusCreated, series)
	}
}
