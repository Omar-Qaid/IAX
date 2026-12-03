import React from 'react';
import { Box, Button } from '@mui/material';
import type { SetupNavigationItem } from './types';
import { useAppTranslation } from '@core/localization/useAppTranslation';

interface SetupNavigationProps {
  items: SetupNavigationItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function SetupNavigation({
  items,
  activeId,
  onSelect,
}: SetupNavigationProps): React.ReactElement {
  const { t } = useAppTranslation();
  return (
    <Box
      component="nav"
      aria-label={t('accessibility.setupSections')}
      sx={{
        width: { xs: '100%', md: 206 },
        flexShrink: 0,
        bgcolor: 'action.hover',
        overflowY: 'auto',
        py: 0.5,
      }}
    >
      {items.map((item) => (
        <Button
          key={item.id}
          fullWidth
          aria-current={activeId === item.id ? 'location' : undefined}
          onClick={() => onSelect(item.id)}
          sx={{
            justifyContent: 'flex-start',
            width: '100%',
            minHeight: 32,
            mx: 0,
            mb: 0,
            px: 1.5,
            py: 0.75,
            borderRadius: 0,
            borderInlineStart: '3px solid',
            borderInlineStartColor: activeId === item.id ? 'primary.main' : 'transparent',
            color: activeId === item.id ? 'primary.main' : 'text.primary',
            fontSize: '0.75rem',
            fontWeight: 400,
            bgcolor: activeId === item.id ? 'background.paper' : 'transparent',
            transition: 'background-color 120ms ease, color 120ms ease, box-shadow 120ms ease',
            '&:hover': {
              bgcolor: activeId === item.id ? 'background.paper' : 'action.hover',
            },
          }}
        >
          {item.label}
        </Button>
      ))}
    </Box>
  );
}
