import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthPage } from '../src/pages/AuthPage';

describe('AuthPage', () => {
  it('renders login form by default and toggles to registration form', async () => {
    const user = userEvent.setup();
    render(<AuthPage onLogin={vi.fn()} onRegister={vi.fn()} />);

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
  });

  it('submits login credentials and displays API error when login fails', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn().mockRejectedValue(new Error('Invalid email or password'));
    render(<AuthPage onLogin={onLogin} onRegister={vi.fn()} />);

    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(onLogin).toHaveBeenCalledWith('alice@example.com', 'wrongpass');
    expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();
  });
});
