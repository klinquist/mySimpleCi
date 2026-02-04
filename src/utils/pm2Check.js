import { execSync, spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { isBunInstalled } from './interpreters.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../..');

export function isPm2GloballyInstalled() {
  try {
    execSync('which pm2', { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

export function installPm2Globally() {
  return new Promise((resolve, reject) => {
    const proc = spawn('npm', ['install', '-g', 'pm2'], {
      stdio: 'inherit'
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`npm install -g pm2 exited with code ${code}`));
      }
    });

    proc.on('error', reject);
  });
}

export function isMySimpleCiRunningInPm2() {
  try {
    const result = execSync('pm2 jlist', { stdio: 'pipe' }).toString();
    const processes = JSON.parse(result);
    return processes.some(p => p.name === 'mySimpleCi');
  } catch {
    return false;
  }
}

export function getMySimpleCiInterpreter() {
  // Prefer bun if installed, otherwise use tsx
  if (isBunInstalled()) {
    return { interpreter: 'bun', name: 'Bun' };
  }
  return { interpreter: path.join(projectRoot, 'node_modules/.bin/tsx'), name: 'Node.js (tsx)' };
}

export function startMySimpleCiInPm2() {
  return new Promise((resolve, reject) => {
    const cliPath = path.join(projectRoot, 'bin/cli.js');
    const { interpreter } = getMySimpleCiInterpreter();

    const proc = spawn('pm2', [
      'start', cliPath,
      '--name', 'mySimpleCi',
      '--interpreter', interpreter,
      '--cwd', projectRoot
    ], {
      stdio: 'inherit',
      cwd: projectRoot
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`pm2 start exited with code ${code}`));
      }
    });

    proc.on('error', reject);
  });
}

export function restartMySimpleCiInPm2() {
  return new Promise((resolve, reject) => {
    const proc = spawn('pm2', ['restart', 'mySimpleCi'], {
      stdio: 'inherit'
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`pm2 restart exited with code ${code}`));
      }
    });

    proc.on('error', reject);
  });
}

export function stopMySimpleCiInPm2() {
  return new Promise((resolve, reject) => {
    const proc = spawn('pm2', ['stop', 'mySimpleCi'], {
      stdio: 'pipe'
    });

    proc.on('close', (code) => {
      // Ignore errors - might not be running
      resolve();
    });

    proc.on('error', () => resolve());
  });
}
