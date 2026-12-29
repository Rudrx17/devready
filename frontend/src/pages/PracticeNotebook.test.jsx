import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PracticeNotebook } from './PracticeNotebook';

const mockGet = vi.fn();
const mockDelete = vi.fn();

vi.mock('../api/client', () => ({
  default: {
    get: (...args) => mockGet(...args),
    post: vi.fn(),
    delete: (...args) => mockDelete(...args),
  },
}));

function renderNotebook(path = '/notebook') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/notebook/:id?" element={<PracticeNotebook />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('PracticeNotebook', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockDelete.mockReset();
  });

  it('shows the empty prompt when there are no missed notebook items', async () => {
    mockGet.mockResolvedValueOnce({ data: [] });
    renderNotebook();

    expect(await screen.findByText('Build your notebook')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Choose a round' })).toHaveAttribute('href', '/session/new?track=aptitude');
  });

  it('groups in-progress items separately from saved questions', async () => {
    mockGet.mockResolvedValueOnce({
      data: [
        { id: 10, session_id: 3, skill: 'Percentages', statement: 'Discount question', completed: 0, pending: true },
        { id: 11, session_id: 2, skill: 'Work rates', statement: 'Workers question', completed: 1, pending: false },
      ],
    });
    renderNotebook();

    expect(await screen.findByRole('heading', { name: /In progress/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Saved questions/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Discount question/i })).toHaveAttribute('href', '/notebook/10');
    expect(screen.getByRole('link', { name: /Workers question/i })).toHaveAttribute('href', '/notebook/11');
  });

  it('loads and removes saved bookmarks from the Saved bookmarks tab', async () => {
    const user = userEvent.setup();
    mockGet.mockImplementation((path) => {
      if (path === '/bookmarks') {
        return Promise.resolve({
          data: [{
            question_id: 42,
            topic: 'Arrays',
            title: 'Sum of array',
            type: 'CODING',
            band: 1,
            statement: 'Sum the integers.',
            note: 'Use 64-bit integer.',
            updated_at: '2026-12-20T10:00:00Z',
          }],
        });
      }
      return Promise.resolve({ data: [] });
    });
    mockDelete.mockResolvedValueOnce({});
    renderNotebook();

    await user.click(screen.getByRole('tab', { name: /Saved bookmarks/i }));

    expect(await screen.findByText('Sum of array')).toBeInTheDocument();
    expect(screen.getByText('Use 64-bit integer.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Remove/i }));
    expect(mockDelete).toHaveBeenCalledWith('/bookmarks/42');
    expect(await screen.findByText('No bookmarks yet')).toBeInTheDocument();
  });
});
