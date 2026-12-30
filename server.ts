import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
// [DISABLED FOR VERCEL HOBBY <= 12 FUNCTIONS] Moved to api/_disabled/ — uncomment when hosting outside Vercel
// import translateHandler from './api/translate.js';
import profileHandler from './api/profile.js';
import syncHandler from './api/sync.js';
// import syncCheckHandler from './api/_sync/check.js';
// import syncMergeHandler from './api/_sync/merge.js';
// import syncPushHandler from './api/_sync/push.js';
// import syncPullHandler from './api/_sync/pull.js';
import communityHandler from './api/community.js';
import notificationsHandler from './api/notifications.js';
// import arenaHandler from './api/arena.js';
import authCallbackHandler from './api/auth/callback.js';
import postsHandler from './api/posts.js';
import mnemonicsHandler from './api/mnemonics.js';
import mnemonicsAiHandler from './api/mnemonics-ai.js';
import ogHandler from './api/og.js';
import jlptExamsHandler from './api/jlpt-exams.js';
import jlptMediaHandler from './api/jlpt-media.js';
import dictionaryHandler from './api/dictionary.js';
// import jlptAiHandler from './api/jlpt-ai.js';
import { formatSafeServerError } from './api/_lib/errorFormatter.js';
import { applySecurityHeaders, enforceRateLimit } from './api/_lib/security.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers baseline for web & embedded preview compatibility
  app.use((req, res, next) => {
    const isApi = req.path.startsWith('/api/') || req.path.startsWith('/auth/');
    applySecurityHeaders(req, res, {
      isHtml: !isApi,
      allowAiStudioFrame: !isApi,
    });
    next();
  });

  // Global lightweight API rate-limit ceiling (individual endpoints enforce stricter tiers)
  app.use('/api/', (req, res, next) => {
    if (req.method === 'OPTIONS') return next();
    const ok = enforceRateLimit(req, res, {
      bucket: 'api:global',
      max: 180,
      windowMs: 60 * 1000,
    });
    if (!ok) return;
    next();
  });

  // Scoped JSON payload limits: large payloads only for cloud sync push/merge, JLPT media, and textbook image scan
  const jlptMediaJsonParser = express.json({ limit: '15mb' });
  const largeSyncJsonParser = express.json({ limit: '6mb' });
  const translateApiJsonParser = express.json({ limit: '4mb' });
  const mediumApiJsonParser = express.json({ limit: '512kb' });
  const compactApiJsonParser = express.json({ limit: '128kb' });

  const mountHandler = (
    routePath: string,
    fn: (req: any, res: any) => Promise<any>,
    jsonParser = compactApiJsonParser
  ) => {
    app.all(routePath, jsonParser, async (req, res) => {
      try {
        await fn(req, res);
      } catch (err: any) {
        console.error(`Lỗi route ${routePath}:`, err);
        if (!res.headersSent) {
          res.status(500).json({
            error: formatSafeServerError(err, 'Hệ thống đang bận, vui lòng thử lại sau.'),
          });
        }
      }
    });
  };

  // Server-side Supabase Auth/Sync/Community/Notifications/JLPT routes
  // [DISABLED FOR VERCEL HOBBY <= 12 FUNCTIONS]
  // mountHandler('/api/translate', translateHandler, translateApiJsonParser);
  mountHandler('/api/profile', profileHandler, compactApiJsonParser);
  mountHandler('/api/sync', syncHandler, largeSyncJsonParser);
  mountHandler('/api/sync/check', syncHandler, compactApiJsonParser);
  mountHandler('/api/sync/merge', syncHandler, largeSyncJsonParser);
  mountHandler('/api/sync/push', syncHandler, largeSyncJsonParser);
  mountHandler('/api/sync/pull', syncHandler, compactApiJsonParser);
  mountHandler('/api/community', communityHandler, mediumApiJsonParser);
  mountHandler('/api/notifications', notificationsHandler, compactApiJsonParser);
  // mountHandler('/api/arena', arenaHandler, mediumApiJsonParser);
  mountHandler('/api/posts', postsHandler, compactApiJsonParser);
  mountHandler('/api/mnemonics', mnemonicsHandler, compactApiJsonParser);
  mountHandler('/api/mnemonics-ai', mnemonicsAiHandler, compactApiJsonParser);
  mountHandler('/api/jlpt-exams', jlptExamsHandler, largeSyncJsonParser);
  mountHandler('/api/jlpt-media', jlptMediaHandler, jlptMediaJsonParser);
  mountHandler('/api/dictionary', dictionaryHandler, translateApiJsonParser);
  // mountHandler('/api/jlpt-ai', jlptAiHandler, translateApiJsonParser);
  mountHandler('/api/og', ogHandler, compactApiJsonParser);
  mountHandler('/api/auth/callback', authCallbackHandler, compactApiJsonParser);
  mountHandler('/api/auth/callback/', authCallbackHandler, compactApiJsonParser);
  mountHandler('/auth/callback', authCallbackHandler, compactApiJsonParser);
  mountHandler('/auth/callback/', authCallbackHandler, compactApiJsonParser);

  // Handle oversized payloads & malformed JSON cleanly without exposing stack traces
  app.use((err: any, _req: any, res: any, next: any) => {
    if (!err) return next();
    if (err.type === 'entity.too.large' || err.status === 413) {
      return res.status(413).json({
        error: 'Dữ liệu gửi lên vượt quá dung lượng cho phép.',
        code: 'PAYLOAD_TOO_LARGE',
      });
    }
    if (err instanceof SyntaxError && err.status === 400) {
      return res.status(400).json({
        error: 'Định dạng dữ liệu JSON không hợp lệ.',
        code: 'INVALID_JSON',
      });
    }
    return res.status(500).json({
      error: formatSafeServerError(err, 'Hệ thống đang bận, vui lòng thử lại sau.'),
    });
  });

  if (process.env.NODE_ENV === 'production') {
    app.use(
      express.static(path.resolve(__dirname, 'dist'), {
        extensions: ['html'],
        redirect: false,
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'spa.html'));
    });
  } else {
    // Mount Vite dev server middlewares with HMR/WebSocket disabled
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
      plugins: [
        {
          name: 'disable-hmr-websocket-in-middleware',
          transform(code, id) {
            const cleanId = id.split('?')[0].replace(/\\/g, '/');
            if (
              cleanId.endsWith('/vite/dist/client/client.mjs') &&
              code.includes('transport.connect(createHMRHandler(handleMessage));')
            ) {
              return {
                code: code
                  .replace('let isConnected = !invokeableTransport.connect;', 'let isConnected = true;')
                  .replace('wsTransport.send(data);', '/* HMR disabled: skip WebSocket send */')
                  .replace(
                    'transport.connect(createHMRHandler(handleMessage));',
                    '/* HMR disabled: skip WebSocket connection */'
                  ),
                map: null,
              };
            }
          },
        },
      ],
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Kanji Stroke Tool server đang chạy tại http://0.0.0.0:${port}`);
  });
}

startServer();
