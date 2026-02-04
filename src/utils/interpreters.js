import { execSync } from 'child_process';

export function isBunInstalled() {
  try {
    execSync('which bun', { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

export function isNodeInstalled() {
  try {
    execSync('which node', { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

export function getAvailableInterpreters() {
  const interpreters = [];

  if (isNodeInstalled()) {
    interpreters.push({ label: 'Node.js', value: 'node' });
  }

  if (isBunInstalled()) {
    interpreters.push({ label: 'Bun', value: 'bun' });
  }

  return interpreters;
}

export function getInterpreterPath(interpreter) {
  try {
    return execSync(`which ${interpreter}`, { stdio: 'pipe' }).toString().trim();
  } catch {
    return interpreter; // fallback to just the name
  }
}
