import type { MimoSnapshot } from './types.ts';
import { displayLabel } from './utils/sanitize.ts';

const sanitizeLabel = (value: unknown) => displayLabel(value, 50, '...') || null;

function parseDateValue(value: unknown): Date | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) {
      return null;
    }
    const millis = value > 1e12 ? value : value * 1000;
    const date = new Date(millis);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof value === 'string' && value.trim()) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

function parseUpdatedAt(value: unknown): number | null {
  const date = parseDateValue(value);
  return date ? date.getTime() : null;
}

function parsePercentage(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return Math.round(Math.min(100, Math.max(0, value)));
}

function parseBalance(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return Math.round(value * 100) / 100;
}

export function parseMimoSnapshot(value: unknown, freshnessMs: number, now: number): MimoSnapshot | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const parsed = value as Record<string, unknown>;
  const updatedAt = parseUpdatedAt(parsed.updated_at);
  if (updatedAt === null) {
    return null;
  }

  if (now - updatedAt > freshnessMs) {
    return null;
  }

  const error = sanitizeLabel(parsed.error);
  if (error) {
    return {
      updated_at: parsed.updated_at as string | number,
      error,
    };
  }

  const usedPercentage = parsePercentage(parsed.used_percentage);
  const balance = parseBalance(parsed.balance);
  const planName = sanitizeLabel(parsed.plan_name);
  const usedAmount = sanitizeLabel(parsed.used_amount);
  const totalAmount = sanitizeLabel(parsed.total_amount);
  const balanceCurrency = sanitizeLabel(parsed.balance_currency);
  const expiresAt = parseDateValue(parsed.expires_at);

  if (
    usedPercentage === null
    && balance === null
    && !planName
  ) {
    return null;
  }

  return {
    updated_at: parsed.updated_at as string | number,
    plan_name: planName,
    used_percentage: usedPercentage,
    used_amount: usedAmount,
    total_amount: totalAmount,
    balance,
    balance_currency: balanceCurrency,
    expires_at: expiresAt?.toISOString() ?? null,
    error: null,
  };
}
