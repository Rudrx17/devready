import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionTest } from './SessionTest';

const mockGet = vi.fn();
const mockPost = vi.fn();

vi.mock('../api/client', () => ({
  default: {
    get: (...args) => mockGet(...args),
    post: (...args) => mockPost(...args),
  },
}));

vi.mock('../components/CodeEditor', () => ({
  default: ({ value, onChange, options }) => (
    <textarea
      aria-label="Mock code editor"
      data-font-size={options?.fontSize}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));

const codingRound = {
  status: 'IN_PROGRESS',
  type: 'CODING',
  phase: 'BURST',
  proctored: false,
  deadline: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
  serverTime: new Date().toISOString(),
  number: 1,
  limit: 6,
  question: {
    id: 5,
    band: 1,
    topic: 'Arrays',
    title: 'Sum of array',
    statement: 'Print the sum.',
    options: [],
    samples: [{ stdin: '2\n1 2\n', expected_output: '3\n' }],
  },
};

describe('SessionTest coding workspace', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockPost.mockReset();
    sessionStorage.clear();
  });

  it('runs custom stdin via /code/run-custom and supports font size and clear output controls', async () => {
    const user = userEvent.setup();
    mockGet.mockResolvedValueOnce({ data: codingRound });
    mockPost.mockResolvedValueOnce({ data: { verdict: 'Accepted', stdout: '42\n', stderr: '', compilerOutput: '' } });

    render(
      <MemoryRouter initialEntries={['/session/1']}>
        <Routes>
          <Route path="/session/:id" element={<SessionTest />} />
        </Routes>
      </MemoryRouter>,
    );

    const editor = await screen.findByLabelText('Mock code editor');
    expect(editor).toHaveAttribute('data-font-size', '14');
    await user.click(screen.getByRole('button', { name: 'Increase font size' }));
    expect(editor).toHaveAttribute('data-font-size', '16');

    await user.type(screen.getByLabelText('Custom input (optional)'), '10 32');
    await user.click(screen.getByRole('button', { name: /Run custom input/i }));

    expect(mockPost).toHaveBeenCalledWith('/code/run-custom', expect.objectContaining({
      sessionId: 1,
      questionId: 5,
      language: 'python',
      stdin: '10 32',
    }));
    expect(await screen.findByRole('heading', { name: 'Custom input · Accepted' })).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Clear output/i }));
    expect(screen.queryByRole('heading', { name: 'Custom input · Accepted' })).not.toBeInTheDocument();
  });
});
