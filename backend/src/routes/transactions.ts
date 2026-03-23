import type { App } from '../index.js';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { eq, or, desc } from 'drizzle-orm';
import * as schema from '../db/schema/schema.js';
import * as authSchema from '../db/schema/auth-schema.js';

export function registerTransactionRoutes(app: App) {
  const requireAuth = app.requireAuth();

  app.fastify.get<{ Querystring: { limit?: string; offset?: string } }>('/api/transactions', {
    schema: {
      description: 'List user transaction history',
      tags: ['transactions'],
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'string', default: '20' },
          offset: { type: 'string', default: '0' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            transactions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  senderWalletId: { type: ['string', 'null'] },
                  receiverWalletId: { type: ['string', 'null'] },
                  senderName: { type: ['string', 'null'] },
                  receiverName: { type: ['string', 'null'] },
                  senderEsewaId: { type: ['string', 'null'] },
                  receiverEsewaId: { type: ['string', 'null'] },
                  type: { type: 'string' },
                  amount: { type: 'string' },
                  description: { type: ['string', 'null'] },
                  status: { type: 'string' },
                  referenceId: { type: 'string' },
                  createdAt: { type: 'string', format: 'date-time' },
                },
              },
            },
            total: { type: 'number' },
          },
        },
        401: { type: 'object', properties: { error: { type: 'string' } } },
      },
    },
  }, async (request: FastifyRequest<{ Querystring: { limit?: string; offset?: string } }>, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    const limit = Math.min(parseInt(request.query.limit || '20'), 100);
    const offset = parseInt(request.query.offset || '0');

    app.logger.info({ userId: session.user.id, limit, offset }, 'Fetching transactions');

    const userWallet = await app.db.query.wallets.findFirst({
      where: eq(schema.wallets.userId, session.user.id),
    });

    if (!userWallet) {
      app.logger.warn({ userId: session.user.id }, 'Wallet not found');
      return { transactions: [], total: 0 };
    }

    const transactions = await app.db
      .select({
        id: schema.transactions.id,
        senderWalletId: schema.transactions.senderWalletId,
        receiverWalletId: schema.transactions.receiverWalletId,
        type: schema.transactions.type,
        amount: schema.transactions.amount,
        description: schema.transactions.description,
        status: schema.transactions.status,
        referenceId: schema.transactions.referenceId,
        createdAt: schema.transactions.createdAt,
        senderName: authSchema.user.name,
        senderEsewaId: schema.wallets.eseswaId,
        receiverName: authSchema.user.name,
        receiverEsewaId: schema.wallets.eseswaId,
      })
      .from(schema.transactions)
      .leftJoin(schema.wallets, eq(schema.transactions.senderWalletId, schema.wallets.id))
      .leftJoin(authSchema.user, eq(schema.wallets.userId, authSchema.user.id))
      .where(or(
        eq(schema.transactions.senderWalletId, userWallet.id),
        eq(schema.transactions.receiverWalletId, userWallet.id)
      ))
      .orderBy(desc(schema.transactions.createdAt))
      .limit(limit)
      .offset(offset);

    const countResult = await app.db
      .select({ count: schema.transactions.id })
      .from(schema.transactions)
      .where(or(
        eq(schema.transactions.senderWalletId, userWallet.id),
        eq(schema.transactions.receiverWalletId, userWallet.id)
      ));

    app.logger.info({ walletId: userWallet.id, count: transactions.length }, 'Transactions fetched');

    const enrichedTransactions = await Promise.all(
      transactions.map(async (txn) => {
        let senderName = null;
        let senderEsewaId = null;
        let receiverName = null;
        let receiverEsewaId = null;

        if (txn.senderWalletId) {
          const senderWallet = await app.db.query.wallets.findFirst({
            where: eq(schema.wallets.id, txn.senderWalletId),
          });
          if (senderWallet) {
            senderEsewaId = senderWallet.eseswaId;
            const senderUser = await app.db.query.user.findFirst({
              where: eq(authSchema.user.id, senderWallet.userId),
            });
            if (senderUser) {
              senderName = senderUser.name;
            }
          }
        }

        if (txn.receiverWalletId) {
          const receiverWallet = await app.db.query.wallets.findFirst({
            where: eq(schema.wallets.id, txn.receiverWalletId),
          });
          if (receiverWallet) {
            receiverEsewaId = receiverWallet.eseswaId;
            const receiverUser = await app.db.query.user.findFirst({
              where: eq(authSchema.user.id, receiverWallet.userId),
            });
            if (receiverUser) {
              receiverName = receiverUser.name;
            }
          }
        }

        return {
          id: txn.id,
          senderWalletId: txn.senderWalletId,
          receiverWalletId: txn.receiverWalletId,
          senderName,
          receiverName,
          senderEsewaId,
          receiverEsewaId,
          type: txn.type,
          amount: txn.amount,
          description: txn.description,
          status: txn.status,
          referenceId: txn.referenceId,
          createdAt: txn.createdAt,
        };
      })
    );

    return {
      transactions: enrichedTransactions,
      total: countResult[0]?.count ? parseInt(String(countResult[0].count)) : 0,
    };
  });

  app.fastify.get<{ Params: { id: string } }>('/api/transactions/:id', {
    schema: {
      description: 'Get transaction detail',
      tags: ['transactions'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            senderWalletId: { type: ['string', 'null'] },
            receiverWalletId: { type: ['string', 'null'] },
            senderName: { type: ['string', 'null'] },
            receiverName: { type: ['string', 'null'] },
            senderEsewaId: { type: ['string', 'null'] },
            receiverEsewaId: { type: ['string', 'null'] },
            type: { type: 'string' },
            amount: { type: 'string' },
            description: { type: ['string', 'null'] },
            status: { type: 'string' },
            referenceId: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        401: { type: 'object', properties: { error: { type: 'string' } } },
        404: { type: 'object', properties: { error: { type: 'string' } } },
      },
    },
  }, async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    app.logger.info({ userId: session.user.id, transactionId: request.params.id }, 'Fetching transaction detail');

    const userWallet = await app.db.query.wallets.findFirst({
      where: eq(schema.wallets.userId, session.user.id),
    });

    if (!userWallet) {
      app.logger.warn({ userId: session.user.id }, 'Wallet not found');
      return reply.status(404).send({ error: 'Wallet not found' });
    }

    const transaction = await app.db.query.transactions.findFirst({
      where: eq(schema.transactions.id, request.params.id),
    });

    if (!transaction) {
      app.logger.warn({ transactionId: request.params.id }, 'Transaction not found');
      return reply.status(404).send({ error: 'Transaction not found' });
    }

    const isOwned =
      transaction.senderWalletId === userWallet.id || transaction.receiverWalletId === userWallet.id;

    if (!isOwned) {
      app.logger.warn({ transactionId: request.params.id, userId: session.user.id }, 'Unauthorized access to transaction');
      return reply.status(404).send({ error: 'Transaction not found' });
    }

    let senderName = null;
    let senderEsewaId = null;
    let receiverName = null;
    let receiverEsewaId = null;

    if (transaction.senderWalletId) {
      const senderWallet = await app.db.query.wallets.findFirst({
        where: eq(schema.wallets.id, transaction.senderWalletId),
      });
      if (senderWallet) {
        senderEsewaId = senderWallet.eseswaId;
        const senderUser = await app.db.query.user.findFirst({
          where: eq(authSchema.user.id, senderWallet.userId),
        });
        if (senderUser) {
          senderName = senderUser.name;
        }
      }
    }

    if (transaction.receiverWalletId) {
      const receiverWallet = await app.db.query.wallets.findFirst({
        where: eq(schema.wallets.id, transaction.receiverWalletId),
      });
      if (receiverWallet) {
        receiverEsewaId = receiverWallet.eseswaId;
        const receiverUser = await app.db.query.user.findFirst({
          where: eq(authSchema.user.id, receiverWallet.userId),
        });
        if (receiverUser) {
          receiverName = receiverUser.name;
        }
      }
    }

    app.logger.info({ transactionId: transaction.id }, 'Transaction detail fetched');

    return {
      id: transaction.id,
      senderWalletId: transaction.senderWalletId,
      receiverWalletId: transaction.receiverWalletId,
      senderName,
      receiverName,
      senderEsewaId,
      receiverEsewaId,
      type: transaction.type,
      amount: transaction.amount,
      description: transaction.description,
      status: transaction.status,
      referenceId: transaction.referenceId,
      createdAt: transaction.createdAt,
    };
  });
}
