import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';

const cwd = process.cwd();

function runSync(command, args, workingDirectory = cwd) {
  const result = spawnSync(command, args, {
    cwd: workingDirectory,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

function log(message) {
  // eslint-disable-next-line no-console
  console.log(`[start] ${message}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForApi(url, attempts = 60) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return true;
    } catch {
      // API is still booting.
    }
    await sleep(1000);
  }
  return false;
}

async function main() {
  log('Applying database migrations...');
  const migrateStatus = runSync(
    'node',
    ['node_modules/prisma/build/index.js', 'migrate', 'deploy'],
    path.join(cwd, 'apps/api'),
  );
  if (migrateStatus !== 0) {
    log('Migration failed. Stopping container.');
    process.exit(migrateStatus);
  }

  if (process.env.SEED_DEMO === 'true') {
    log('Seed demo data (idempotent)...');
    const seedStatus = runSync('node', ['apps/api/dist-seed/prisma/seed.js']);
    if (seedStatus !== 0) {
      log('Seed failed, but the application will keep starting.');
    }
  }

  const apiPort = process.env.API_PORT || '4000';
  const webPort = process.env.PORT || '3000';
  log(`Starting API on :${apiPort} and web on :${webPort}`);

  const api = spawn('node', ['apps/api/dist/main.js'], {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, PORT: apiPort },
  });
  const web = spawn(
    'node',
    ['node_modules/next/dist/bin/next', 'start', '-p', webPort],
    {
      cwd: path.join(cwd, 'apps/web'),
      stdio: 'inherit',
      env: { ...process.env, PORT: webPort },
    },
  );

  let stopping = false;
  const shutdown = (signal = 'SIGTERM') => {
    if (stopping) return;
    stopping = true;
    api.kill(signal);
    web.kill(signal);
    setTimeout(() => process.exit(0), 3000).unref();
  };

  api.on('exit', (code) => {
    if (!stopping) {
      log(`API exited with code ${code}. Stopping web.`);
      shutdown();
    }
  });
  web.on('exit', (code) => {
    if (!stopping) {
      log(`Web exited with code ${code}. Stopping API.`);
      shutdown();
    }
  });
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  const healthy = await waitForApi(`http://127.0.0.1:${apiPort}/api/health`);
  if (!healthy) log('API health check did not become ready in time.');
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('[start] Fatal:', error);
  process.exit(1);
});
