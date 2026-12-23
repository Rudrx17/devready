import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NewSession } from './NewSession';

const mockPost = vi.fn();

vi.mock('../api/client', () => ({
  default: {
    post: (...args) => mockPost(...args),
  },
}));

function renderNewSession() {
  return render(
    <MemoryRouter initialEntries={['/session/new']}>
      <Routes>
        <Route path="/session/new" element={<NewSession />} />
        <Route path="/session/:id" element={<div>Session destination</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('NewSession', () => {
  beforeEach(() => {
    mockPost.mockReset();
  });

  it('starts a practice round by default with proctored set to false', async () => {
    const user = userEvent.setup();
    mockPost.mockResolvedValueOnce({ data: { id: 7 } });
    renderNewSession();

    await user.click(screen.getByRole('button', { name: /Start coding/i }));

    expect(mockPost).toHaveBeenCalledWith('/sessions', { type: 'CODING', proctored: false });
    expect(await screen.findByText('Session destination')).toBeInTheDocument();
  });

  it('lets the learner switch to proctored mode before starting', async () => {
    const user = userEvent.setup();
    mockPost.mockResolvedValueOnce({ data: { id: 8 } });
    renderNewSession();

    await user.click(screen.getByRole('radio', { name: /Proctored mode/i }));
    await user.click(screen.getByRole('button', { name: /Start proctored aptitude/i }));

    expect(mockPost).toHaveBeenCalledWith('/sessions', { type: 'APTITUDE', proctored: true });
    expect(await screen.findByText('Session destination')).toBeInTheDocument();
  });
});
