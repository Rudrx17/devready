import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PracticeNotebook } from './PracticeNotebook';

const mockGet = vi.fn();

vi.mock('../api/client', () => ({
  default: {
    get: (...args) => mockGet(...args),
    post: vi.fn(),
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
});
