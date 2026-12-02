package log

import (
	"os"

	"github.com/rs/zerolog"
)

type Log struct {
	log zerolog.Logger
}

func New() *Log {
	return &Log{
		log: zerolog.New(os.Stdout).With().Timestamp().Logger(),
	}
}

// Close is a shutdown hook; stdout is process-owned and is not closed here.
func (l *Log) Close() {}

func (l *Log) Error() *zerolog.Event {
	return l.log.Error()
}
