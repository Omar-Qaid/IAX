import React from 'react';
import {
  Box,
  Paper,
  Popper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@mui/material';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { usePreviewHover } from './hooks';

/** One segment of a ledger account combination (main account or a financial dimension). */
export interface LedgerAccountSegment {
  /** Dimension name, e.g. MainAccount or Department. */
  segment: string;
  value: string;
  name?: string;
}

export interface LedgerAccountSegmentsPreviewProps {
  segments: readonly LedgerAccountSegment[];
  children: React.ReactNode;
}

/**
 * D365 hover card of a ledger account (segmented entry): one row per segment with its value and
 * name. Used wherever a grid or field shows a ledger account combination. Renders its children
 * unchanged when there is nothing to show.
 */
export function LedgerAccountSegmentsPreview({
  segments,
  children,
}: LedgerAccountSegmentsPreviewProps) {
  const visible = segments.filter((segment) => segment.value);
  if (visible.length === 0) return <>{children}</>;
  return <SegmentsTrigger segments={visible}>{children}</SegmentsTrigger>;
}

function SegmentsTrigger({ segments, children }: LedgerAccountSegmentsPreviewProps) {
  const { t } = useAppTranslation();
  const hover = usePreviewHover();
  const header = { fontSize: 11, fontWeight: 600, py: 0.5, whiteSpace: 'nowrap' } as const;
  const cell = { fontSize: 12, py: 0.75, whiteSpace: 'nowrap' } as const;
  return (
    <Box
      component="span"
      {...hover.triggerProps}
      sx={{ display: 'flex', alignItems: 'center', minWidth: 0, width: '100%' }}
    >
      {children}
      <Popper
        id={hover.id}
        open={hover.open}
        anchorEl={hover.anchor}
        placement="top-start"
        sx={{ zIndex: 1500 }}
        modifiers={[{ name: 'offset', options: { offset: [0, 10] } }]}
      >
        <Paper
          elevation={6}
          {...hover.cardProps}
          sx={{
            position: 'relative',
            p: 1,
            minWidth: 420,
            borderRadius: 1,
            '&::after': {
              content: '""',
              position: 'absolute',
              bottom: -6,
              insetInlineStart: 18,
              width: 12,
              height: 12,
              bgcolor: 'background.paper',
              transform: 'rotate(45deg)',
              boxShadow: '2px 2px 3px rgba(0,0,0,0.08)',
            },
          }}
        >
          <Table size="small" sx={{ border: 1, borderColor: 'divider' }}>
            <TableHead>
              <TableRow>
                <TableCell sx={header}>{t('ledgerAccountPreview.segment', 'Segment')}</TableCell>
                <TableCell sx={header}>{t('ledgerAccountPreview.value', 'Value')}</TableCell>
                <TableCell sx={header}>{t('ledgerAccountPreview.name', 'Name')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {segments.map((segment) => (
                <TableRow key={`${segment.segment}-${segment.value}`}>
                  <TableCell sx={cell}>{segment.segment}</TableCell>
                  <TableCell sx={cell}>{segment.value}</TableCell>
                  <TableCell
                    sx={{ ...cell, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}
                  >
                    {segment.name ?? ''}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      </Popper>
    </Box>
  );
}
