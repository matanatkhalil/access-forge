import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import jwt from 'jsonwebtoken';

const { clientQueryMock, connectMock, releaseMock } = vi.hoisted(() => ({
  clientQueryMock: vi.fn(),
  connectMock: vi.fn(),
  releaseMock: vi.fn(),
}));

vi.mock('../db/db.js', () => ({
  default: {
    connect: connectMock,
    query: vi.fn(),
  },
}));

import boardsRouter from './boards.js';

describe('POST /api/aac/boards', () => {
  let server;

  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', 'test-jwt-secret');
    clientQueryMock.mockReset();
    clientQueryMock.mockImplementation(async (query) => {
      if (query === 'BEGIN' || query === 'ROLLBACK') {
        return { rows: [] };
      }
      if (query.includes('INSERT INTO boards')) {
        return { rows: [{ id: 42, title: 'Test board' }] };
      }
      throw new Error(`Unexpected database query: ${query}`);
    });
    connectMock.mockResolvedValue({
      query: clientQueryMock,
      release: releaseMock,
    });
  });

  afterEach(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
      server = null;
    }
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it('returns 400 and rolls back when a tile has no label', async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/aac', boardsRouter);

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));

    const { port } = server.address();
    const token = jwt.sign({ userId: 7 }, process.env.JWT_SECRET);
    const response = await fetch(`http://127.0.0.1:${port}/api/aac/boards`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Test board',
        tiles: [{ iconName: 'Check', color: '#16a34a' }],
      }),
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      message: 'Each tile must have a label and iconName',
    });
    expect(clientQueryMock).toHaveBeenCalledWith('ROLLBACK');
    expect(clientQueryMock).not.toHaveBeenCalledWith('COMMIT');
    expect(releaseMock).toHaveBeenCalledOnce();
  });
});
