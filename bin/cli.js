#!/usr/bin/env npx tsx

import { render } from 'ink';
import React from 'react';
import { App } from '../src/ui/App.jsx';
import { Daemon } from '../src/daemon/Daemon.js';
import { ConfigManager } from '../src/config/ConfigManager.js';
import { PM2Controller } from '../src/daemon/PM2Controller.js';

const args = process.argv.slice(2);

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
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
mySimpleCi - Simple CI/CD tool for GitHub repos with PM2

Usage:
  mysimpleci              Run the daemon (monitors repos and restarts PM2 processes)
  mysimpleci --configure  Open the configuration UI
  mysimpleci --status     Show current status of all apps
  mysimpleci --help       Show this help message

Configuration is stored in ~/.mySimpleCi/
`);
    process.exit(0);
  }

  if (args.includes('--status') || args.includes('-s')) {
    await showStatus();
    process.exit(0);
  }

  if (args.includes('--configure') || args.includes('-c')) {
    const { waitUntilExit } = render(
      React.createElement(App, {
        onExit: () => process.exit(0)
      })
    );
    await waitUntilExit();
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
