
import { useEffect, useState } from 'react';
import api from '../../api/client';

export function Questions() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('ALL');
  const [showForm, setShowForm] = useState(false);

  const [topics, setTopics] = useState([]);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState({
    type: 'APTITUDE',
    topicId: '',
    band: '1',
    title: '',
    statement: '',
    timeLimitSec: '60',
    options: ['', '', '', ''],
    correctOption: '0',
    testCases: [
      { stdin: '', expectedOutput: '', sample: true },
      { stdin: '', expectedOutput: '', sample: true },
      { stdin: '', expectedOutput: '', sample: false },
      { stdin: '', expectedOutput: '', sample: false },
      { stdin: '', expectedOutput: '', sample: false },
      { stdin: '', expectedOutput: '', sample: false },
      { stdin: '', expectedOutput: '', sample: false },
    ],
  });

  async function fetchQuestions() {
    setLoading(true);
    setError('');

    try {
      const { data } = await api.get('/admin/questions');
      setQuestions(data);
    } catch {
      setError('Unable to load questions. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function fetchTopics() {
    try {
      const { data } = await api.get('/admin/questions/topics');
      setTopics(data);
    } catch {
      setFormError('Unable to load topics. Please try again.');
    }
  }

  useEffect(() => {
    fetchQuestions();
    fetchTopics();
  }, []);

  function updateField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function updateOption(index, value) {
    setForm((previous) => {
      const options = [...previous.options];
      options[index] = value;
      return { ...previous, options };
    });
  }

  function updateTestCase(index, field, value) {
    setForm((previous) => {
      const testCases = [...previous.testCases];
      testCases[index] = {
        ...testCases[index],
        [field]: value,
      };
      return { ...previous, testCases };
    });
  }

  function resetForm() {
    setForm({
      type: 'APTITUDE',
      topicId: '',
      band: '1',
      title: '',
      statement: '',
      timeLimitSec: '60',
      options: ['', '', '', ''],
      correctOption: '0',
      testCases: [
        { stdin: '', expectedOutput: '', sample: true },
        { stdin: '', expectedOutput: '', sample: true },
        { stdin: '', expectedOutput: '', sample: false },
        { stdin: '', expectedOutput: '', sample: false },
        { stdin: '', expectedOutput: '', sample: false },
        { stdin: '', expectedOutput: '', sample: false },
        { stdin: '', expectedOutput: '', sample: false },
      ],
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    setSuccess('');

    try {
      const payload = {
        type: form.type,
        topicId: Number(form.topicId),
        band: Number(form.band),
        title: form.title.trim(),
        statement: form.statement.trim(),
        timeLimitSec: Number(form.timeLimitSec),
      };

      if (form.type === 'APTITUDE') {
        payload.options = form.options;
        payload.correctOption = Number(form.correctOption);
      } else {
        payload.testCases = form.testCases;
      }

      const { data } = await api.post('/admin/questions', payload);

      setSuccess(`Question created successfully! ID: ${data.id}`);
      resetForm();
      await fetchQuestions();
      setShowForm(false);
    } catch (err) {
      setFormError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Unable to create question. Please check the fields and try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  const filteredQuestions = questions.filter((question) => {
    const matchesSearch = question.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesType = type === 'ALL' || question.type === type;

    return matchesSearch && matchesType;
  });

  const availableTopics = topics.filter(
    (topic) => topic.category ===
      (form.type === 'CODING' ? 'CODING' : topic.category) &&
      (form.type === 'CODING'
        ? topic.category === 'CODING'
        : ['LOGICAL', 'QUANT', 'VERBAL'].includes(topic.category))
  );

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">
            Question Management
          </h1>
          <p className="mt-2 text-slate-500">
            View and manage aptitude and coding questions.
          </p>
        </div>

        <button
          onClick={() => {
            setShowForm(!showForm);
            setFormError('');
            setSuccess('');
          }}
          className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
        >
          {showForm ? 'Close Form' : '+ Add Question'}
        </button>
      </div>

      {success && (
        <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
          {success}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 space-y-6 rounded-xl border bg-white p-6 shadow-sm"
        >
          <h2 className="text-xl font-bold text-slate-800">
            Create New Question
          </h2>

          {formError && (
            <div className="rounded-lg bg-red-50 p-3 text-red-600">
              {formError}
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Question Type
              <select
                value={form.type}
                onChange={(e) => {
                  updateField('type', e.target.value);
                  updateField('topicId', '');
                }}
                className="mt-2 w-full rounded-lg border p-3"
              >
                <option value="APTITUDE">Aptitude</option>
                <option value="CODING">Coding</option>
              </select>
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Topic
              <select
                required
                value={form.topicId}
                onChange={(e) => updateField('topicId', e.target.value)}
                className="mt-2 w-full rounded-lg border p-3"
              >
                <option value="">Select topic</option>
                {availableTopics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Difficulty
              <select
                value={form.band}
                onChange={(e) => updateField('band', e.target.value)}
                className="mt-2 w-full rounded-lg border p-3"
              >
                <option value="1">Easy</option>
                <option value="2">Medium</option>
                <option value="3">Hard</option>
              </select>
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Time Limit (seconds)
              <input
                type="number"
                min="1"
                required
                value={form.timeLimitSec}
                onChange={(e) => updateField('timeLimitSec', e.target.value)}
                className="mt-2 w-full rounded-lg border p-3"
              />
            </label>
          </div>

          <label className="block text-sm font-medium text-slate-700">
            Question Title
            <input
              required
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="Enter question title"
              className="mt-2 w-full rounded-lg border p-3"
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Question Description
            <textarea
              required
              rows="5"
              value={form.statement}
              onChange={(e) => updateField('statement', e.target.value)}
              placeholder="Enter the complete question..."
              className="mt-2 w-full rounded-lg border p-3"
            />
          </label>

          {form.type === 'APTITUDE' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-slate-800">
                Answer Options
              </h3>

              {form.options.map((option, index) => (
                <label
                  key={index}
                  className="block text-sm font-medium text-slate-700"
                >
                  Option {index + 1}
                  <input
                    required
                    value={option}
                    onChange={(e) => updateOption(index, e.target.value)}
                    className="mt-2 w-full rounded-lg border p-3"
                  />
                </label>
              ))}

              <label className="block text-sm font-medium text-slate-700">
                Correct Answer
                <select
                  value={form.correctOption}
                  onChange={(e) =>
                    updateField('correctOption', e.target.value)
                  }
                  className="mt-2 w-full rounded-lg border p-3"
                >
                  <option value="0">Option 1</option>
                  <option value="1">Option 2</option>
                  <option value="2">Option 3</option>
                  <option value="3">Option 4</option>
                </select>
              </label>
            </div>
          )}

          {form.type === 'CODING' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-slate-800">
                Coding Test Cases
              </h3>

              <p className="text-sm text-slate-500">
                Add at least 2 sample and 5 hidden test cases.
              </p>

              {form.testCases.map((test, index) => (
                <div
                  key={index}
                  className="space-y-3 rounded-lg border p-4"
                >
                  <div className="font-semibold text-slate-700">
                    Test Case {index + 1}
                  </div>

                  <label className="block text-sm">
                    Input
                    <textarea
                      required
                      value={test.stdin}
                      onChange={(e) =>
                        updateTestCase(index, 'stdin', e.target.value)
                      }
                      className="mt-2 w-full rounded-lg border p-3"
                    />
                  </label>

                  <label className="block text-sm">
                    Expected Output
                    <textarea
                      required
                      value={test.expectedOutput}
                      onChange={(e) =>
                        updateTestCase(index, 'expectedOutput', e.target.value)
                      }
                      className="mt-2 w-full rounded-lg border p-3"
                    />
                  </label>

                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={test.sample}
                      onChange={(e) =>
                        updateTestCase(index, 'sample', e.target.checked)
                      }
                    />
                    Sample test case
                  </label>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Question'}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setFormError('');
              }}
              className="rounded-lg border px-6 py-3 text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mb-6 flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search questions..."
          className="w-full max-w-md rounded-lg border bg-white px-4 py-3"
        />

        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-lg border bg-white px-4 py-3"
        >
          <option value="ALL">All Types</option>
          <option value="APTITUDE">Aptitude</option>
          <option value="CODING">Coding</option>
        </select>

        <button
          onClick={fetchQuestions}
          className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700"
        >
          Refresh
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-slate-100 text-sm text-slate-600">
            <tr>
              <th className="p-4">ID</th>
              <th className="p-4">Title</th>
              <th className="p-4">Type</th>
              <th className="p-4">Topic</th>
              <th className="p-4">Difficulty</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className="p-6 text-center">
                  Loading questions...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="6" className="p-6 text-center text-red-600">
                  {error}
                </td>
              </tr>
            ) : filteredQuestions.length === 0 ? (
              <tr>
                <td colSpan="6" className="p-6 text-center text-slate-500">
                  No questions found.
                </td>
              </tr>
            ) : (
              filteredQuestions.map((question) => (
                <tr key={question.id} className="border-t hover:bg-slate-50">
                  <td className="p-4">{question.id}</td>
                  <td className="p-4 font-medium">{question.title}</td>
                  <td className="p-4">{question.type}</td>
                  <td className="p-4">{question.topic_name}</td>
                  <td className="p-4">
                    {['', 'Easy', 'Medium', 'Hard'][question.band]}
                  </td>
                  <td className="p-4">
                    <span className={
                      question.active
                        ? 'rounded-full bg-green-100 px-3 py-1 text-xs text-green-700'
                        : 'rounded-full bg-red-100 px-3 py-1 text-xs text-red-700'
                    }>
                      {question.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-sm text-slate-500">
        Total questions displayed: {filteredQuestions.length}
      </p>
    </div>
  );
}
