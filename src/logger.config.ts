// src/logger.config.ts
import { createLogger, transports, format } from 'winston';

export const logger = createLogger({
  level: 'info',
  format: format.combine(format.timestamp(), format.json(), format.simple()),
  transports: [
    new transports.Console(),
    new transports.File({ filename: 'application.log' }), // Log file
  ],
});
