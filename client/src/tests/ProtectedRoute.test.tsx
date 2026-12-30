import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import ProtectedRoute from '../components/ProtectedRoute';
import { useAuth } from '../context/AuthContext';

vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const mockUseAuth = vi.mocked(useAuth);

beforeEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function renderProtectedRoute(
  role: 'admin' | 'customer' | null,
  loading = false
) {
  mockUseAuth.mockReturnValue({
    user: role
      ? { id: 1, email: 'test@example.com', role }
      : null,
    loading,
  } as ReturnType<typeof useAuth>);

  return render(
    <MemoryRouter initialEntries={['/protected']}>
      <Routes>
        <Route
          path="/protected"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <div>Admin Dashboard</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div>Login Page</div>} />
        <Route
          path="/unauthorized"
          element={<div>Unauthorized Page</div>}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProtectedRoute', () => {
  it('should display a loading message while authentication is pending', () => {
    renderProtectedRoute(null, true);

    expect(
      screen.getByText('Yükleniyor, lütfen bekleyin')
    ).toBeInTheDocument();
  });

  it('should redirect unauthenticated users to login', () => {
    renderProtectedRoute(null);

    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('should redirect customers away from admin routes', () => {
    renderProtectedRoute('customer');

    expect(
      screen.getByText('Unauthorized Page')
    ).toBeInTheDocument();
  });

  it('should allow admins to access protected content', () => {
    renderProtectedRoute('admin');

    expect(
      screen.getByText('Admin Dashboard')
    ).toBeInTheDocument();
  });
});