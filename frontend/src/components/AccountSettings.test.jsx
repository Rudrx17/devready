import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountSettings } from './AccountSettings';

const mockPut = vi.fn();
const mockUpdateUser = vi.fn();

vi.mock('../api/client', () => ({
  default: {
    put: (...args) => mockPut(...args),
  },
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 1, email: 'student@example.com', fullName: 'Ankita', yearOfStudy: 4 },
    updateUser: mockUpdateUser,
  }),
}));

describe('AccountSettings', () => {
  beforeEach(() => {
    mockPut.mockReset();
    mockUpdateUser.mockReset();
  });

  it('updates profile details and syncs auth context', async () => {
    const user = userEvent.setup();
    mockPut.mockResolvedValueOnce({ data: { id: 1, email: 'student@example.com', fullName: 'Ankita Utture', yearOfStudy: 4 } });
    render(<AccountSettings />);

    const nameInput = screen.getByLabelText('Full name');
    await user.clear(nameInput);
    await user.type(nameInput, '  Ankita Utture  ');
    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    expect(mockPut).toHaveBeenCalledWith('/me', { fullName: 'Ankita Utture', yearOfStudy: 4 });
    expect(mockUpdateUser).toHaveBeenCalledWith({ id: 1, email: 'student@example.com', fullName: 'Ankita Utture', yearOfStudy: 4 });
    expect(await screen.findByText('Profile details updated.')).toBeInTheDocument();
  });

  it('blocks mismatched new passwords before sending a request', async () => {
    const user = userEvent.setup();
    render(<AccountSettings />);

    await user.type(screen.getByLabelText('Current password'), 'oldpass123');
    await user.type(screen.getByLabelText('New password'), 'newpass123');
    await user.type(screen.getByLabelText('Confirm new password'), 'different123');
    await user.click(screen.getByRole('button', { name: 'Update password' }));

    expect(screen.getByRole('alert')).toHaveTextContent('New passwords do not match.');
    expect(mockPut).not.toHaveBeenCalled();
  });

  it('calls /me/password and clears inputs on success', async () => {
    const user = userEvent.setup();
    mockPut.mockResolvedValueOnce({ data: {} });
    render(<AccountSettings />);

    const current = screen.getByLabelText('Current password');
    const next = screen.getByLabelText('New password');
    const confirm = screen.getByLabelText('Confirm new password');

    await user.type(current, 'oldpass123');
    await user.type(next, 'newpass123');
    await user.type(confirm, 'newpass123');
    await user.click(screen.getByRole('button', { name: 'Update password' }));

    expect(mockPut).toHaveBeenCalledWith('/me/password', { currentPassword: 'oldpass123', newPassword: 'newpass123' });
    expect(await screen.findByText('Password updated successfully.')).toBeInTheDocument();
    expect(current).toHaveValue('');
    expect(next).toHaveValue('');
    expect(confirm).toHaveValue('');
  });
});
