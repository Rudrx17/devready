import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookmarkControl } from './BookmarkControl';

const mockPut = vi.fn();
const mockDelete = vi.fn();

vi.mock('../api/client', () => ({
  default: {
    put: (...args) => mockPut(...args),
    delete: (...args) => mockDelete(...args),
  },
}));

describe('BookmarkControl', () => {
  beforeEach(() => {
    mockPut.mockReset();
    mockDelete.mockReset();
  });

  it('saves a bookmark with a note and calls onSaved', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    mockPut.mockResolvedValueOnce({ data: { question_id: 7, note: 'Watch overflow' } });

    render(<BookmarkControl questionId={7} saved={null} onSaved={onSaved} onRemoved={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /Bookmark & note/i }));
    await user.type(screen.getByLabelText('Personal note'), '  Watch overflow  ');
    await user.click(screen.getByRole('button', { name: 'Save note' }));

    expect(mockPut).toHaveBeenCalledWith('/bookmarks/7', { note: 'Watch overflow' });
    expect(onSaved).toHaveBeenCalledWith({ question_id: 7, note: 'Watch overflow' });
  });

  it('removes an existing bookmark and calls onRemoved', async () => {
    const user = userEvent.setup();
    const onRemoved = vi.fn();
    mockDelete.mockResolvedValueOnce({});

    render(<BookmarkControl questionId={7} saved={{ question_id: 7, note: 'Old note' }} onSaved={vi.fn()} onRemoved={onRemoved} />);

    expect(screen.getByText('Old note')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Bookmarked/i }));
    await user.click(screen.getByRole('button', { name: /Remove/i }));

    expect(mockDelete).toHaveBeenCalledWith('/bookmarks/7');
    expect(onRemoved).toHaveBeenCalledWith(7);
  });
});
