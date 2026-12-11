import React from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import { AppProviders } from '@app/providers/AppProviders';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient } from '@tanstack/react-query';

// Each render gets its own QueryClient unless a test passes the one it seeded.
const customRender = (
  ui: React.ReactElement,
  { queryClient: seeded, ...options }: Omit<RenderOptions, 'wrapper'> & { queryClient?: QueryClient } = {}
) => {
  const queryClient =
    seeded ??
    new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
  const AllTheProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <MemoryRouter>
      <AppProviders queryClient={queryClient}>{children}</AppProviders>
    </MemoryRouter>
  );
  return render(ui, { wrapper: AllTheProviders, ...options });
};

export { screen, fireEvent, waitFor } from '@testing-library/dom';
export { act } from '@testing-library/react';
export { customRender as render };
