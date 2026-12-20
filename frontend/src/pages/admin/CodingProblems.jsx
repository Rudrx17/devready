
import { useEffect, useMemo, useState } from 'react';
import api from '../../api/client';

export function CodingProblems() {
  const [questions, setQuestions] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('ALL');
  const [topic, setTopic] = useState('ALL');

  const [selectedProblem, setSelectedProblem] = useState(null);
  const [modalType, setModalType] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const [form, setForm] = useState({
    topicId: '',
    band: '1',
    title: '',
    statement: '',
    timeLimitSec: '600',
    testCases: [],
  });

  // Convert API errors into readable messages
  function getErrorMessage(err, fallback) {
    const status = err.response?.status;
    const response = err.response?.data;

    console.error('API Error:', err);

    let details = '';

    if (typeof response === 'string') {
      details = response;
    } else if (response) {
      details =
        response.detail ||
        response.message ||
        response.error ||
        JSON.stringify(response);
    } else {
      details = err.message || 'No response from server';
    }

    return `Error ${status || 'Network'}: ${details || fallback}`;
  }

  // Load all questions
  async function fetchQuestions() {
    setLoading(true);
    setError('');

    try {
      const { data } = await api.get('/admin/questions');

      const codingQuestions = Array.isArray(data)
        ? data.filter((q) => q.type === 'CODING')
        : [];

      setQuestions(codingQuestions);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load coding problems.'));
    } finally {
      setLoading(false);
    }
  }

  // Load coding topics
  async function fetchTopics() {
    try {
      const { data } = await api.get('/admin/questions/topics');

      setTopics(
        Array.isArray(data)
          ? data.filter((item) => item.category === 'CODING')
          : []
      );
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to load coding topics.'));
    }
  }

  useEffect(() => {
    fetchQuestions();
    fetchTopics();
  }, []);

  // Search and filters
  const filteredQuestions = questions.filter((question) => {
    const title = (question.title || '').toLowerCase();
    const statement = (question.statement || '').toLowerCase();
    const keyword = search.toLowerCase();

    const matchesSearch =
      title.includes(keyword) || statement.includes(keyword);

    const matchesDifficulty =
      difficulty === 'ALL' || String(question.band) === difficulty;

    const matchesTopic =
      topic === 'ALL' || question.topic_name === topic;

    return matchesSearch && matchesDifficulty && matchesTopic;
  });

  const activeCount = questions.filter((q) => q.active).length;

  const topicNames = useMemo(
    () => [...new Set(questions.map((q) => q.topic_name).filter(Boolean))],
    [questions]
  );

  function difficultyName(band) {
    return ['', 'Easy', 'Medium', 'Hard'][band] || 'Unknown';
  }

  // Close modal
  function closeModal() {
    setSelectedProblem(null);
    setModalType('');
    setActionError('');
    setMessage('');
    setLoadingDetails(false);
  }

  // View or edit a coding problem
  async function openProblem(id, mode) {
    setActionError('');
    setMessage('');
    setSelectedProblem(null);
    setModalType('');
    setLoadingDetails(true);

    try {
      console.log('Loading coding problem:', id);

      const { data } = await api.get(`/admin/questions/${id}`);

      console.log('Coding problem response:', data);

      if (!data || typeof data !== 'object') {
        throw new Error('Invalid problem details received from server.');
      }

      setSelectedProblem(data);

      setForm({
        topicId: String(data.topic_id ?? data.topicId ?? ''),
        band: String(data.band ?? 1),
        title: data.title || '',
        statement: data.statement || '',
        timeLimitSec: String(data.time_limit_sec ?? data.timeLimitSec ?? 600),
        testCases: (data.testCases || data.test_cases || []).map((test) => ({
          id: test.id,
          stdin: test.stdin ?? '',
          expectedOutput:
            test.expected_output ?? test.expectedOutput ?? '',
          sample: Boolean(test.is_sample ?? test.sample),
        })),
      });

      setModalType(mode);
    } catch (err) {
      const errorMessage = getErrorMessage(
        err,
        'Unable to load problem details.'
      );

      setActionError(errorMessage);
    } finally {
      setLoadingDetails(false);
    }
  }

  // Update form fields
  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // Update test case
  function updateTestCase(index, field, value) {
    setForm((previous) => ({
      ...previous,
      testCases: previous.testCases.map((test, i) =>
        i === index ? { ...test, [field]: value } : test
      ),
    }));
  }

  // Add test case
  function addTestCase() {
    setForm((previous) => ({
      ...previous,
      testCases: [
        ...previous.testCases,
        {
          stdin: '',
          expectedOutput: '',
          sample: false,
        },
      ],
    }));
  }

  // Remove test case
  function removeTestCase(index) {
    setForm((previous) => ({
      ...previous,
      testCases: previous.testCases.filter((_, i) => i !== index),
    }));
  }

  // Save updated problem
  async function saveProblem(event) {
    event.preventDefault();

    if (!selectedProblem) return;

    setSaving(true);
    setActionError('');
    setMessage('');

    const samples = form.testCases.filter((test) => test.sample).length;
    const hidden = form.testCases.length - samples;

    if (samples < 2 || hidden < 5) {
      setActionError('Add at least 2 sample and 5 hidden test cases.');
      setSaving(false);
      return;
    }

    if (
      form.testCases.some(
        (test) => !test.stdin.trim() || !test.expectedOutput.trim()
      )
    ) {
      setActionError(
        'Please complete all test case inputs and expected outputs.'
      );
      setSaving(false);
      return;
    }

    try {
      await api.put(`/admin/questions/${selectedProblem.id}`, {
        type: 'CODING',
        topicId: Number(form.topicId),
        band: Number(form.band),
        title: form.title.trim(),
        statement: form.statement.trim(),
        timeLimitSec: Number(form.timeLimitSec),
        testCases: form.testCases.map((test) => ({
          stdin: test.stdin,
          expectedOutput: test.expectedOutput,
          sample: test.sample,
        })),
      });

      setMessage('Coding problem updated successfully.');

      await fetchQuestions();
      closeModal();
    } catch (err) {
      setActionError(
        getErrorMessage(err, 'Unable to update coding problem.')
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete problem
  async function deleteProblem(question) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${question.title}"?\n\nThis will also delete its test cases. This action cannot be undone.`
    );

    if (!confirmed) return;

    setActionError('');
    setMessage('');

    try {
      await api.delete(`/admin/questions/${question.id}`);

      setMessage(`"${question.title}" deleted successfully.`);

      await fetchQuestions();
    } catch (err) {
      setActionError(
        getErrorMessage(err, 'Unable to delete coding problem.')
      );
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">

      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">
            Coding Problems
          </h1>
          <p className="mt-2 text-slate-500">
            Manage and explore all coding challenges.
          </p>
        </div>

        <button
          onClick={fetchQuestions}
          disabled={loading}
          className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Success message */}
      {message && (
        <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
          {message}
        </div>
      )}

      {/* Error message */}
      {actionError && !modalType && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {actionError}
        </div>
      )}

      {/* Statistics */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Coding Problems</p>
          <p className="mt-2 text-3xl font-bold text-slate-800">
            {questions.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Active Problems</p>
          <p className="mt-2 text-3xl font-bold text-green-600">
            {activeCount}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Filtered Results</p>
          <p className="mt-2 text-3xl font-bold text-blue-600">
            {filteredQuestions.length}
          </p>
        </div>
      </div>

      {/* Search and filters */}
      <div className="mb-6 flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search coding problems..."
          className="w-full max-w-md rounded-lg border bg-white px-4 py-3"
        />

        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-lg border bg-white px-4 py-3"
        >
          <option value="ALL">All Difficulties</option>
          <option value="1">Easy</option>
          <option value="2">Medium</option>
          <option value="3">Hard</option>
        </select>

        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="rounded-lg border bg-white px-4 py-3"
        >
          <option value="ALL">All Topics</option>
          {topicNames.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {/* Problems table */}
      <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-slate-100 text-sm text-slate-600">
            <tr>
              <th className="p-4">ID</th>
              <th className="p-4">Problem Title</th>
              <th className="p-4">Topic</th>
              <th className="p-4">Difficulty</th>
              <th className="p-4">Time Limit</th>
              <th className="p-4">Status</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="p-6 text-center">
                  Loading coding problems...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="7" className="p-6 text-center text-red-600">
                  {error}
                </td>
              </tr>
            ) : filteredQuestions.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-6 text-center text-slate-500">
                  No coding problems found.
                </td>
              </tr>
            ) : (
              filteredQuestions.map((question) => (
                <tr
                  key={question.id}
                  className="border-t hover:bg-slate-50"
                >
                  <td className="p-4">{question.id}</td>

                  <td className="p-4 font-medium">
                    {question.title}
                  </td>

                  <td className="p-4">
                    {question.topic_name}
                  </td>

                  <td className="p-4">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      {difficultyName(question.band)}
                    </span>
                  </td>

                  <td className="p-4">
                    {question.time_limit_sec} sec
                  </td>

                  <td className="p-4">
                    <span
                      className={
                        question.active
                          ? 'rounded-full bg-green-100 px-3 py-1 text-xs text-green-700'
                          : 'rounded-full bg-red-100 px-3 py-1 text-xs text-red-700'
                      }
                    >
                      {question.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>

                  <td className="p-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => openProblem(question.id, 'view')}
                        disabled={loadingDetails}
                        className="rounded-md bg-slate-100 px-3 py-2 text-sm text-slate-700 hover:bg-slate-200 disabled:opacity-50"
                      >
                        View
                      </button>

                      <button
                        onClick={() => openProblem(question.id, 'edit')}
                        disabled={loadingDetails}
                        className="rounded-md bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => deleteProblem(question)}
                        className="rounded-md bg-red-600 px-3 py-2 text-sm text-white hover:bg-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-sm text-slate-500">
        Showing {filteredQuestions.length} of {questions.length} coding problems.
      </p>

      {/* Loading details */}
      {loadingDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="rounded-xl bg-white p-6 shadow-xl">
            Loading problem details...
          </div>
        </div>
      )}

      {/* Error when loading details */}
      {actionError && !modalType && !loadingDetails && (
        <div className="fixed bottom-5 right-5 z-50 max-w-lg rounded-lg border border-red-200 bg-white p-4 text-red-700 shadow-lg">
          {actionError}
          <button
            onClick={() => setActionError('')}
            className="ml-3 font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* View and Edit Modal */}
      {modalType && selectedProblem && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl">

            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800">
                {modalType === 'edit'
                  ? 'Edit Coding Problem'
                  : 'Problem Details'}
              </h2>

              <button
                onClick={closeModal}
                className="rounded-lg px-3 py-2 text-xl text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            {actionError && (
              <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {actionError}
              </div>
            )}

            {/* View mode */}
            {modalType === 'view' ? (
              <div className="space-y-5">

                <div>
                  <p className="text-sm text-slate-500">Problem title</p>
                  <h3 className="text-xl font-semibold">
                    {selectedProblem.title}
                  </h3>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-sm text-slate-500">Topic</p>
                    <p className="font-medium">
                      {selectedProblem.topic_name}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">Difficulty</p>
                    <p className="font-medium">
                      {difficultyName(selectedProblem.band)}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">Time limit</p>
                    <p className="font-medium">
                      {selectedProblem.time_limit_sec} sec
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-sm text-slate-500">
                    Problem description
                  </p>
                  <div className="whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-slate-700">
                    {selectedProblem.statement}
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 font-semibold">Test Cases</h3>

                  <div className="space-y-3">
                    {(selectedProblem.testCases || []).map((test, index) => (
                      <div
                        key={test.id ?? index}
                        className="rounded-lg border p-4"
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="font-medium">
                            Test Case {index + 1}
                          </span>

                          <span
                            className={
                              test.is_sample
                                ? 'rounded-full bg-green-100 px-3 py-1 text-xs text-green-700'
                                : 'rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700'
                            }
                          >
                            {test.is_sample ? 'Sample' : 'Hidden'}
                          </span>
                        </div>

                        <p className="text-xs text-slate-500">Input</p>
                        <pre className="mb-2 whitespace-pre-wrap rounded bg-slate-50 p-2 text-sm">
                          {test.stdin}
                        </pre>

                        <p className="text-xs text-slate-500">
                          Expected output
                        </p>
                        <pre className="whitespace-pre-wrap rounded bg-slate-50 p-2 text-sm">
                          {test.expected_output ?? test.expectedOutput}
                        </pre>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={closeModal}
                  className="rounded-lg bg-slate-800 px-5 py-3 text-white hover:bg-slate-900"
                >
                  Close
                </button>
              </div>
            ) : (

              /* Edit mode */
              <form onSubmit={saveProblem} className="space-y-5">

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Problem title
                  </label>

                  <input
                    required
                    value={form.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    className="w-full rounded-lg border px-4 py-3"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Problem description
                  </label>

                  <textarea
                    required
                    rows={5}
                    value={form.statement}
                    onChange={(e) =>
                      updateField('statement', e.target.value)
                    }
                    className="w-full rounded-lg border px-4 py-3"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Topic
                    </label>

                    <select
                      required
                      value={form.topicId}
                      onChange={(e) =>
                        updateField('topicId', e.target.value)
                      }
                      className="w-full rounded-lg border px-3 py-3"
                    >
                      <option value="">Select topic</option>

                      {topics.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Difficulty
                    </label>

                    <select
                      value={form.band}
                      onChange={(e) =>
                        updateField('band', e.target.value)
                      }
                      className="w-full rounded-lg border px-3 py-3"
                    >
                      <option value="1">Easy</option>
                      <option value="2">Medium</option>
                      <option value="3">Hard</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Time limit (seconds)
                    </label>

                    <input
                      required
                      type="number"
                      min="1"
                      value={form.timeLimitSec}
                      onChange={(e) =>
                        updateField('timeLimitSec', e.target.value)
                      }
                      className="w-full rounded-lg border px-3 py-3"
                    />
                  </div>
                </div>

                {/* Test case editor */}
                <div className="border-t pt-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">Test Cases</h3>
                      <p className="text-sm text-slate-500">
                        Minimum 2 sample and 5 hidden test cases.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={addTestCase}
                      className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
                    >
                      + Add Test Case
                    </button>
                  </div>

                  {form.testCases.map((test, index) => (
                    <div
                      key={index}
                      className="mb-4 rounded-xl border p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <h4 className="font-medium">
                          Test Case {index + 1}
                        </h4>

                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={test.sample}
                              onChange={(e) =>
                                updateTestCase(
                                  index,
                                  'sample',
                                  e.target.checked
                                )
                              }
                            />
                            Sample test
                          </label>

                          <button
                            type="button"
                            onClick={() => removeTestCase(index)}
                            className="text-sm font-medium text-red-600 hover:text-red-800"
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-sm text-slate-600">
                            Input
                          </label>

                          <textarea
                            required
                            rows={3}
                            value={test.stdin}
                            onChange={(e) =>
                              updateTestCase(index, 'stdin', e.target.value)
                            }
                            className="w-full rounded-lg border px-3 py-2"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-sm text-slate-600">
                            Expected output
                          </label>

                          <textarea
                            required
                            rows={3}
                            value={test.expectedOutput}
                            onChange={(e) =>
                              updateTestCase(
                                index,
                                'expectedOutput',
                                e.target.value
                              )
                            }
                            className="w-full rounded-lg border px-3 py-2"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Form buttons */}
                <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-lg border px-5 py-3 text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
