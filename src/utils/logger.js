const winston = require('winston');
const config  = require('../config');

const { combine, timestamp, printf, colorize, errors } = winston.format;

const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: ts, stack, ...meta }) => {
    const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${ts} [${level}]: ${stack || message}${extra}`;
  })
);

const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  winston.format.json()
);

const logger = winston.createLogger({
  level: config.app.isDev ? 'debug' : 'info',
  format: config.app.isProd ? prodFormat : devFormat,
  transports: [
    new winston.transports.Console({
      silent: config.app.isTest,
    }),
  ],
});

module.exports = logger;