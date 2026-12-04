import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeDatabasePool, testDatabaseConnection } from './server/src/config/database.ts';
import { env, hasYoutubeApiKey } from './server/src/config/environment.ts';
import { createApp } from './server/src/app.ts';
import { adminService } from './server/src/modules/admin/admin.service.ts';
import { youtubeService } from './server/src/modules/youtube/youtube.service.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function bootstrap() {
  if (env.isProduction && env.jwt.usingEphemeralSecrets) {
    console.warn(
      '[ISOKO TV API] WARNING: JWT_SECRET and/or JWT_REFRESH_SECRET not set; using ephemeral runtime secrets (sessions will reset on container restart).'
    );
  }

  const app = createApp();

  if (!env.isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api/') || req.path === '/health' || req.path === '/healthz') {
          next();
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      console.warn('[ISOKO TV API] Production dist directory not found; serving API endpoints only.');
    }
  }

  const port = Number(process.env.PORT) || env.port || 3000;
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(
      `[ISOKO TV RWANDA] Full-stack server listening on http://0.0.0.0:${port} (${env.nodeEnv})`
    );
  });

  server.on('error', (err) => {
    console.error('[ISOKO TV RWANDA] HTTP server error:', err instanceof Error ? err.message : err);
    process.exit(1);
  });

  // Non-blocking database connectivity verification (never runs migrations/seeding at startup)
  void testDatabaseConnection()
    .then((dbStatus) => {
      if (dbStatus.configured && dbStatus.connected) {
        console.log('[ISOKO TV API] MySQL 8 / TiDB connected.');
      } else if (dbStatus.configured && !dbStatus.connected) {
        console.warn(
          `[ISOKO TV API] MySQL configured but unreachable (${dbStatus.error}). Running in preview memory fallback.`
        );
      } else {
        console.log(
          '[ISOKO TV API] MySQL not configured; running with verified @ISOKOTVRW catalog + preview memory store.'
        );
      }
    })
    .catch((err) => {
      console.warn(
        '[ISOKO TV API] Background DB connectivity check warning:',
        err instanceof Error ? err.message : 'Unknown error'
      );
    });

  let syncTimer: NodeJS.Timeout | null = null;
  if (hasYoutubeApiKey() && env.youtube.syncIntervalMs > 0) {
    youtubeService.syncChannelNow().catch((err) => {
      console.warn(
        '[YouTube Sync] Initial sync skipped:',
        err instanceof Error ? err.message : 'error'
      );
    });
    syncTimer = setInterval(() => {
      youtubeService.syncChannelNow().catch((err) => {
        console.warn(
          '[YouTube Sync] Scheduled sync error:',
          err instanceof Error ? err.message : 'error'
        );
      });
    }, env.youtube.syncIntervalMs);
  }

  let diagSocketServer: net.Server | null = null;
  const diagSocketPath = path.join(os.tmpdir(), 'isoko-db-diag.sock');
  if (!env.isProduction && !env.isTest) {
    try {
      if (fs.existsSync(diagSocketPath)) {
        fs.unlinkSync(diagSocketPath);
      }
      diagSocketServer = net.createServer((socket) => {
        adminService
          .getDatabaseDiagnostics()
          .then((payload) => {
            socket.end(JSON.stringify({ ok: true, data: payload }));
          })
          .catch((err) => {
            socket.end(
              JSON.stringify({
                ok: false,
                error: err instanceof Error ? err.message : 'Diagnostic query failed',
              })
            );
          });
      });
      diagSocketServer.listen(diagSocketPath, () => {
        try {
          fs.chmodSync(diagSocketPath, 0o600);
        } catch {
          // Ignore chmod failures on unsupported filesystems
        }
      });
    } catch {
      diagSocketServer = null;
    }
  }

  const shutdown = async (signal: string) => {
    console.log(`[ISOKO TV RWANDA] Received ${signal}, shutting down gracefully...`);
    if (syncTimer) clearInterval(syncTimer);
    if (diagSocketServer) {
      diagSocketServer.close();
      try {
        if (fs.existsSync(diagSocketPath)) fs.unlinkSync(diagSocketPath);
      } catch {
        // Ignore cleanup errors
      }
    }
    server.close(async () => {
      await closeDatabasePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('Fatal server startup failure:', err instanceof Error ? err.message : err);
  process.exit(1);
});
