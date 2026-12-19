import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LevelChart } from './LevelChart';

const sampleAnswers = [
  { seq: 1, topic: 'Arrays', phase: 'BURST', is_correct: true, level_before: 2.0, level_after: 2.0 },
  { seq: 2, topic: 'Strings', phase: 'LIVE', is_correct: false, level_before: 2.0, level_after: 1.5 },
  { seq: 3, topic: 'Trees', phase: 'LIVE', is_correct: true, level_before: 1.5, level_after: 1.85 },
];

function ChartHarness() {
  const [selected, setSelected] = useState(0);
  return <LevelChart answers={sampleAnswers} selected={selected} select={setSelected} />;
}

describe('LevelChart', () => {
  it('selects an answer when clicking a plotted point', async () => {
    const user = userEvent.setup();
    render(<ChartHarness />);

    expect(screen.getByText(/Level 2.00 → 2.00/)).toBeInTheDocument();

    const point2 = screen.getByRole('button', { name: /Inspect question 2: Strings, incorrect/i });
    await user.click(point2);

    expect(point2).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('combobox', { name: /Inspect answer/i })).toHaveValue('1');
    expect(screen.getByText(/Level 2.00 → 1.50/)).toBeInTheDocument();
  });

  it('supports keyboard selection with Enter and keeps the dropdown synced', async () => {
    const user = userEvent.setup();
    render(<ChartHarness />);

    const point3 = screen.getByRole('button', { name: /Inspect question 3: Trees, correct/i });
    point3.focus();
    await user.keyboard('{Enter}');

    expect(point3).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('combobox', { name: /Inspect answer/i })).toHaveValue('2');
    expect(screen.getByText(/Level 1.50 → 1.85/)).toBeInTheDocument();
  });

  it('updates the pressed point when selecting from the dropdown', async () => {
    const user = userEvent.setup();
    render(<ChartHarness />);

    await user.selectOptions(screen.getByRole('combobox', { name: /Inspect answer/i }), '2');

    expect(screen.getByRole('button', { name: /Inspect question 3/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Adaptive · Correct · Level 1.50 → 1.85/)).toBeInTheDocument();
  });
});
