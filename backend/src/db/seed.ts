import { createApplication } from "@specific-dev/framework";
import * as appSchema from './schema/schema.js';
import * as authSchema from './schema/auth-schema.js';
import bcrypt from 'bcrypt';
import { eq, and } from 'drizzle-orm';

const schema = { ...appSchema, ...authSchema };
const app = await createApplication(schema);

// Hash PIN
async function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, 10);
}

async function seed() {
  try {
    app.logger.info('Starting seed...');

    // Create users
    const users = [
      {
        id: 'user_ram',
        name: 'Ram Sharma',
        email: 'ram@demo.com',
        phone: '9841000001',
      },
      {
        id: 'user_sita',
        name: 'Sita Thapa',
        email: 'sita@demo.com',
        phone: '9841000002',
      },
      {
        id: 'user_hari',
        name: 'Hari Poudel',
        email: 'hari@demo.com',
        phone: '9841000003',
      },
    ];

    // Check and insert users
    for (const user of users) {
      const existing = await app.db.query.user.findFirst({
        where: eq(authSchema.user.id, user.id),
      });

      if (!existing) {
        await app.db.insert(authSchema.user).values({
          id: user.id,
          name: user.name,
          email: user.email,
          emailVerified: true,
        });
        app.logger.info({ userId: user.id }, 'User created');
      }
    }

    // Create wallets
    const pinHash = await hashPin('1234');
    const walletConfigs = [
      { userId: 'user_ram', eseswaId: '9841000001', balance: '5250.00' },
      { userId: 'user_sita', eseswaId: '9841000002', balance: '12800.50' },
      { userId: 'user_hari', eseswaId: '9841000003', balance: '3100.75' },
    ];

    const walletIds: Record<string, string> = {};

    for (const config of walletConfigs) {
      const existing = await app.db.query.wallets.findFirst({
        where: eq(appSchema.wallets.userId, config.userId),
      });

      if (!existing) {
        const [wallet] = await app.db
          .insert(appSchema.wallets)
          .values({
            userId: config.userId,
            eseswaId: config.eseswaId,
            balance: config.balance,
            pinHash,
          })
          .returning();
        walletIds[config.userId] = wallet.id;
        app.logger.info({ walletId: wallet.id }, 'Wallet created');
      } else {
        walletIds[config.userId] = existing.id;
      }
    }

    // Helper function to generate reference ID
    function generateReferenceId(): string {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let result = '';
      for (let i = 0; i < 8; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return `TXN-${result}`;
    }

    // Create transactions (realistic dates spread over past 30 days)
    const baseDate = new Date();
    const transactions = [
      {
        senderWalletId: null,
        receiverWalletId: walletIds['user_ram'],
        type: 'load',
        amount: '2000.00',
        description: null,
        status: 'completed',
        daysAgo: 28,
      },
      {
        senderWalletId: walletIds['user_ram'],
        receiverWalletId: walletIds['user_sita'],
        type: 'send',
        amount: '500.00',
        description: 'Birthday gift',
        status: 'completed',
        daysAgo: 25,
      },
      {
        senderWalletId: walletIds['user_sita'],
        receiverWalletId: walletIds['user_hari'],
        type: 'send',
        amount: '1500.00',
        description: 'Rent payment',
        status: 'completed',
        daysAgo: 22,
      },
      {
        senderWalletId: walletIds['user_hari'],
        receiverWalletId: walletIds['user_hari'],
        type: 'mobile_recharge',
        amount: '200.00',
        description: null,
        status: 'completed',
        daysAgo: 20,
      },
      {
        senderWalletId: walletIds['user_ram'],
        receiverWalletId: walletIds['user_ram'],
        type: 'electricity',
        amount: '1200.00',
        description: 'Monthly electricity bill',
        status: 'completed',
        daysAgo: 18,
      },
      {
        senderWalletId: null,
        receiverWalletId: walletIds['user_sita'],
        type: 'load',
        amount: '5000.00',
        description: null,
        status: 'completed',
        daysAgo: 15,
      },
      {
        senderWalletId: walletIds['user_hari'],
        receiverWalletId: walletIds['user_ram'],
        type: 'send',
        amount: '800.00',
        description: null,
        status: 'completed',
        daysAgo: 12,
      },
      {
        senderWalletId: walletIds['user_sita'],
        receiverWalletId: walletIds['user_sita'],
        type: 'internet',
        amount: '999.00',
        description: 'ISP monthly charge',
        status: 'completed',
        daysAgo: 10,
      },
      {
        senderWalletId: walletIds['user_ram'],
        receiverWalletId: walletIds['user_ram'],
        type: 'ticket',
        amount: '350.00',
        description: 'Movie ticket',
        status: 'completed',
        daysAgo: 8,
      },
      {
        senderWalletId: walletIds['user_sita'],
        receiverWalletId: walletIds['user_ram'],
        type: 'send',
        amount: '2000.00',
        description: null,
        status: 'completed',
        daysAgo: 5,
      },
      {
        senderWalletId: null,
        receiverWalletId: walletIds['user_hari'],
        type: 'load',
        amount: '1500.00',
        description: null,
        status: 'completed',
        daysAgo: 3,
      },
      {
        senderWalletId: walletIds['user_ram'],
        receiverWalletId: walletIds['user_ram'],
        type: 'mobile_recharge',
        amount: '100.00',
        description: null,
        status: 'completed',
        daysAgo: 1,
      },
    ];

    for (const txn of transactions) {
      const referenceId = generateReferenceId();
      const existingTxn = await app.db.query.transactions.findFirst({
        where: eq(appSchema.transactions.referenceId, referenceId),
      });

      if (!existingTxn) {
        const createdAt = new Date(baseDate);
        createdAt.setDate(createdAt.getDate() - txn.daysAgo);

        await app.db.insert(appSchema.transactions).values({
          senderWalletId: txn.senderWalletId,
          receiverWalletId: txn.receiverWalletId,
          type: txn.type,
          amount: txn.amount,
          description: txn.description,
          status: txn.status,
          referenceId,
          createdAt,
        });
        app.logger.info({ referenceId, type: txn.type }, 'Transaction created');
      }
    }

    // Create contacts
    const contacts = [
      { userId: 'user_ram', name: 'Sita Thapa', eseswaId: '9841000002' },
      { userId: 'user_ram', name: 'Hari Poudel', eseswaId: '9841000003' },
      { userId: 'user_sita', name: 'Ram Sharma', eseswaId: '9841000001' },
    ];

    for (const contact of contacts) {
      const existing = await app.db.query.contacts.findFirst({
        where: and(
          eq(appSchema.contacts.userId, contact.userId),
          eq(appSchema.contacts.eseswaId, contact.eseswaId)
        ),
      });

      if (!existing) {
        await app.db.insert(appSchema.contacts).values(contact);
        app.logger.info({ userId: contact.userId, eseswaId: contact.eseswaId }, 'Contact created');
      }
    }

    app.logger.info('Seed completed successfully');
  } catch (error) {
    app.logger.error({ err: error }, 'Seed failed');
    throw error;
  } finally {
    process.exit(0);
  }
}

await seed();
