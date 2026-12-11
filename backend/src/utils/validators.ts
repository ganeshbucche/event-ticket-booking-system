import { ValidationError } from '../errors/AppError.js';

export function parseRequiredString(value: unknown, fieldLabel: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${fieldLabel} is required`);
  }
  return value.trim();
}

export function parseIsoDateTime(value: unknown, fieldLabel: string): string {
  const raw = parseRequiredString(value, fieldLabel);
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${fieldLabel} must be a valid date and time`);
  }
  return parsed.toISOString();
}

export function parseNonNegativeNumber(value: unknown, fieldLabel: string): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (
    typeof value === 'boolean' ||
    value === '' ||
    value === null ||
    value === undefined ||
    !Number.isFinite(num) ||
    num < 0
  ) {
    throw new ValidationError(`${fieldLabel} must be a non-negative number`);
  }
  return num;
}

export function parseNonNegativeInteger(value: unknown, fieldLabel: string): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (
    typeof value === 'boolean' ||
    value === '' ||
    value === null ||
    value === undefined ||
    !Number.isInteger(num) ||
    num < 0
  ) {
    throw new ValidationError(`${fieldLabel} must be a whole number of at least 0`);
  }
  return num;
}

export function parseStrictPositiveInteger(value: unknown, fieldLabel: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new ValidationError(`${fieldLabel} must be a whole number of at least 1`);
  }
  return value;
}
