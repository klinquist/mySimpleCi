import { ConfigManager } from '../config/ConfigManager.js';
import { GitHubPoller } from './GitHubPoller.js';
import { GitOperations } from './GitOperations.js';
import { PM2Controller } from './PM2Controller.js';
import { logger } from '../utils/logger.js';
import path from 'path';

function log(message) {
  const timestamp = new Date().toLocaleTimeString();
  console.log(`[${timestamp}] ${message}`);
}

export class Daemon {
  constructor() {
    this.poller = null;
    this.gitOps = null;
    this.pm2 = new PM2Controller();
    this.intervalId = null;
    this.isRunning = false;
  }

  async init() {
    const config = ConfigManager.loadConfig();

    if (!config.githubToken) {
      throw new Error('GitHub token not configured. Run with --configure first.');
    }

    this.poller = new GitHubPoller(config.githubToken);
    this.gitOps = new GitOperations(config.workDir || ConfigManager.getReposDir());
    this.pollInterval = (config.pollIntervalMinutes || 5) * 60 * 1000;

    logger.info('Daemon initialized');
  }

  async poll() {
    logger.info('Starting poll cycle');
    const apps = ConfigManager.loadApps();

    if (apps.length === 0) {
      log('No apps configured');
      logger.info('No apps configured');
      return;
    }

    // Group apps by repo+branch to avoid polling the same repo multiple times
    const repoGroups = new Map();
    for (const app of apps) {
      const key = `${app.repoUrl}#${app.branch || 'main'}`;
      if (!repoGroups.has(key)) {
        repoGroups.set(key, []);
      }
      repoGroups.get(key).push(app);
    }

    log(`Polling ${apps.length} app(s) across ${repoGroups.size} repo(s)...`);

    for (const [repoKey, repoApps] of repoGroups) {
      const firstApp = repoApps[0];
      const repoUrl = firstApp.repoUrl;
      const branch = firstApp.branch || 'main';
      const appNames = repoApps.map(a => a.name).join(', ');

      try {
        log(`Checking ${repoUrl}...`);
        const { hasUpdates, newSha } = await this.poller.checkForUpdates(firstApp);

        if (hasUpdates) {
          const isFirstRun = !firstApp.lastSha;
          log(`[${appNames}] ${isFirstRun ? 'First run' : 'New commit: ' + newSha.substring(0, 7)}`);

          // Clone or pull the repo ONCE for all apps sharing it
          log(`${isFirstRun ? 'Cloning' : 'Pulling'} repository...`);
          const repoDir = await this.gitOps.cloneOrPullRepo(repoUrl, branch);

          // Run npm install ONCE
          log(`Running npm install...`);
          await this.gitOps.npmInstallInDir(repoDir);

          // Start/restart PM2 for each app
          for (const app of repoApps) {
            const scriptPath = path.join(repoDir, app.scriptPath);
            const isAppFirstRun = !app.lastSha;
            const interpreter = app.interpreter || 'node';
            log(`[${app.name}] ${isAppFirstRun ? 'Starting' : 'Restarting'} PM2 process (${interpreter})...`);
            await this.pm2.startOrRestart(app.name, scriptPath, repoDir, interpreter);
            ConfigManager.updateApp(app.name, { lastSha: newSha });
            log(`[${app.name}] Done!`);
          }
        } else {
          log(`[${appNames}] No changes`);
        }
      } catch (err) {
        log(`[${appNames}] Error: ${err.message}`);
        logger.error(`[${repoKey}] Error: ${err.message}`);
      }
    }

    logger.info('Poll cycle complete');
  }

  async start() {
    if (this.isRunning) {
      logger.warn('Daemon is already running');
      return;
    }

    await this.init();
    this.isRunning = true;

    logger.info(`Daemon started, polling every ${this.pollInterval / 60000} minutes`);
    console.log('');
    console.log('mySimpleCi daemon started');
    console.log(`  Poll interval: ${this.pollInterval / 60000} minutes`);
    console.log(`  Log file: ${ConfigManager.getConfigDir()}/daemon.log`);
    console.log('');

    // Initial poll
    await this.poll();

    // Schedule subsequent polls
    this.intervalId = setInterval(() => {
      this.poll().catch(err => {
        logger.error(`Poll error: ${err.message}`);
      });
    }, this.pollInterval);

    // Handle graceful shutdown
    const shutdown = async () => {
      logger.info('Shutdown signal received');
      console.log('\nShutting down...');
      this.stop();
      process.exit(0);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    logger.info('Daemon stopped');
  }
}
