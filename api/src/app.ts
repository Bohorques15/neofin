import rateLimit from '@fastify/rate-limit';
import { registerAuth } from './auth/routes.js';
import fastifyJwt, { type FastifyJWTOptions } from '@fastify/jwt';
import Fastify from 'fastify';
import type { Database } from './db/database.js';
import { registerAccounts } from './modules/accounts/routes.js';
import { registerBootstrap } from './modules/categories/bootstrap.js';
import { registerCategories } from './modules/categories/routes.js';
import { registerBudgets } from './modules/budgets/routes.js';
import { registerReports } from './modules/reports/routes.js';
import { registerTransactions } from './modules/transactions/routes.js';

export function buildApp(db: Database, jwtOptions: FastifyJWTOptions) {
  const app = Fastify({ logger: true });
  app.get('/health', async () => ({ ok: true }));
  app.register(fastifyJwt, jwtOptions);
  app.register(async (auth) => {
    await auth.register(rateLimit, { max: 10, timeWindow: '1 minute' });
    await auth.register(registerAuth, { db });
  }, { prefix: '/v1' });
  app.decorateRequest('owner', '');
  app.register(async (api) => {
    api.addHook('onRequest', async (request, reply) => {
      try {
        const { sub } = await request.jwtVerify<{ sub?: unknown }>();
        if (typeof sub !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(sub)) {
          throw new Error('Identidad inválida');
        }
        request.owner = sub.toLowerCase();
      } catch {
        return reply.code(401).send({ message: 'Sesión inválida o vencida.' });
      }
    });
    api.setErrorHandler((error, request, reply) => {
      const code = (error as { errcode?: number }).errcode;
      if (code === 787) return reply.code(404).send({ message: 'Recurso no disponible.' });
      if (code === 2067 || code === 1555) return reply.code(409).send({ message: 'El registro ya existe.' });
      if (error instanceof Error && 'validation' in error) return reply.code(400).send({ message: 'Revisa los datos enviados.' });
      request.log.error(error);
      return reply.code(500).send({ message: 'No se pudo completar la operación.' });
    });
    await api.register(registerBootstrap, { db });
    await api.register(registerCategories, { db });
    await api.register(registerBudgets, { db });
    await api.register(registerReports, { db });
    await api.register(registerAccounts, { db });
    await api.register(registerTransactions, { db });
  }, { prefix: '/v1' });
  return app;
}

declare module 'fastify' {
  interface FastifyRequest {
    owner: string;
  }
}
