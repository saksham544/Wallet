import { createApplication } from "@specific-dev/framework";
import * as appSchema from './db/schema/schema.js';
import * as authSchema from './db/schema/auth-schema.js';
import { registerWalletRoutes } from './routes/wallet.js';
import { registerTransactionRoutes } from './routes/transactions.js';
import { registerContactRoutes } from './routes/contacts.js';
import { registerLookupRoutes } from './routes/lookup.js';

const schema = { ...appSchema, ...authSchema };

export const app = await createApplication(schema);

export type App = typeof app;

app.withAuth();

// Register routes AFTER app is created
registerWalletRoutes(app);
registerTransactionRoutes(app);
registerContactRoutes(app);
registerLookupRoutes(app);

await app.run();
app.logger.info('Application running');
