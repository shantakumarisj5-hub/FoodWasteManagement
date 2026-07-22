import '@testing-library/jest-dom';
import { vi } from 'vitest';
import React from 'react';

// Global navigation mock for test assertions
export const mockNavigate = vi.fn();

// Global mock database response state
export const mockDatabaseResponse = {
  donations: [],
  profiles: [],
  messages: []
};

// Mock react-router-dom globally with full router support
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    Link: ({ children, to }) => React.createElement('a', { href: to }, children),
    useNavigate: () => mockNavigate,
    useLocation: () => ({ pathname: '/' }),
  };
});

// A robust mocked query builder to support Supabase chains and table-specific responses
const createQueryBuilder = (table) => {
  const builder = {
    eq: vi.fn().mockImplementation(() => builder),
    or: vi.fn().mockImplementation(() => builder),
    order: vi.fn().mockImplementation(() => builder),
    single: vi.fn().mockImplementation(() => {
      const list = mockDatabaseResponse[table] || [];
      return Promise.resolve({ data: list[0] || null, error: null });
    }),
    then: (onfulfilled) => {
      const list = mockDatabaseResponse[table] || [];
      return Promise.resolve({ data: list, error: null }).then(onfulfilled);
    },
    catch: (onrejected) => {
      const list = mockDatabaseResponse[table] || [];
      return Promise.resolve({ data: list, error: null }).catch(onrejected);
    },
  };
  return builder;
};

// Mock Supabase Client and its full API
vi.mock('../config/supabaseClient', () => {
  return {
    supabase: {
      auth: {
        signUp: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
        signInWithPassword: vi.fn().mockResolvedValue({ data: { session: {} }, error: null }),
        signOut: vi.fn().mockResolvedValue({ error: null }),
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
        onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
      },
      from: vi.fn().mockImplementation((table) => ({
        select: vi.fn().mockImplementation(() => createQueryBuilder(table)),
        insert: vi.fn().mockResolvedValue({ error: null }),
        update: vi.fn().mockImplementation(() => createQueryBuilder(table)),
      })),
      rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
      channel: vi.fn().mockReturnValue({
        on: vi.fn().mockReturnThis(),
        subscribe: vi.fn(),
      }),
      removeChannel: vi.fn(),
    },
  };
});
