import simpleGit from 'simple-git';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { logger } from '../utils/logger.js';

export class GitOperations {
  constructor(workDir) {
    this.workDir = workDir;
  }

  // Convert repo URL to a safe directory name
  repoUrlToDir(repoUrl) {
    // Extract owner/repo from URL: https://github.com/owner/repo or git@github.com:owner/repo
    const match = repoUrl.match(/github\.com[/:]([^/]+)\/([^/.]+)/);
    if (match) {
      return `${match[1]}_${match[2]}`;
    }
    // Fallback: sanitize the URL
    return repoUrl.replace(/[^a-zA-Z0-9]/g, '_');
  }

  getRepoDirByUrl(repoUrl) {
    return path.join(this.workDir, this.repoUrlToDir(repoUrl));
  }

  async cloneRepo(repoUrl, branch = 'main') {
    const targetDir = this.getRepoDirByUrl(repoUrl);
    logger.info(`Cloning ${repoUrl} to ${targetDir}`);

    const git = simpleGit();
    await git.clone(repoUrl, targetDir, ['--branch', branch]);

    logger.info(`Clone complete`);
    return targetDir;
  }

  async pullRepo(repoUrl, branch = 'main') {
    const targetDir = this.getRepoDirByUrl(repoUrl);
    logger.info(`Pulling latest changes for branch ${branch}`);

    const git = simpleGit(targetDir);
    await git.checkout(branch);
    await git.pull('origin', branch);

    logger.info(`Pull complete`);
    return targetDir;
  }

  async cloneOrPullRepo(repoUrl, branch = 'main') {
    const targetDir = this.getRepoDirByUrl(repoUrl);

    if (fs.existsSync(path.join(targetDir, '.git'))) {
      await this.pullRepo(repoUrl, branch);
    } else {
      // Clean up if directory exists but isn't a git repo
      if (fs.existsSync(targetDir)) {
        fs.rmSync(targetDir, { recursive: true });
      }
      await this.cloneRepo(repoUrl, branch);
    }

    return targetDir;
  }

  async npmInstallInDir(targetDir) {
    const packageJson = path.join(targetDir, 'package.json');

    if (!fs.existsSync(packageJson)) {
      logger.info(`No package.json found in ${targetDir}, skipping npm install`);
      return;
    }

    logger.info(`Running npm install in ${targetDir}`);

    return new Promise((resolve, reject) => {
      const proc = spawn('npm', ['install'], {
        cwd: targetDir,
        stdio: 'pipe'
      });

      let stderr = '';
      proc.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      proc.on('close', (code) => {
        if (code === 0) {
          logger.info(`npm install complete`);
          resolve();
        } else {
          logger.error(`npm install failed: ${stderr}`);
          reject(new Error(`npm install exited with code ${code}`));
        }
      });

      proc.on('error', (err) => {
        logger.error(`npm install error: ${err.message}`);
        reject(err);
      });
    });
  }
}
