import { Octokit } from '@octokit/rest';
import { logger } from '../utils/logger.js';

export class GitHubPoller {
  constructor(token) {
    this.octokit = new Octokit({ auth: token });
    this.etags = new Map();
  }

  parseRepoUrl(repoUrl) {
    // Handle various GitHub URL formats
    // https://github.com/owner/repo
    // https://github.com/owner/repo.git
    // git@github.com:owner/repo.git
    let match = repoUrl.match(/github\.com[/:]([^/]+)\/([^/.]+)/);
    if (match) {
      return { owner: match[1], repo: match[2] };
    }
    throw new Error(`Invalid GitHub URL: ${repoUrl}`);
  }

  async checkForUpdates(app) {
    const { owner, repo } = this.parseRepoUrl(app.repoUrl);
    const branch = app.branch || 'main';
    const etagKey = `${owner}/${repo}/${branch}`;

    try {
      const headers = {};
      const cachedEtag = this.etags.get(etagKey);
      if (cachedEtag) {
        headers['If-None-Match'] = cachedEtag;
      }

      const response = await this.octokit.repos.getCommit({
        owner,
        repo,
        ref: branch,
        headers
      });

      // Store new ETag
      if (response.headers.etag) {
        this.etags.set(etagKey, response.headers.etag);
      }

      const latestSha = response.data.sha;

      if (!app.lastSha) {
        // First time checking this app
        logger.info(`[${app.name}] Initial SHA: ${latestSha.substring(0, 7)}`);
        return { hasUpdates: true, newSha: latestSha };
      }

      if (latestSha !== app.lastSha) {
        logger.info(`[${app.name}] New commit detected: ${app.lastSha?.substring(0, 7)} -> ${latestSha.substring(0, 7)}`);
        return { hasUpdates: true, newSha: latestSha };
      }

      return { hasUpdates: false, newSha: latestSha };
    } catch (err) {
      if (err.status === 304) {
        // Not modified - no new commits
        return { hasUpdates: false, newSha: app.lastSha };
      }
      logger.error(`[${app.name}] GitHub API error: ${err.message}`);
      throw err;
    }
  }

  async validateToken() {
    try {
      await this.octokit.users.getAuthenticated();
      return { valid: true };
    } catch (err) {
      return { valid: false, error: err.message };
    }
  }
}
