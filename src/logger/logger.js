'use strict';

function log(level, event, data = {}) {
  const entry = {
    ts: new Date().toISOString(),
    level: level.toUpperCase(),
    event,
    ...data,
  };
  const out = level === 'error' ? console.error : console.log;
  out(JSON.stringify(entry));
}

const logger = {
  info:  (event, data) => log('info',  event, data),
  warn:  (event, data) => log('warn',  event, data),
  error: (event, data) => log('error', event, data),
  debug: (event, data) => log('debug', event, data),
};

module.exports = logger;
