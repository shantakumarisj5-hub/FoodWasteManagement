import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../components/routes/ProtectedRoute';
import DashboardHub from '../pages/dashboard/DashboardHub';
import { useAuth } from '../context/AuthContext';
import { mockNavigate } from './setup';

// Mock Auth Context
vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

describe('Route Guarding & Role Redirection', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  it('ProtectedRoute redirects to /login when user is unauthenticated', () => {
    useAuth.mockReturnValue({
      user: null,
      userProfile: null,
      loading: false,
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Dashboard Page</div>} />
          </Route>
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByText('Dashboard Page')).not.toBeInTheDocument();
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('DashboardHub redirects to /dashboard/restaurant when user has restaurant role', async () => {
    useAuth.mockReturnValue({
      user: { id: 'restaurant-user-id' },
      userProfile: { role: 'restaurant', verificationStatus: 'verified' },
      loading: false,
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<DashboardHub />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard/restaurant', { replace: true });
    });
  });

  it('DashboardHub redirects to /dashboard/ngo when user has ngo role', async () => {
    useAuth.mockReturnValue({
      user: { id: 'ngo-user-id' },
      userProfile: { role: 'ngo', verificationStatus: 'verified' },
      loading: false,
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<DashboardHub />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard/ngo', { replace: true });
    });
  });
});
