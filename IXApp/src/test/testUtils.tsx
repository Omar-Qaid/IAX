import React from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import { AppProviders } from '@app/providers/AppProviders';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient } from '@tanstack/react-query';

const customRender = (ui: React.ReactElement, options?: Omit<RenderOptions, 'wrapper'>) => {
  const queryClient = new QueryClient({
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
