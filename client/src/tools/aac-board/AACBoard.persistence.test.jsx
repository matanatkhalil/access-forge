import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import AACBoard from './AACBoard';

describe('AACBoard persistence', () => {
  let boards;
  let nextBoardId;
  let mockFetch;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('token', 'test-token');
    boards = [
      {
        id: 1,
        title: 'Default Board',
        isDefault: true,
        tiles: [
          {
            id: 1,
            label: 'Eat',
            iconName: 'Utensils',
            color: '#f97316',
            positionIndex: 0,
          },
        ],
      },
    ];
    nextBoardId = 2;

    mockFetch = vi.fn(async (_url, options = {}) => {
      if (!options.method || options.method === 'GET') {
        return {
          ok: true,
          json: async () => JSON.parse(JSON.stringify(boards)),
        };
      }

      if (options.method === 'POST') {
        const { title, tiles } = JSON.parse(options.body);
        const id = nextBoardId++;
        boards.push({
          id,
          title,
          isDefault: false,
          tiles: tiles.map((tile, index) => ({
            ...tile,
            id: index + 1,
            boardId: id,
            positionIndex: index,
          })),
        });
        return { ok: true, json: async () => ({ boardId: id }) };
      }

      throw new Error(`Unexpected request method: ${options.method}`);
    });

    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('shows a saved board again after the page is reloaded', async () => {
    const { unmount } = render(<AACBoard />);

    fireEvent.click(await screen.findByRole('button', { name: /new board/i }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Board title' }), {
      target: { value: 'Refresh Board' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add tile/i }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tile label' }), {
      target: { value: 'Persisted tile' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Utensils' }));
    fireEvent.click(screen.getByRole('button', { name: 'Color #dc2626' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save tile' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Board' }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/aac/boards',
        expect.objectContaining({ method: 'POST' })
      );
    });
    expect(await screen.findByRole('button', { name: /^persisted tile$/i })).toBeInTheDocument();

    unmount();
    render(<AACBoard />);

    expect(await screen.findByRole('button', { name: /refresh board/i })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /^persisted tile$/i })).toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/aac/boards',
      expect.objectContaining({ method: 'POST' })
    );
  }, 15000);
});
