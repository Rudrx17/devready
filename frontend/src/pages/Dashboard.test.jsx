import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Dashboard } from './Dashboard';

const mockGet = vi.fn();

vi.mock('../api/client', () => ({
  default: {
    get: (...args) => mockGet(...args),
  },
}));

function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

describe('Dashboard momentum and history filters', () => {
  beforeEach(() => {
    mockGet.mockReset();
    localStorage.clear();
  });

  it('computes streak and weekly goal progress and filters session history', async () => {
    const user = userEvent.setup();
    const sessions = [
      { id: 1, type: 'CODING', status: 'COMPLETED', proctored: false, started_at: daysAgo(0), deadline_at: daysAgo(0), answered: 6, correct: 5 },
      { id: 2, type: 'APTITUDE', status: 'COMPLETED', proctored: true, started_at: daysAgo(1), deadline_at: daysAgo(1), answered: 20, correct: 14 },
      { id: 3, type: 'CODING', status: 'TERMINATED', proctored: true, started_at: daysAgo(1), deadline_at: daysAgo(1), answered: 1, correct: 0 },
    ];
    mockGet.mockImplementation((path) => {
      if (path === '/sessions') return Promise.resolve({ data: sessions });
      return Promise.resolve({ data: { topics: [], answers: [] } });
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    expect(await screen.findByText('2 days')).toBeInTheDocument();
    expect(screen.getByText('2 / 3 rounds')).toBeInTheDocument();

    const filterGroup = within(screen.getByRole('group', { name: 'Filter session history' }));
    await user.click(filterGroup.getByRole('button', { name: 'Coding' }));
    expect(screen.getAllByText('Coding round')).toHaveLength(2);
    expect(screen.queryByText('Aptitude round')).not.toBeInTheDocument();

    await user.click(filterGroup.getByRole('button', { name: 'Terminated' }));
    expect(screen.getByText('Terminated', { selector: '.pc-badge' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('Search session history'), 'nonexistent');
    expect(screen.getByText('No rounds match this filter')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(screen.getByText('Aptitude round')).toBeInTheDocument();
  });
});
