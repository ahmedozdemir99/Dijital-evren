import express from 'express';
import http from 'http';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { onRequestGet } from './functions/api/health.ts';
import { onRequest as assistant } from './functions/api/ai/assist.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
// Behind a TLS-terminating proxy the origin check needs the public scheme.
app.set('trust proxy', 1);
const PORT = 3000;

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

async function sendResponse(res: express.Response, response: Response) {
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.status(response.status).send(await response.text());
}

app.get('/api/health', (_req, res) => sendResponse(res, onRequestGet()));
app.all('/api/ai/assist', express.raw({ type: () => true, limit: '256kb' }), async (req, res) => {
  const headers = new Headers();
  for (const name of ['origin', 'authorization', 'content-type']) {
    const value = req.get(name);
    if (value) headers.set(name, value);
  }
  const request = new Request(`${req.protocol}://${req.get('host')}${req.originalUrl}`, {
    method: req.method,
    headers,
    body: Buffer.isBuffer(req.body) && req.method === 'POST' ? new Uint8Array(req.body) : undefined,
  });
  await sendResponse(res, await assistant({ request, env: process.env }));
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const allowedHosts = ['.run.app'];
    if (process.env.APP_URL) {
      try {
        allowedHosts.push(new URL(process.env.APP_URL).hostname);
      } catch {
        // Ignore invalid APP_URL
      }
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
        allowedHosts,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Dijital Evrenim sunucusu http://0.0.0.0:${PORT} adresinde çalışıyor.`);
  });
}

startServer();
