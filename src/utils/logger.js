const { createLogger, format, transports } = require('winston');

const logger = createLogger({
  level: 'info', // default level
  format: format.combine(
    format.colorize({ all: true }), // rich colored output
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.printf(
      ({ timestamp, level, message, ...meta }) =>
        `[${timestamp}] ${level}: ${message}${
          Object.keys(meta).length ? ' ' + JSON.stringify(meta) : ''
        }`,
    ),
  ),
  transports: [new transports.Console()],
});

module.exports = logger;
