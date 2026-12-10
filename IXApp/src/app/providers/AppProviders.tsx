import React from 'react';
import { AuthProvider } from '@core/auth/AuthProvider';
import { QueryProvider } from './QueryProvider';
import { ThemeProvider } from './ThemeProvider';
import { LocalizationProvider } from './LocalizationProvider';
import { NotificationProvider } from './NotificationProvider';
import { ErrorBoundary } from '@core/errors/ErrorBoundary';
import type { QueryClient } from '@tanstack/react-query';

export const AppProviders: React.FC<{ children: React.ReactNode; queryClient?: QueryClient }> = ({
  children,
  queryClient,
}) => {
  return (
    <ErrorBoundary>
      <LocalizationProvider>
        <QueryProvider client={queryClient}>
          <AuthProvider>
            <ThemeProvider>
              <NotificationProvider>{children}</NotificationProvider>
            </ThemeProvider>
          </AuthProvider>
        </QueryProvider>
      </LocalizationProvider>
    </ErrorBoundary>
  );
};
