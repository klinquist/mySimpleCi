# mySimpleCi

A lightweight CI/CD tool that monitors GitHub repositories and automatically restarts PM2 processes when changes are detected.

## Features

- **GitHub Polling** - Monitors repositories for new commits using the GitHub API with ETag caching for efficiency
- **Automatic Deployments** - Pulls changes, runs `npm install`, and restarts PM2 processes
- **Multiple Apps per Repo** - Configure multiple apps from the same repository (polls once, deploys all)
- **Interpreter Choice** - Run apps with Node.js or Bun
- **Interactive Configuration** - Terminal UI for easy setup
- **PM2 Integration** - Manages processes via PM2 for reliability and monitoring

## Installation

### Global Install (Recommended)

```bash
# With npm
npm install -g mysimpleci

# Or with bun
bun install -g mysimpleci

# Then run from anywhere
mysimpleci --configure
```

### From Source

```bash
# Clone the repository
git clone https://github.com/yourusername/mySimpleCi.git
cd mySimpleCi

# Install dependencies
npm install

# Install globally from local source
npm install -g .

# Or run directly without global install
./bin/mysimpleci --configure
```

### Optional: Install PM2 globally

```bash
npm install -g pm2
```

## Quick Start

### 1. Configure mySimpleCi

```bash
mysimpleci --configure
```

This opens an interactive menu where you can:

- **Setup GitHub Token** - Create a fine-grained personal access token with `Contents: Read-only` permission
- **Setup Working Directory** - Where repositories will be cloned (default: `~/.mySimpleCi/repos`)
- **Manage Apps** - Add, edit, or delete monitored applications
- **Settings** - Configure poll interval (1-60 minutes)

### 2. Add an App

In the configuration UI, go to **Manage Apps** → **Add New App** and provide:

- **App Name** - Unique identifier (e.g., `my-api`)
- **Repository URL** - GitHub repo URL (e.g., `https://github.com/user/repo`)
- **Branch** - Branch to monitor (default: `main`)
- **Script Path** - Entry point relative to repo root (e.g., `src/index.js`)
- **Interpreter** - `Node.js` or `Bun` (if installed)

### 3. Start the Daemon

```bash
# Run in foreground
mysimpleci

# Or start as a PM2 daemon (recommended)
# Use the Exit menu in --configure to start under PM2
```

### 4. Check Status

```bash
mysimpleci --status
```

## Usage

```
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
```

## Configuration Files

All configuration is stored in `~/.mySimpleCi/`:

### config.json
```json
{
  "githubToken": "github_pat_xxxxx",
  "workDir": "/path/to/repos",
  "pollIntervalMinutes": 5
}
```

### apps.json
```json
[
  {
    "name": "my-api",
    "repoUrl": "https://github.com/user/my-api",
    "branch": "main",
    "scriptPath": "src/index.js",
    "interpreter": "node",
    "lastSha": "abc123..."
  }
]
```

## GitHub Token Setup

1. Go to https://github.com/settings/tokens?type=beta
2. Click **Generate new token**
3. Set a name and expiration
4. Under **Repository access**, select the repos to monitor
5. Under **Permissions** → **Repository permissions**, set **Contents** to **Read-only**
6. Generate and copy the token

This single permission allows both reading commit information and cloning/pulling private repositories.

## How It Works

1. **Poll** - Checks GitHub API for new commits on configured branches (uses ETags to minimize API calls)
2. **Detect** - Compares latest commit SHA with stored value
3. **Deploy** - On change:
   - Clones (first run) or pulls the repository
   - Runs `npm install` if `package.json` exists
   - Starts or restarts the PM2 process
4. **Repeat** - Waits for configured interval and polls again

Multiple apps sharing the same repository and branch are handled efficiently - the repo is polled, cloned, and npm-installed only once.

## Running as a Service

The recommended way to run mySimpleCi is as a PM2 daemon:

1. Run `./bin/cli.js --configure`
2. Configure your apps
3. Select **Exit**
4. Choose **Start mySimpleCi as daemon**

This registers mySimpleCi itself with PM2, so it:
- Starts automatically on boot (with `pm2 startup`)
- Restarts if it crashes
- Can be monitored with `pm2 list` and `pm2 logs mySimpleCi`

## Bun Support

If [Bun](https://bun.sh) is installed:
- Individual apps can use Bun as their interpreter
- mySimpleCi itself will run under Bun for better performance

## Logs

Daemon logs are written to `~/.mySimpleCi/daemon.log`

View live logs:
```bash
tail -f ~/.mySimpleCi/daemon.log
```

Or via PM2:
```bash
pm2 logs mySimpleCi
```

## License

ISC
