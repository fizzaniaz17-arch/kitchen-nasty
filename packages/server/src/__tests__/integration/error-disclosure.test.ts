import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import logger from '../../lib/logger.js';

vi.mock('../../lib/db.js', () => {
  const location = { findMany: vi.fn(), count: vi.fn() };
  const prisma = { location };
  return { default: prisma, prisma };
});

import prisma from '../../lib/db.js';

const app = createApp();

describe('Unhandled error disclosure', () => {
  const internalError = new Error(
    'PrismaClientKnownRequestError at D:\\agent\\_work\\kitchen-nasty\\node_modules\\@prisma\\client\\runtime\\library.js',
  );
  const logError = vi.spyOn(logger, 'error');

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.location.count).mockResolvedValueOnce(0);
    vi.mocked(prisma.location.findMany).mockRejectedValueOnce(internalError);
  });

  it('returns a generic 500 while keeping the internal diagnostic in server logs', async () => {
    const response = await request(app).get('/api/locations');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ success: false, error: 'Internal Server Error' });
    expect(JSON.stringify(response.body)).not.toMatch(/Prisma|node_modules|kitchen-nasty|D:/);
    expect(logError).toHaveBeenCalledWith({ err: internalError }, 'Unhandled error');
  });
});
