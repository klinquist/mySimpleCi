#!/usr/bin/env npx tsx

import { render } from 'ink';
import React from 'react';
import { spawn } from 'child_process';
import { App } from '../src/ui/App.jsx';
import { Daemon } from '../src/daemon/Daemon.js';
import { ConfigManager } from '../src/config/ConfigManager.js';
import { PM2Controller } from '../src/daemon/PM2Controller.js';

const args = process.argv.slice(2);
const command = args[0];
const appName = args[1];

function getConfiguredAppNames() {
  return ConfigManager.loadApps().map(a => a.name);
}

function validateAppName(name) {
  const apps = getConfiguredAppNames();
  if (!apps.includes(name)) {
    console.error(`Error: App "${name}" not found in mySimpleCi config.`);
    console.error(`Configured apps: ${apps.join(', ') || '(none)'}`);
    process.exit(1);
  }
}

function runPm2Command(pm2Args) {
  const proc = spawn('pm2', pm2Args, { stdio: 'inherit' });
  proc.on('close', (code) => process.exit(code || 0));
  proc.on('error', (err) => {
    console.error('Error running pm2:', err.message);
    console.error('Make sure PM2 is installed: npm install -g pm2');
    process.exit(1);
  });
}

async function showLogs(appName) {
  if (appName) {
    validateAppName(appName);
    runPm2Command(['logs', appName]);
  } else {
    // Show logs for all configured apps
    const apps = getConfiguredAppNames();
    if (apps.length === 0) {
      console.log('No apps configured.');
      process.exit(0);
    }
    runPm2Command(['logs', ...apps]);
  }
}

async function stopApp(appName) {
  if (!appName) {
    console.error('Usage: mysimpleci stop <app-name>');
    process.exit(1);
  }
  validateAppName(appName);
  console.log(`Stopping ${appName}...`);
  runPm2Command(['stop', appName]);
}

async function restartApp(appName) {
  if (!appName) {
    console.error('Usage: mysimpleci restart <app-name>');
    process.exit(1);
  }
  validateAppName(appName);
  console.log(`Restarting ${appName}...`);
  runPm2Command(['restart', appName]);
}

async function startApp(appName) {
  if (!appName) {
    console.error('Usage: mysimpleci start <app-name>');
    process.exit(1);
  }
  validateAppName(appName);

  const app = ConfigManager.getAppByName(appName);
  const pm2 = new PM2Controller();
  const config = ConfigManager.loadConfig();
  const repoDir = `${config.workDir || ConfigManager.getReposDir()}/${ConfigManager.loadApps().find(a => a.name === appName)?.name}`;

  // Use the GitOperations to get the correct repo directory
  const { GitOperations } = await import('../src/daemon/GitOperations.js');
  const gitOps = new GitOperations(config.workDir || ConfigManager.getReposDir());
  const actualRepoDir = gitOps.getRepoDirByUrl(app.repoUrl);
  const scriptPath = `${actualRepoDir}/${app.scriptPath}`;

  console.log(`Starting ${appName}...`);
  try {
    await pm2.startOrRestart(appName, scriptPath, actualRepoDir, app.interpreter || 'node');
    console.log(`${appName} started.`);
  } catch (err) {
    console.error(`Error starting ${appName}:`, err.message);
    process.exit(1);
  }
}

async function showStatus() {
  const apps = ConfigManager.loadApps();
  const pm2 = new PM2Controller();

  console.log('\nmySimpleCi Status\n');

  if (apps.length === 0) {
    console.log('No apps configured. Run with --configure to add apps.\n');
    return;
  }

  const pm2Result = await pm2.getStatus();

  if (!pm2Result.connected) {
    console.log('\x1b[33mWarning: Could not connect to PM2\x1b[0m');
    console.log('Make sure PM2 is installed: npm install -g pm2\n');
  }

  console.log('Configured Apps:');
  console.log('-'.repeat(60));

  for (const app of apps) {
    const pm2Status = pm2Result.processes.find(s => s.name === app.name);
    const status = pm2Result.connected ? (pm2Status?.status || 'not running') : 'unknown';
    const statusColor = status === 'online' ? '\x1b[32m' : '\x1b[31m';

    console.log(`  ${app.name}`);
    console.log(`    Repo: ${app.repoUrl}`);
    console.log(`    Branch: ${app.branch}`);
    console.log(`    Script: ${app.scriptPath}`);
    console.log(`    Interpreter: ${app.interpreter || 'node'}`);
    console.log(`    Last SHA: ${app.lastSha?.substring(0, 7) || 'never polled'}`);
    console.log(`    PM2 Status: ${statusColor}${status}\x1b[0m`);
    console.log();
  }

  const config = ConfigManager.loadConfig();
  console.log('Settings:');
  console.log('-'.repeat(60));
  console.log(`  Poll Interval: ${config.pollIntervalMinutes || 5} minutes`);
  console.log(`  Work Directory: ${config.workDir || ConfigManager.getReposDir()}`);
  console.log(`  Token: ${config.githubToken ? 'Configured' : 'Not set'}`);
  console.log();
}

async function main() {
  if (args.includes('--help') || args.includes('-h') || command === 'help') {
    console.log(`
mySimpleCi - Simple CI/CD tool for GitHub repos with PM2

Usage:
  mysimpleci                  Run the daemon (monitors repos and restarts PM2 processes)
  mysimpleci --configure      Open the configuration UI
  mysimpleci --status         Show current status of all apps

Process Management:
  mysimpleci logs [app]       Show PM2 logs (all apps or specific app)
  mysimpleci start <app>      Start an app
  mysimpleci stop <app>       Stop an app
  mysimpleci restart <app>    Restart an app

Other:
  mysimpleci --help           Show this help message

Configuration is stored in ~/.mySimpleCi/
`);
    process.exit(0);
  }

  if (args.includes('--status') || args.includes('-s') || command === 'status') {
    await showStatus();
    process.exit(0);
  }

  if (args.includes('--configure') || args.includes('-c') || command === 'configure') {
    const { waitUntilExit } = render(
      React.createElement(App, {
        onExit: () => process.exit(0)
      })
    );
    await waitUntilExit();
    return;
  }

  if (command === 'logs') {
    await showLogs(appName);
    return;
  }

  if (command === 'stop') {
    await stopApp(appName);
    return;
  }

  if (command === 'restart') {
    await restartApp(appName);
    return;
  }

  if (command === 'start') {
    await startApp(appName);
    return;
  }

  // Default: run daemon
  const daemon = new Daemon();
  try {
    await daemon.start();
  } catch (err) {
    console.error('Error starting daemon:', err.message);
    console.error('Run with --configure to set up the tool first.');
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
