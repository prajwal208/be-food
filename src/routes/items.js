import express, { Router } from 'express';
import { notFound } from '../errors.js';
import { parseNewItem } from '../items/validation.js';
import { requireAuth } from '../middleware/auth.js';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Per the API contract, only the create response includes userId.
const withoutOwner = ({ userId, ...item }) => item;

export function createItemsRouter({ getUser, itemsForToken }) {
  const router = Router();

  router.use(requireAuth({ getUser, itemsForToken }));
  router.use(express.json());

  router.param('itemId', (req, res, next, itemId) => {
    next(UUID.test(itemId) ? undefined : notFound('Item not found.'));
  });

  router.post('/', async (req, res) => {
    res.status(201).json(await req.items.create(req.userId, parseNewItem(req.body)));
  });

  router.get('/', async (req, res) => {
    const list = await req.items.list(req.userId);
    res.json({ items: list.map(withoutOwner) });
  });

  router.get('/:itemId', async (req, res) => {
    const item = await req.items.get(req.userId, req.params.itemId);
    if (!item) throw notFound('Item not found.');
    res.json(withoutOwner(item));
  });

  router.delete('/:itemId', async (req, res) => {
    if (!(await req.items.remove(req.userId, req.params.itemId))) throw notFound('Item not found.');
    res.json({ message: 'Item deleted' });
  });

  return router;
}
