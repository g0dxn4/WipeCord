import pino from 'pino';

export const logger = pino({
  name: 'wipecord',
  level: process.env['WIPECORD_LOG_LEVEL'] ?? 'info',
  redact: {
    paths: ['authorization', 'token', 'req.headers.authorization'],
    censor: '[REDACTED]',
  },
  transport:
    process.env['NODE_ENV'] !== 'production'
      ? { target: 'pino/file', options: { destination: 2 } }
      : undefined,
});

export function createLogger(name: string) {
  return logger.child({ module: name });
}
