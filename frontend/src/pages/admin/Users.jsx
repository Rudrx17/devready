
import { useEffect, useState } from 'react';
import api from '../../api/client';

export function Users() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedUser, setSelectedUser] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({
    full_name: '',
    email: '',
    year_of_study: '',
  });
  const [saving, setSaving] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(null);

  async function fetchUsers(keyword = '') {
    setLoading(true);
    setError('');

    try {
      const { data } = await api.get('/admin/users', {
  params: { search: keyword },
});

console.log('USERS API DATA:', JSON.stringify(data, null, 2));
setUsers(data);
    } catch (err) {
      setError('Unable to load users. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    fetchUsers(search);
  }

  async function viewUser(id) {
    setDetailsLoading(true);
    setSelectedUser(null);

    try {
      const { data } = await api.get(`/admin/users/${id}`);
      setSelectedUser(data);
    } catch (err) {
      alert('Unable to load user details.');
    } finally {
      setDetailsLoading(false);
    }
  }

  function openEdit(user) {
    setEditingUser(user);
    setEditForm({
      full_name: user.full_name || '',
      email: user.email || '',
      year_of_study: user.year_of_study ?? '',
    });
  }

  async function saveUser(e) {
    e.preventDefault();

    if (!editingUser) return;

    setSaving(true);

    try {
      const { data } = await api.put(
        `/admin/users/${editingUser.id}`,
        {
          full_name: editForm.full_name,
          email: editForm.email,
          year_of_study: editForm.year_of_study === ''
            ? null
            : Number(editForm.year_of_study),
        }
      );

      setUsers((previous) =>
        previous.map((user) =>
          user.id === editingUser.id ? data : user
        )
      );

      setEditingUser(null);
      alert('User updated successfully!');
    } catch (err) {
      const message =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Unable to update user. Please try again.';

      alert(message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleUserStatus(user) {
    const newStatus = !user.active;
    const action = newStatus ? 'activate' : 'deactivate';

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${user.full_name}'s account?`
    );

    if (!confirmed) return;

    setStatusUpdating(user.id);

    try {
      const { data } = await api.patch(
        `/admin/users/${user.id}/status`,
        { active: newStatus }
      );

      setUsers((previous) =>
        previous.map((item) =>
          item.id === user.id ? data : item
        )
      );

      if (selectedUser?.id === user.id) {
        setSelectedUser(data);
      }

      alert(`User account ${action}d successfully!`);
    } catch (err) {
      const message =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        `Unable to ${action} this account.`;

      alert(message);
    } finally {
      setStatusUpdating(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <h1 className="text-3xl font-bold text-slate-800">
        User Management
      </h1>

      <p className="mt-2 mb-8 text-slate-500">
        View and manage registered DevReady users.
      </p>

      <form onSubmit={handleSearch} className="mb-6 flex gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          className="w-full max-w-md rounded-lg border bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
        />

        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700"
        >
          Search
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-slate-100 text-sm text-slate-600">
            <tr>
              <th className="p-4">ID</th>
              <th className="p-4">Full Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Role</th>
              <th className="p-4">Year</th>
              <th className="p-4">Status</th>
              <th className="p-4">Registered</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="8" className="p-6 text-center">
                  Loading users...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="8" className="p-6 text-center text-red-600">
                  {error}
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan="8" className="p-6 text-center text-slate-500">
                  No users found.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id} className="border-t hover:bg-slate-50">
                  <td className="p-4">{user.id}</td>
                  <td className="p-4 font-medium">{user.full_name}</td>
                  <td className="p-4">{user.email}</td>

                  <td className="p-4">
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                      {user.role}
                    </span>
                  </td>

                  <td className="p-4">
                    {user.year_of_study ?? '—'}
                  </td>

                  <td className="p-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        user.active
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {user.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>

                  <td className="p-4">
                    {new Date(user.created_at).toLocaleDateString()}
                  </td>

                  <td className="p-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => viewUser(user.id)}
                        className="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700"
                      >
                        View
                      </button>

                      <button
                        onClick={() => openEdit(user)}
                        className="rounded-lg bg-amber-500 px-3 py-2 text-sm text-white hover:bg-amber-600"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => toggleUserStatus(user)}
                        disabled={statusUpdating === user.id}
                        className={`rounded-lg px-3 py-2 text-sm text-white disabled:opacity-50 ${
                          user.active
                            ? 'bg-red-600 hover:bg-red-700'
                            : 'bg-green-600 hover:bg-green-700'
                        }`}
                      >
                        {statusUpdating === user.id
                          ? 'Updating...'
                          : user.active
                            ? 'Deactivate'
                            : 'Activate'}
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
        Total users displayed: {users.length}
      </p>

      {(selectedUser || detailsLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">
                User Details
              </h2>

              <button
                onClick={() => setSelectedUser(null)}
                className="text-2xl text-slate-500"
              >
                ×
              </button>
            </div>

            {detailsLoading ? (
              <p className="py-8 text-center">
                Loading user details...
              </p>
            ) : selectedUser ? (
              <div className="space-y-4">
                {[
                  ['User ID', selectedUser.id],
                  ['Full Name', selectedUser.full_name],
                  ['Email', selectedUser.email],
                  ['Role', selectedUser.role],
                  ['Year of Study', selectedUser.year_of_study ?? 'Not provided'],
                  ['Account Status', selectedUser.active ? 'Active' : 'Inactive'],
                  ['Registered', new Date(selectedUser.created_at).toLocaleString()],
                ].map(([label, value]) => (
                  <div key={label} className="border-b pb-3">
                    <p className="text-sm text-slate-500">{label}</p>
                    <p className="font-medium text-slate-800">{value}</p>
                  </div>
                ))}
              </div>
            ) : null}

            <button
              onClick={() => setSelectedUser(null)}
              className="mt-6 w-full rounded-lg bg-slate-200 px-4 py-3 font-medium text-slate-700"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={saveUser}
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">
                Edit User
              </h2>

              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-2xl text-slate-500"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Full Name
                </label>

                <input
                  required
                  value={editForm.full_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, full_name: e.target.value })
                  }
                  className="w-full rounded-lg border px-4 py-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Email
                </label>

                <input
                  required
                  type="email"
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm({ ...editForm, email: e.target.value })
                  }
                  className="w-full rounded-lg border px-4 py-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Year of Study
                </label>

                <select
                  value={editForm.year_of_study}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      year_of_study: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border px-4 py-3"
                >
                  <option value="">Not provided</option>
                  {[1, 2, 3, 4, 5, 6].map((year) => (
                    <option key={year} value={year}>
                      Year {year}
                    </option>
                  ))}
                </select>
              </div>

              <p className="text-xs text-slate-500">
                User role, password and registration date cannot be changed here.
              </p>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="flex-1 rounded-lg bg-slate-200 px-4 py-3 font-medium"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
