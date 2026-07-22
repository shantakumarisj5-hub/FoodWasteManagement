import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import { useAuth } from '../context/AuthContext';

// Mock Auth Context
vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

describe('Authentication Components UX & Validations', () => {
  it('Login page renders all inputs and handles sign in trigger', async () => {
    const mockSignIn = vi.fn().mockResolvedValue({ data: {}, error: null });
    useAuth.mockReturnValue({
      user: null,
      userProfile: null,
      signIn: mockSignIn,
      signUp: vi.fn(),
    });

    render(<Login />);

    const emailInput = screen.getByPlaceholderText('name@organization.com');
    const passwordInput = screen.getByPlaceholderText('••••••••');
    const submitBtn = screen.getByRole('button', { name: /Sign In/i });

    fireEvent.change(emailInput, { target: { value: 'restaurant@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith('restaurant@example.com', 'password123');
    });
  });

  it('Login page triggers validation error on empty fields', async () => {
    useAuth.mockReturnValue({
      user: null,
      userProfile: null,
      signIn: vi.fn(),
      signUp: vi.fn(),
    });

    render(<Login />);
    const submitBtn = screen.getByRole('button', { name: /Sign In/i });
    
    // Use submit on the form directly to bypass browser HTML5 validation checks
    fireEvent.submit(submitBtn.closest('form'));

    expect(screen.getByText(/Please enter both email and password/i)).toBeInTheDocument();
  });

  it('Register page shows password strength indicator and validates matching passwords', async () => {
    const mockSignUp = vi.fn();
    useAuth.mockReturnValue({
      user: null,
      userProfile: null,
      signIn: vi.fn(),
      signUp: mockSignUp,
    });

    render(<Register />);

    const nameInput = screen.getByPlaceholderText(/Royal Palace Hotel/i);
    const addressInput = screen.getByPlaceholderText(/PB Road/i);
    const phoneInput = screen.getByPlaceholderText(/9876543210/i);
    const emailInput = screen.getByPlaceholderText('name@organization.com');
    const passwordInput = screen.getByPlaceholderText('At least 8 characters');
    const confirmInput = screen.getByPlaceholderText('Repeat your password');
    const submitBtn = screen.getByRole('button', { name: /Register/i });

    // Try submitting empty - bypass JSDOM HTML5 validations
    fireEvent.submit(submitBtn.closest('form'));
    expect(screen.getByText(/Please complete all required fields/i)).toBeInTheDocument();

    // Fill valid metadata
    fireEvent.change(nameInput, { target: { value: 'Bistro Hub' } });
    fireEvent.change(addressInput, { target: { value: 'Main St 101' } });
    fireEvent.change(phoneInput, { target: { value: '1234567890' } });
    fireEvent.change(emailInput, { target: { value: 'bistro@example.com' } });

    // Set short password
    fireEvent.change(passwordInput, { target: { value: 'short' } });
    expect(screen.getByText(/Too Short/i)).toBeInTheDocument();

    // Match password mismatch
    fireEvent.change(passwordInput, { target: { value: 'strongPass123' } });
    fireEvent.change(confirmInput, { target: { value: 'mismatchPass' } });
    fireEvent.submit(submitBtn.closest('form'));
    expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();

    // Check strength indicator updates to strong
    expect(screen.getByText(/Strong Password/i)).toBeInTheDocument();
  });
});
