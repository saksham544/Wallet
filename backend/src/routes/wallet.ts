import type { App } from '../index.js';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { eq } from 'drizzle-orm';
import * as schema from '../db/schema/schema.js';
import bcrypt from 'bcrypt';

export function registerWalletRoutes(app: App) {
  const requireAuth = app.requireAuth();

  app.fastify.get('/api/wallet', {
    schema: {
      description: 'Get current user wallet info',
      tags: ['wallet'],
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'string' },
            balance: { type: 'string' },
            eseswaId: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        401: {
          type: 'object',
          properties: { error: { type: 'string' } },
        },
        404: {
          type: 'object',
          properties: { error: { type: 'string' } },
        },
      },
    },
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    app.logger.info({ userId: session.user.id }, 'Fetching wallet');

    const wallet = await app.db.query.wallets.findFirst({
      where: eq(schema.wallets.userId, session.user.id),
    });

    if (!wallet) {
      app.logger.warn({ userId: session.user.id }, 'Wallet not found');
      return reply.status(404).send({ error: 'Wallet not found' });
    }

    app.logger.info({ walletId: wallet.id }, 'Wallet fetched successfully');
    return {
      id: wallet.id,
      userId: wallet.userId,
      balance: wallet.balance,
      eseswaId: wallet.eseswaId,
      createdAt: wallet.createdAt,
    };
  });

  app.fastify.post<{ Body: { esewa_id: string; pin: string } }>('/api/wallet', {
    schema: {
      description: 'Create wallet for user',
      tags: ['wallet'],
      body: {
        type: 'object',
        required: ['esewa_id', 'pin'],
        properties: {
          esewa_id: { type: 'string' },
          pin: { type: 'string' },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'string' },
            balance: { type: 'string' },
            eseswaId: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        401: {
          type: 'object',
          properties: { error: { type: 'string' } },
        },
        409: {
          type: 'object',
          properties: { error: { type: 'string' } },
        },
      },
    },
  }, async (request: FastifyRequest<{ Body: { esewa_id: string; pin: string } }>, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    app.logger.info({ userId: session.user.id, eseswaId: request.body.esewa_id }, 'Creating wallet');

    const existingWallet = await app.db.query.wallets.findFirst({
      where: eq(schema.wallets.userId, session.user.id),
    });

    if (existingWallet) {
      app.logger.warn({ userId: session.user.id }, 'Wallet already exists');
      return reply.status(409).send({ error: 'Wallet already exists' });
    }

    const pinHash = await bcrypt.hash(request.body.pin, 10);

    const [wallet] = await app.db
      .insert(schema.wallets)
      .values({
        userId: session.user.id,
        eseswaId: request.body.esewa_id,
        pinHash,
      })
      .returning();

    app.logger.info({ walletId: wallet.id }, 'Wallet created successfully');

    return reply.status(201).send({
      id: wallet.id,
      userId: wallet.userId,
      balance: wallet.balance,
      eseswaId: wallet.eseswaId,
      createdAt: wallet.createdAt,
    });
  });

  app.fastify.post<{ Body: { amount: number; pin: string } }>('/api/wallet/load', {
    schema: {
      description: 'Load money into wallet',
      tags: ['wallet'],
      body: {
        type: 'object',
        required: ['amount', 'pin'],
        properties: {
          amount: { type: 'number' },
          pin: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            senderWalletId: { type: ['string', 'null'] },
            receiverWalletId: { type: 'string' },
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
  }, async (request: FastifyRequest<{ Body: { amount: number; pin: string } }>, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    app.logger.info({ userId: session.user.id, amount: request.body.amount }, 'Loading wallet');

    const wallet = await app.db.query.wallets.findFirst({
      where: eq(schema.wallets.userId, session.user.id),
    });

    if (!wallet) {
      app.logger.warn({ userId: session.user.id }, 'Wallet not found');
      return reply.status(404).send({ error: 'Wallet not found' });
    }

    const pinMatch = await bcrypt.compare(request.body.pin, wallet.pinHash);
    if (!pinMatch) {
      app.logger.warn({ walletId: wallet.id }, 'Invalid PIN');
      return reply.status(401).send({ error: 'Invalid PIN' });
    }

    const referenceId = `TXN-${generateRandomId()}`;

    await app.db.transaction(async (tx) => {
      await tx
        .update(schema.wallets)
        .set({ balance: String(parseFloat(wallet.balance) + request.body.amount) })
        .where(eq(schema.wallets.id, wallet.id));

      await tx.insert(schema.transactions).values({
        receiverWalletId: wallet.id,
        type: 'load',
        amount: String(request.body.amount),
        status: 'completed',
        referenceId,
      });
    });

    app.logger.info({ walletId: wallet.id, referenceId }, 'Wallet loaded successfully');

    const [transaction] = await app.db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.referenceId, referenceId));

    return {
      id: transaction.id,
      senderWalletId: transaction.senderWalletId,
      receiverWalletId: transaction.receiverWalletId,
      type: transaction.type,
      amount: transaction.amount,
      description: transaction.description,
      status: transaction.status,
      referenceId: transaction.referenceId,
      createdAt: transaction.createdAt,
    };
  });

  app.fastify.post<{ Body: { receiver_esewa_id: string; amount: number; pin: string; description?: string } }>('/api/wallet/send', {
    schema: {
      description: 'Send money to another eSewa user',
      tags: ['wallet'],
      body: {
        type: 'object',
        required: ['receiver_esewa_id', 'amount', 'pin'],
        properties: {
          receiver_esewa_id: { type: 'string' },
          amount: { type: 'number' },
          pin: { type: 'string' },
          description: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            senderWalletId: { type: 'string' },
            receiverWalletId: { type: 'string' },
            type: { type: 'string' },
            amount: { type: 'string' },
            description: { type: ['string', 'null'] },
            status: { type: 'string' },
            referenceId: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        400: { type: 'object', properties: { error: { type: 'string' } } },
        401: { type: 'object', properties: { error: { type: 'string' } } },
        404: { type: 'object', properties: { error: { type: 'string' } } },
      },
    },
  }, async (request: FastifyRequest<{ Body: { receiver_esewa_id: string; amount: number; pin: string; description?: string } }>, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    app.logger.info({
      userId: session.user.id,
      receiverId: request.body.receiver_esewa_id,
      amount: request.body.amount,
    }, 'Sending money');

    const senderWallet = await app.db.query.wallets.findFirst({
      where: eq(schema.wallets.userId, session.user.id),
    });

    if (!senderWallet) {
      app.logger.warn({ userId: session.user.id }, 'Sender wallet not found');
      return reply.status(404).send({ error: 'Wallet not found' });
    }

    const pinMatch = await bcrypt.compare(request.body.pin, senderWallet.pinHash);
    if (!pinMatch) {
      app.logger.warn({ walletId: senderWallet.id }, 'Invalid PIN');
      return reply.status(401).send({ error: 'Invalid PIN' });
    }

    const receiverWallet = await app.db.query.wallets.findFirst({
      where: eq(schema.wallets.eseswaId, request.body.receiver_esewa_id),
    });

    if (!receiverWallet) {
      app.logger.warn({ eseswaId: request.body.receiver_esewa_id }, 'Receiver wallet not found');
      return reply.status(404).send({ error: 'Receiver not found' });
    }

    const senderBalance = parseFloat(senderWallet.balance);
    if (senderBalance < request.body.amount) {
      app.logger.warn({ walletId: senderWallet.id }, 'Insufficient balance');
      return reply.status(400).send({ error: 'Insufficient balance' });
    }

    const referenceId = `TXN-${generateRandomId()}`;

    await app.db.transaction(async (tx) => {
      await tx
        .update(schema.wallets)
        .set({ balance: String(senderBalance - request.body.amount) })
        .where(eq(schema.wallets.id, senderWallet.id));

      await tx
        .update(schema.wallets)
        .set({ balance: String(parseFloat(receiverWallet.balance) + request.body.amount) })
        .where(eq(schema.wallets.id, receiverWallet.id));

      await tx.insert(schema.transactions).values({
        senderWalletId: senderWallet.id,
        receiverWalletId: receiverWallet.id,
        type: 'send',
        amount: String(request.body.amount),
        description: request.body.description,
        status: 'completed',
        referenceId,
      });
    });

    app.logger.info({ referenceId, senderWalletId: senderWallet.id, receiverWalletId: receiverWallet.id }, 'Money sent successfully');

    const [transaction] = await app.db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.referenceId, referenceId));

    return {
      id: transaction.id,
      senderWalletId: transaction.senderWalletId,
      receiverWalletId: transaction.receiverWalletId,
      type: transaction.type,
      amount: transaction.amount,
      description: transaction.description,
      status: transaction.status,
      referenceId: transaction.referenceId,
      createdAt: transaction.createdAt,
    };
  });

  app.fastify.post<{ Body: { receiver_esewa_id: string; amount: number; pin: string; type: string; description?: string } }>('/api/wallet/pay', {
    schema: {
      description: 'Pay a merchant or service',
      tags: ['wallet'],
      body: {
        type: 'object',
        required: ['receiver_esewa_id', 'amount', 'pin', 'type'],
        properties: {
          receiver_esewa_id: { type: 'string' },
          amount: { type: 'number' },
          pin: { type: 'string' },
          type: { type: 'string', enum: ['payment', 'mobile_recharge', 'electricity', 'internet', 'ticket'] },
          description: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            senderWalletId: { type: 'string' },
            receiverWalletId: { type: 'string' },
            type: { type: 'string' },
            amount: { type: 'string' },
            description: { type: ['string', 'null'] },
            status: { type: 'string' },
            referenceId: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        400: { type: 'object', properties: { error: { type: 'string' } } },
        401: { type: 'object', properties: { error: { type: 'string' } } },
        404: { type: 'object', properties: { error: { type: 'string' } } },
      },
    },
  }, async (request: FastifyRequest<{ Body: { receiver_esewa_id: string; amount: number; pin: string; type: string; description?: string } }>, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    app.logger.info({
      userId: session.user.id,
      type: request.body.type,
      amount: request.body.amount,
    }, 'Processing payment');

    const senderWallet = await app.db.query.wallets.findFirst({
      where: eq(schema.wallets.userId, session.user.id),
    });

    if (!senderWallet) {
      app.logger.warn({ userId: session.user.id }, 'Sender wallet not found');
      return reply.status(404).send({ error: 'Wallet not found' });
    }

    const pinMatch = await bcrypt.compare(request.body.pin, senderWallet.pinHash);
    if (!pinMatch) {
      app.logger.warn({ walletId: senderWallet.id }, 'Invalid PIN');
      return reply.status(401).send({ error: 'Invalid PIN' });
    }

    const receiverWallet = await app.db.query.wallets.findFirst({
      where: eq(schema.wallets.eseswaId, request.body.receiver_esewa_id),
    });

    if (!receiverWallet) {
      app.logger.warn({ eseswaId: request.body.receiver_esewa_id }, 'Receiver wallet not found');
      return reply.status(404).send({ error: 'Receiver not found' });
    }

    const senderBalance = parseFloat(senderWallet.balance);
    if (senderBalance < request.body.amount) {
      app.logger.warn({ walletId: senderWallet.id }, 'Insufficient balance');
      return reply.status(400).send({ error: 'Insufficient balance' });
    }

    const referenceId = `TXN-${generateRandomId()}`;

    await app.db.transaction(async (tx) => {
      await tx
        .update(schema.wallets)
        .set({ balance: String(senderBalance - request.body.amount) })
        .where(eq(schema.wallets.id, senderWallet.id));

      await tx
        .update(schema.wallets)
        .set({ balance: String(parseFloat(receiverWallet.balance) + request.body.amount) })
        .where(eq(schema.wallets.id, receiverWallet.id));

      await tx.insert(schema.transactions).values({
        senderWalletId: senderWallet.id,
        receiverWalletId: receiverWallet.id,
        type: request.body.type,
        amount: String(request.body.amount),
        description: request.body.description,
        status: 'completed',
        referenceId,
      });
    });

    app.logger.info({ referenceId, type: request.body.type }, 'Payment processed successfully');

    const [transaction] = await app.db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.referenceId, referenceId));

    return {
      id: transaction.id,
      senderWalletId: transaction.senderWalletId,
      receiverWalletId: transaction.receiverWalletId,
      type: transaction.type,
      amount: transaction.amount,
      description: transaction.description,
      status: transaction.status,
      referenceId: transaction.referenceId,
      createdAt: transaction.createdAt,
    };
  });
}

function generateRandomId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
