type Level = 'debug' | 'info' | 'warn' | 'error';
type ConfiguredLevel = Level | 'silent';

const ORDER: Record<ConfiguredLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 100,
};

const LABEL: Record<Level, string> = {
  debug: 'DEBUG',
  info: 'INFO ',
  warn: 'WARN ',
  error: 'ERROR',
};

export type LogMeta = Record<string, unknown>;

export interface Logger {
  debug(message: string, meta?: LogMeta): void;
  info(message: string, meta?: LogMeta): void;
  warn(message: string, meta?: LogMeta): void;
  error(message: string, meta?: LogMeta): void;
}

function formatMeta(meta?: LogMeta): string {
  if (!meta) return '';
  const parts = Object.entries(meta)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}=${typeof value === 'string' ? value : JSON.stringify(value)}`);
  return parts.length ? ` | ${parts.join(' ')}` : '';
}

export function createLogger(level: ConfiguredLevel = 'info', scope = 'api'): Logger {
  const write = (lvl: Level, message: string, meta?: LogMeta) => {
    if (ORDER[lvl] < ORDER[level]) return;
    const line = `[${new Date().toISOString()}] ${LABEL[lvl]} [${scope}] ${message}${formatMeta(meta)}`;
    if (lvl === 'error') console.error(line);
    else if (lvl === 'warn') console.warn(line);
    else console.log(line);
  };

  return {
    debug: (message, meta) => write('debug', message, meta),
    info: (message, meta) => write('info', message, meta),
    warn: (message, meta) => write('warn', message, meta),
    error: (message, meta) => write('error', message, meta),
  };
}
