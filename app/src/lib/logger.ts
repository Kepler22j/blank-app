import pino from 'pino';

// Structured logging. Set LOG_LEVEL=debug for verbose local dev.
export const logger = pino({ level: process.env.LOG_LEVEL ?? 'info' });
