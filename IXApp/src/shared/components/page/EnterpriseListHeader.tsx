import React from 'react';
import { Box } from '@mui/material';
import { DocumentHeader } from './DocumentHeader';
import { documentTypographySx } from './documentLayoutStyles';

export interface EnterpriseListHeaderProps {
  contextLabel: string;
  pageTitle?: string;
  viewLabel: string;
  onViewClick?: () => void;
  /** Inquiry layout: context caption above the current view name. */
  titleIsView?: boolean;
}

export const EnterpriseListHeader: React.FC<EnterpriseListHeaderProps> = ({
  contextLabel,
  pageTitle,
  viewLabel,
  titleIsView = false,
}) => (
  <Box
    sx={{
      px: { xs: 1, sm: 2.5 },
      pt: 0.25,
      color: 'text.primary',
      textAlign: 'start',
      flexShrink: 0,
      ...documentTypographySx,
      ...(titleIsView ? { '& h1': { fontSize: 22, fontWeight: 600 } } : {}),
    }}
  >
    <DocumentHeader
      title={titleIsView ? viewLabel : contextLabel}
      subtitle={titleIsView ? contextLabel : (pageTitle ?? contextLabel)}
      viewLabel={titleIsView ? undefined : viewLabel}
    />
  </Box>
);
