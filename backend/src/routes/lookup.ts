import type { App } from '../index.js';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { eq } from 'drizzle-orm';
import * as schema from '../db/schema/schema.js';
import * as authSchema from '../db/schema/auth-schema.js';

export function registerLookupRoutes(app: App) {
  const requireAuth = app.requireAuth();

  app.fastify.get<{ Querystring: { esewa_id: string } }>('/api/users/lookup', {
    schema: {
      description: 'Look up a user by eSewa ID',
      tags: ['users'],
      querystring: {
        type: 'object',
        required: ['esewa_id'],
        properties: {
          esewa_id: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            found: { type: 'boolean' },
            name: { type: ['string', 'null'] },
            eseswaId: { type: ['string', 'null'] },
          },
        },
        401: { type: 'object', properties: { error: { type: 'string' } } },
      },
    },
  }, async (request: FastifyRequest<{ Querystring: { esewa_id: string } }>, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    app.logger.info({ eseswaId: request.query.esewa_id }, 'Looking up user');

    const wallet = await app.db.query.wallets.findFirst({
      where: eq(schema.wallets.eseswaId, request.query.esewa_id),
    });

    if (!wallet) {
      app.logger.info({ eseswaId: request.query.esewa_id }, 'User not found');
      return { found: false, name: null, eseswaId: null };
    }

    const user = await app.db.query.user.findFirst({
      where: eq(authSchema.user.id, wallet.userId),
    });

    if (!user) {
      app.logger.warn({ walletId: wallet.id }, 'Wallet user not found');
      return { found: false, name: null, eseswaId: null };
    }

    app.logger.info({ userId: user.id, eseswaId: request.query.esewa_id }, 'User lookup successful');

    return {
      found: true,
      name: user.name,
      eseswaId: wallet.eseswaId,
    };
  });
}
