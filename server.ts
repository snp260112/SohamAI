import dotenv from 'dotenv';
import express from 'express';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import analyticsRoutes from './server/routes/analytics.ts';
import chatRoutes from './server/routes/chat.ts';
import conversationsRoutes from './server/routes/conversations.ts';
import knowledgeRoutes from './server/routes/knowledge.ts';
import organizationsRoutes from './server/routes/organizations.ts';
import profileRoutes from './server/routes/profile.ts';
import { getAIStatus } from './server/services/aiService.ts';
import { INDUSTRIES } from './src/shared/industries.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Rate limiters
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please slow down and try again.' },
  });

  const chatLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Chat request limit reached. Please wait a minute before sending more messages.' },
  });

  app.use('/api', apiLimiter);

  // Public health & industry catalog endpoints
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'SohamAI',
      ai: getAIStatus(),
    });
  });

  app.get('/api/industries', (_req, res) => {
    res.json({
      industries: INDUSTRIES.map(({ systemInstruction: _s, ...pub }) => pub),
    });
  });

  // Protected API routers
  app.use('/api/profile', profileRoutes);
  app.use('/api/organizations', organizationsRoutes);
  app.use('/api/chat', chatLimiter, chatRoutes);
  app.use('/api/conversations', conversationsRoutes);
  app.use('/api/knowledge', knowledgeRoutes);
  app.use('/api/analytics', analyticsRoutes);

  // Catch unknown API routes
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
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

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`SohamAI server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SohamAI server:', err);
  process.exit(1);
});
