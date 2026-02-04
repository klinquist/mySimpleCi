import pm2 from 'pm2';
import { logger } from '../utils/logger.js';
import { getInterpreterPath } from '../utils/interpreters.js';

function connectPM2() {
  return new Promise((resolve, reject) => {
    pm2.connect((err) => {
      if (err) {
        const error = new Error(`Failed to connect to PM2. Is PM2 installed globally? Try: npm install -g pm2\nOriginal error: ${err.message}`);
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

function disconnectPM2() {
  pm2.disconnect();
}

function listProcesses() {
  return new Promise((resolve, reject) => {
    pm2.list((err, list) => {
      if (err) reject(err);
      else resolve(list);
    });
  });
}

function startProcess(options) {
  return new Promise((resolve, reject) => {
    pm2.start(options, (err, proc) => {
      if (err) reject(err);
      else resolve(proc);
    });
  });
}

function restartProcess(name) {
  return new Promise((resolve, reject) => {
    pm2.restart(name, (err, proc) => {
      if (err) reject(err);
      else resolve(proc);
    });
  });
}

function deleteProcess(name) {
  return new Promise((resolve, reject) => {
    pm2.delete(name, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

export class PM2Controller {
  async startOrRestart(name, script, cwd, interpreter = 'node') {
    try {
      await connectPM2();

      const processes = await listProcesses();
      const existing = processes.find(p => p.name === name);

      if (existing) {
        logger.info(`[${name}] Restarting PM2 process`);
        await restartProcess(name);
      } else {
        const interpreterPath = getInterpreterPath(interpreter);
        logger.info(`[${name}] Starting new PM2 process: ${script} (interpreter: ${interpreter})`);
        await startProcess({
          name,
          script,
          cwd,
          interpreter: interpreterPath,
          autorestart: true
        });
      }

      logger.info(`[${name}] PM2 process running`);
    } finally {
      disconnectPM2();
    }
  }

  async stop(name) {
    try {
      await connectPM2();
      await deleteProcess(name);
      logger.info(`[${name}] PM2 process stopped`);
    } catch (err) {
      if (!err.message?.includes('not found')) {
        throw err;
      }
    } finally {
      disconnectPM2();
    }
  }

  async getStatus() {
    try {
      await connectPM2();
      const processes = await listProcesses();
      return {
        connected: true,
        processes: processes.map(p => ({
          name: p.name,
          status: p.pm2_env?.status || 'unknown',
          pid: p.pid,
          memory: p.monit?.memory,
          cpu: p.monit?.cpu,
          uptime: p.pm2_env?.pm_uptime
        }))
      };
    } catch (err) {
      logger.error(`PM2 getStatus error: ${err.message}`);
      return { connected: false, processes: [], error: err.message };
    } finally {
      disconnectPM2();
    }
  }

  async isRunning(name) {
    try {
      await connectPM2();
      const processes = await listProcesses();
      const proc = processes.find(p => p.name === name);
      return proc?.pm2_env?.status === 'online';
    } finally {
      disconnectPM2();
    }
  }
}
