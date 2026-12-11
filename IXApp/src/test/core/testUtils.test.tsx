import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { render, screen } from '../testUtils';

function CacheProbe({ seed }: { seed?: string }): React.ReactElement {
  const client = useQueryClient();
  if (seed) client.setQueryData(['isolation-probe'], seed);
  return <span>{client.getQueryData<string>(['isolation-probe']) ?? 'empty'}</span>;
}

describe('test renderer', () => {
  it('uses a separate query cache for each render', () => {
    const first = render(<CacheProbe seed="first" />);
    expect(screen.getByText('first')).toBeInTheDocument();
    first.unmount();

    render(<CacheProbe />);
    expect(screen.getByText('empty')).toBeInTheDocument();
  });
});
