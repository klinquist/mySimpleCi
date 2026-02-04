import fs from 'fs';
import path from 'path';
import os from 'os';

const CONFIG_DIR = path.join(os.homedir(), '.mySimpleCi');
const LOG_FILE = path.join(CONFIG_DIR, 'daemon.log');

function ensureConfigDir() {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

function formatTimestamp() {
  return new Date().toISOString();
}

function writeLog(level, message) {
  ensureConfigDir();
  const line = `[${formatTimestamp()}] [${level}] ${message}\n`;
  fs.appendFileSync(LOG_FILE, line);
}

export const logger = {
  info(message) {
    writeLog('INFO', message);
  },
  error(message) {
    writeLog('ERROR', message);
  },
  warn(message) {
    writeLog('WARN', message);
  },
  debug(message) {
    writeLog('DEBUG', message);
  }
};

export function getLogPath() {
  return LOG_FILE;
}
