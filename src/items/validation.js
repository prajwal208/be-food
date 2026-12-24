import { validationError } from '../errors.js';

const isText = (value) => typeof value === 'string' && value.trim() !== '';

// Returns only known fields, so a client-supplied userId is dropped.
export function parseNewItem(body) {
  const { name, quantity, unit, notes } = body ?? {};

  if (!isText(name) || !isText(unit) || !Number.isFinite(quantity) || quantity <= 0) {
    throw validationError('Name and unit are required; quantity must be greater than zero.');
  }
  if (notes != null && typeof notes !== 'string') {
    throw validationError('Notes must be text.');
  }

  return { name: name.trim(), quantity, unit: unit.trim(), notes: notes?.trim() ?? '' };
}
