import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountForm } from './AccountForm';

const mockLogin = vi.fn();
const mockRegister = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    login: mockLogin,
    register: mockRegister,
  }),
}));

function renderForm(path, create = false) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={path} element={<AccountForm create={create} />} />
        <Route path="/dashboard" element={<div>Dashboard destination</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('AccountForm', () => {
  beforeEach(() => {
    mockLogin.mockReset();
    mockRegister.mockReset();
  });

  it('toggles password visibility without submitting the form', async () => {
    const user = userEvent.setup();
    renderForm('/login');

    const input = screen.getByLabelText('Password');
    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(input).toHaveAttribute('type', 'password');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggle);
    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute('aria-pressed', 'true');
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('trims email and navigates to dashboard after sign-in', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValueOnce({ id: 1 });
    renderForm('/login');

    await user.type(screen.getByLabelText('Email'), '  student@example.com  ');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(mockLogin).toHaveBeenCalledWith('student@example.com', 'secret123');
    expect(await screen.findByText('Dashboard destination')).toBeInTheDocument();
  });

  it('surfaces whitespace-only full name error during registration', async () => {
    const user = userEvent.setup();
    renderForm('/register', true);

    await user.type(screen.getByLabelText('Full name'), '   ');
    await user.type(screen.getByLabelText('Email'), 'new@example.com');
    await user.type(screen.getByLabelText('Password'), 'strongpass1');
    await user.click(screen.getByRole('button', { name: 'Register' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Enter your full name.');
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('shows API error messages returned on failed sign-in', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValueOnce({ response: { data: { message: 'Invalid email or password' } } });
    renderForm('/login');

    await user.type(screen.getByLabelText('Email'), 'student@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });
});
