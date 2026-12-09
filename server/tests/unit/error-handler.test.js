import { afterEach, describe, expect, it, vi } from 'vitest';

// Le serveur se comporte comme en production (c'est là que les messages étaient masqués)
vi.mock('../../src/config/env.js', () => ({ env: { NODE_ENV: 'production' } }));

const { errorHandler } = await import('../../src/middlewares/errorHandler.js');
const { HttpError } = await import('../../src/utils/HttpError.js');

function fakeRes() {
  const res = { headers: {} };
  res.status = vi.fn((code) => Object.assign(res, { statusCode: code }));
  res.json = vi.fn((body) => Object.assign(res, { body }));
  res.set = vi.fn((name, value) => {
    res.headers[name] = value;
    return res;
  });
  return res;
}

function handle(err) {
  const res = fakeRes();
  errorHandler(err, {}, res, () => {});
  return res;
}

afterEach(() => vi.restoreAllMocks());

describe('errorHandler en production', () => {
  it('garde la phrase prévue d’une HttpError 502 (Open Food Facts surchargé)', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = handle(
      new HttpError(502, 'Open Food Facts est surchargé pour le moment, réessaie dans un instant'),
    );
    expect(res.statusCode).toBe(502);
    expect(res.body.error.message).toBe(
      'Open Food Facts est surchargé pour le moment, réessaie dans un instant',
    );
  });

  it('masque le détail d’un plantage imprévu', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = handle(new Error('relation "foods" does not exist'));
    expect(res.statusCode).toBe(500);
    expect(res.body.error.message).toBe('Erreur serveur');
  });

  it('envoie le délai d’attente d’une limite atteinte', () => {
    const error = new HttpError(
      429,
      'Open Food Facts est très demandé en ce moment, réessaie dans une minute',
    );
    error.retryAfter = 42;
    const res = handle(error);
    expect(res.statusCode).toBe(429);
    expect(res.headers['Retry-After']).toBe('42');
    expect(res.body.error.message).toMatch(/très demandé/);
  });
});
