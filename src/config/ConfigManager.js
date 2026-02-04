import fs from 'fs';
import path from 'path';
import os from 'os';

const CONFIG_DIR = path.join(os.homedir(), '.mySimpleCi');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');
const APPS_FILE = path.join(CONFIG_DIR, 'apps.json');
const REPOS_DIR = path.join(CONFIG_DIR, 'repos');

function ensureConfigDir() {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
  if (!fs.existsSync(REPOS_DIR)) {
    fs.mkdirSync(REPOS_DIR, { recursive: true });
  }
}

function readJson(filePath, defaultValue) {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    // Return default on error
  }
  return defaultValue;
}

function writeJson(filePath, data) {
  ensureConfigDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

export const ConfigManager = {
  getConfigDir() {
    return CONFIG_DIR;
  },

  getReposDir() {
    ensureConfigDir();
    return REPOS_DIR;
  },

  loadConfig() {
    ensureConfigDir();
    return readJson(CONFIG_FILE, {
      githubToken: '',
      workDir: REPOS_DIR,
      pollIntervalMinutes: 5
    });
  },

  saveConfig(config) {
    writeJson(CONFIG_FILE, config);
  },

  loadApps() {
    ensureConfigDir();
    return readJson(APPS_FILE, []);
  },

  saveApps(apps) {
    writeJson(APPS_FILE, apps);
  },

  addApp(app) {
    const apps = this.loadApps();
    apps.push(app);
    this.saveApps(apps);
  },

  updateApp(name, updates) {
    const apps = this.loadApps();
    const index = apps.findIndex(a => a.name === name);
    if (index !== -1) {
      apps[index] = { ...apps[index], ...updates };
      this.saveApps(apps);
    }
  },

  deleteApp(name) {
    const apps = this.loadApps();
    const filtered = apps.filter(a => a.name !== name);
    this.saveApps(filtered);
  },

  getAppByName(name) {
    const apps = this.loadApps();
    return apps.find(a => a.name === name);
  },

  async validateWorkDir(dirPath) {
    try {
      await fs.promises.access(dirPath, fs.constants.W_OK);
      return { valid: true };
    } catch (err) {
      return { valid: false, error: err.message };
    }
  }
};
