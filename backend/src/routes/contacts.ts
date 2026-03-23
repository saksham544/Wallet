import type { App } from '../index.js';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { eq } from 'drizzle-orm';
import * as schema from '../db/schema/schema.js';

export function registerContactRoutes(app: App) {
  const requireAuth = app.requireAuth();

  app.fastify.get('/api/contacts', {
    schema: {
      description: 'List saved contacts',
      tags: ['contacts'],
      response: {
        200: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              userId: { type: 'string' },
              name: { type: 'string' },
              eseswaId: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
        401: { type: 'object', properties: { error: { type: 'string' } } },
      },
    },
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    app.logger.info({ userId: session.user.id }, 'Fetching contacts');

    const contacts = await app.db.query.contacts.findMany({
      where: eq(schema.contacts.userId, session.user.id),
    });

    app.logger.info({ userId: session.user.id, count: contacts.length }, 'Contacts fetched');

    return contacts;
  });

  app.fastify.post<{ Body: { name: string; esewa_id: string } }>('/api/contacts', {
    schema: {
      description: 'Add a contact',
      tags: ['contacts'],
      body: {
        type: 'object',
        required: ['name', 'esewa_id'],
        properties: {
          name: { type: 'string' },
          esewa_id: { type: 'string' },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'string' },
            name: { type: 'string' },
            eseswaId: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        401: { type: 'object', properties: { error: { type: 'string' } } },
      },
    },
  }, async (request: FastifyRequest<{ Body: { name: string; esewa_id: string } }>, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    app.logger.info({ userId: session.user.id, eseswaId: request.body.esewa_id }, 'Adding contact');

    const [contact] = await app.db
      .insert(schema.contacts)
      .values({
        userId: session.user.id,
        name: request.body.name,
        eseswaId: request.body.esewa_id,
      })
      .returning();

    app.logger.info({ contactId: contact.id }, 'Contact added successfully');

    return reply.status(201).send({
      id: contact.id,
      userId: contact.userId,
      name: contact.name,
      eseswaId: contact.eseswaId,
      createdAt: contact.createdAt,
    });
  });

  app.fastify.delete<{ Params: { id: string } }>('/api/contacts/:id', {
    schema: {
      description: 'Delete a contact',
      tags: ['contacts'],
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
            success: { type: 'boolean' },
          },
        },
        401: { type: 'object', properties: { error: { type: 'string' } } },
        404: { type: 'object', properties: { error: { type: 'string' } } },
      },
    },
  }, async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const session = await requireAuth(request, reply);
    if (!session) return;

    app.logger.info({ userId: session.user.id, contactId: request.params.id }, 'Deleting contact');

    const contact = await app.db.query.contacts.findFirst({
      where: eq(schema.contacts.id, request.params.id),
    });

    if (!contact) {
      app.logger.warn({ contactId: request.params.id }, 'Contact not found');
      return reply.status(404).send({ error: 'Contact not found' });
    }

    if (contact.userId !== session.user.id) {
      app.logger.warn({ contactId: request.params.id, userId: session.user.id }, 'Unauthorized delete attempt');
      return reply.status(404).send({ error: 'Contact not found' });
    }

    await app.db.delete(schema.contacts).where(eq(schema.contacts.id, request.params.id));

    app.logger.info({ contactId: request.params.id }, 'Contact deleted successfully');

    return { success: true };
  });
}
