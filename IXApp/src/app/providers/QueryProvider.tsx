import React from 'react';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { queryClient } from '@core/api/queryClient';

export { queryClient } from '@core/api/queryClient';

export const QueryProvider: React.FC<{ children: React.ReactNode; client?: QueryClient }> = ({
  children,
  client = queryClient,
}) => {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};
