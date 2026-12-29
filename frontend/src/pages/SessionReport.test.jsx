import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionReport } from './SessionReport';

const mockGet = vi.fn();

vi.mock('../api/client', () => ({
  default: {
    get: (...args) => mockGet(...args),
  },
}));

const sampleReport = {
  session: { type: 'APTITUDE', status: 'COMPLETED', started_at: '2026-12-10T10:00:00Z', phase: 'LIVE', level: 2.15 },
  weak_topics: ['Quantitative Aptitude'],
  strong_topics: ['Logical Reasoning'],
  behaviours: [],
  next_steps: 'Practise 5 band 2 questions on Quantitative Aptitude.',
  generated_by: 'TEMPLATE',
  topics: [
    { id: 1, name: 'Quantitative Aptitude', attempts: 2, solved: 0 },
    { id: 2, name: 'Logical Reasoning', attempts: 1, solved: 1 },
  ],
  answers: [
    {
      submission_id: 50,
      question_id: 101,
      skill: 'Percentages',
      seq: 1,
      phase: 'BURST',
      level_before: 2.0,
      level_after: 2.0,
      topic: 'Quantitative Aptitude',
      title: 'Quantitative Aptitude',
      statement: 'What is 20% off 500?',
      chosen_option: '402',
      worked_solution: 'Multiply 500 by 0.8 to get 400.',
      band: 2,
      is_correct: false,
      time_taken_ms: 12000,
      run_count: 0,
      compile_errors: 0,
      tle_count: 0,
    },
    {
      submission_id: 51,
      skill: null,
      seq: 2,
      phase: 'LIVE',
      level_before: 2.0,
      level_after: 2.15,
      topic: 'Logical Reasoning',
      title: 'Logical Reasoning',
      statement: 'Sequence term?',
      chosen_option: '16',
      worked_solution: null,
      band: 1,
      is_correct: true,
      time_taken_ms: 8000,
      run_count: 0,
      compile_errors: 0,
      tle_count: 0,
    },
  ],
  events: [{ name: 'Quantitative Aptitude', note: 'Topic estimate logged.' }],
  integrity: [],
};

describe('SessionReport', () => {
  beforeEach(() => {
    mockGet.mockReset();
  });

  it('renders summary, recommendation, and filters answer review to missed questions', async () => {
    const user = userEvent.setup();
    mockGet.mockImplementation((path) => {
      if (path === '/bookmarks') return Promise.resolve({ data: [] });
      return Promise.resolve({ data: sampleReport });
    });

    render(
      <MemoryRouter initialEntries={['/session/9/report']}>
        <Routes>
          <Route path="/session/:id/report" element={<SessionReport />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText('50% accuracy')).toBeInTheDocument();
    const recommendation = screen.getByRole('region', { name: /Practise percentages/i });
    expect(within(recommendation).getByRole('link', { name: /Practise percentages/i })).toHaveAttribute('href', '/notebook/50');
    expect(screen.getByText(/Q1 · Quantitative Aptitude/)).toBeInTheDocument();
    expect(screen.getByText(/Q2 · Logical Reasoning/)).toBeInTheDocument();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter answer review' }), 'Missed answers');

    expect(screen.getByText(/Q1 · Quantitative Aptitude/)).toBeInTheDocument();
    expect(screen.queryByText(/Q2 · Logical Reasoning/)).not.toBeInTheDocument();
  });

  it('shows proctored termination banner and readable integrity labels', async () => {
    mockGet.mockImplementation((path) => {
      if (path === '/bookmarks') return Promise.resolve({ data: [] });
      return Promise.resolve({
        data: {
          ...sampleReport,
          session: {
            ...sampleReport.session,
            status: 'TERMINATED',
            proctored: true,
            termination_reason: 'FULLSCREEN_EXIT',
          },
          integrity: [
            { type: 'CAMERA_OFF', severity: 'REVIEW', count: 1 },
            { type: 'PROCTORING_TERMINATED', severity: 'HIGH', count: 1 },
          ],
        },
      });
    });

    render(
      <MemoryRouter initialEntries={['/session/12/report']}>
        <Routes>
          <Route path="/session/:id/report" element={<SessionReport />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Round terminated by proctoring rule')).toBeInTheDocument();
    expect(screen.getByText(/Reason: Exited fullscreen/i)).toBeInTheDocument();
    expect(screen.getByText('Proctored')).toBeInTheDocument();
    expect(screen.getByText(/Camera turned off · REVIEW · 1/i)).toBeInTheDocument();
    expect(screen.getByText(/Round ended by proctoring rule · HIGH · 1/i)).toBeInTheDocument();
  });

  it('prints report and displays saved source code for coding rounds', async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    mockGet.mockImplementation((path) => {
      if (path === '/bookmarks') return Promise.resolve({ data: [] });
      return Promise.resolve({
        data: {
          ...sampleReport,
          session: { ...sampleReport.session, type: 'CODING', proctored: false },
          answers: [{
            ...sampleReport.answers[0],
            skill: null,
            title: 'Sum of array',
            topic: 'Arrays',
            language: 'python',
            source_code: 'print(sum(map(int, input().split())))',
            passed_tests: 7,
            total_tests: 7,
            is_correct: true,
          }],
        },
      });
    });

    render(
      <MemoryRouter initialEntries={['/session/15/report']}>
        <Routes>
          <Route path="/session/:id/report" element={<SessionReport />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole('button', { name: /Download \/ Print PDF/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Submitted code (python)')).toBeInTheDocument();
    expect(screen.getByText('print(sum(map(int, input().split())))')).toBeInTheDocument();
    printSpy.mockRestore();
  });
});
