import type { CloudflareReadiness } from '../src/types/store.ts';

let lastDeployAttempt: CloudflareReadiness['lastDeployAttempt'] = null;

function isSafeCloudflareHookUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && u.hostname === 'api.cloudflare.com';
  } catch {
    return false;
  }
}

const DEFAULT_GITHUB_REPO = 'uzzirulzz-cyber/Playbeatstore';
const WORKFLOW_FILE = 'deploy.yml';
const GITHUB_REPO_RE = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/;

function getGitHubRepo(): string {
  const raw = (process.env['GITHUB_REPOSITORY'] || DEFAULT_GITHUB_REPO).trim();
  return GITHUB_REPO_RE.test(raw) ? raw : DEFAULT_GITHUB_REPO;
}

export function getCloudflareReadiness(): CloudflareReadiness {
  const accountId = Boolean((process.env['CLOUDFLARE_ACCOUNT_ID'] || '').trim());
  const apiToken = Boolean((process.env['CLOUDFLARE_API_TOKEN'] || '').trim());
  const zoneId = Boolean((process.env['CLOUDFLARE_ZONE_ID'] || '').trim());
  const pagesProject = Boolean((process.env['CLOUDFLARE_PAGES_PROJECT'] || '').trim());
  const deployHook = Boolean((process.env['CLOUDFLARE_DEPLOY_HOOK_URL'] || '').trim());
  const githubToken = Boolean((process.env['GITHUB_TOKEN'] || '').trim());

  const readyForDeploy =
    deployHook || (accountId && apiToken && pagesProject) || githubToken;

  return {
    primaryDomain: (process.env['PRIMARY_DOMAIN'] || 'playbeat.digital').trim(),
    adminDomain: (process.env['ADMIN_DOMAIN'] || 'admin.playbeat.digital').trim(),
    githubRepo: getGitHubRepo(),
    workflowFile: `.github/workflows/${WORKFLOW_FILE}`,
    secrets: {
      accountId,
      apiToken,
      zoneId,
      pagesProject,
      deployHook,
      githubToken,
    },
    readyForDeploy,
    lastDeployAttempt,
  };
}

export async function triggerCloudflareDeployment(environment: string): Promise<{
  ok: boolean;
  readiness: CloudflareReadiness;
  message: string;
}> {
  const envLabel = ['Production', 'Preview', 'Staging'].includes(environment)
    ? environment
    : 'Production';
  const hookUrl = (process.env['CLOUDFLARE_DEPLOY_HOOK_URL'] || '').trim();
  const accountId = (process.env['CLOUDFLARE_ACCOUNT_ID'] || '').trim();
  const apiToken = (process.env['CLOUDFLARE_API_TOKEN'] || '').trim();
  const pagesProject = (process.env['CLOUDFLARE_PAGES_PROJECT'] || '').trim();
  const githubToken = (process.env['GITHUB_TOKEN'] || '').trim();
  const githubRepo = getGitHubRepo();

  if (hookUrl) {
    if (!isSafeCloudflareHookUrl(hookUrl)) {
      const msg = 'CLOUDFLARE_DEPLOY_HOOK_URL must be an https://api.cloudflare.com endpoint.';
      lastDeployAttempt = {
        timestamp: new Date().toISOString(),
        environment: envLabel,
        status: 'failed',
        message: msg,
      };
      return { ok: false, readiness: getCloudflareReadiness(), message: msg };
    }

    const res = await fetch(hookUrl, {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const errText = await res.text();
      const msg = `Cloudflare deploy hook returned HTTP ${res.status}: ${errText.slice(0, 140)}`;
      lastDeployAttempt = {
        timestamp: new Date().toISOString(),
        environment: envLabel,
        status: 'failed',
        message: msg,
      };
      return { ok: false, readiness: getCloudflareReadiness(), message: msg };
    }

    const msg = `Cloudflare Pages deployment triggered for ${envLabel} via deploy hook.`;
    lastDeployAttempt = {
      timestamp: new Date().toISOString(),
      environment: envLabel,
      status: 'triggered',
      message: msg,
    };
    return { ok: true, readiness: getCloudflareReadiness(), message: msg };
  }

  if (accountId && apiToken && pagesProject) {
    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
      accountId,
    )}/pages/projects/${encodeURIComponent(pagesProject)}/deployments`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
      },
      signal: AbortSignal.timeout(9000),
    });

    if (!res.ok) {
      const errText = await res.text();
      const msg = `Cloudflare API returned HTTP ${res.status}: ${errText.slice(0, 140)}`;
      lastDeployAttempt = {
        timestamp: new Date().toISOString(),
        environment: envLabel,
        status: 'failed',
        message: msg,
      };
      return { ok: false, readiness: getCloudflareReadiness(), message: msg };
    }

    const msg = `Cloudflare Pages deployment created for ${pagesProject} (${envLabel}).`;
    lastDeployAttempt = {
      timestamp: new Date().toISOString(),
      environment: envLabel,
      status: 'triggered',
      message: msg,
    };
    return { ok: true, readiness: getCloudflareReadiness(), message: msg };
  }

  if (githubToken) {
    const dispatchUrl = `https://api.github.com/repos/${githubRepo}/actions/workflows/${WORKFLOW_FILE}/dispatches`;
    const res = await fetch(dispatchUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'PlayBeat-Digital-Admin',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ref: 'main' }),
      signal: AbortSignal.timeout(9000),
    });

    if (!res.ok) {
      const errText = await res.text();
      const msg = `GitHub workflow dispatch returned HTTP ${res.status}: ${errText.slice(0, 140)}`;
      lastDeployAttempt = {
        timestamp: new Date().toISOString(),
        environment: envLabel,
        status: 'failed',
        message: msg,
      };
      return { ok: false, readiness: getCloudflareReadiness(), message: msg };
    }

    const msg = `Dispatched ${githubRepo} (${WORKFLOW_FILE}) to deploy to Cloudflare Pages (${envLabel}).`;
    lastDeployAttempt = {
      timestamp: new Date().toISOString(),
      environment: envLabel,
      status: 'triggered',
      message: msg,
    };
    return { ok: true, readiness: getCloudflareReadiness(), message: msg };
  }

  const msg =
    'Push to main on uzzirulzz-cyber/Playbeatstore triggers Cloudflare Pages automatically; to trigger deploys directly from this dashboard, add CLOUDFLARE_DEPLOY_HOOK_URL, Cloudflare API secrets, or GITHUB_TOKEN in Settings > Secrets.';
  lastDeployAttempt = {
    timestamp: new Date().toISOString(),
    environment: envLabel,
    status: 'failed',
    message: msg,
  };
  return { ok: false, readiness: getCloudflareReadiness(), message: msg };
}
