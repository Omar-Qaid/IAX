import React, { useState } from 'react';
import {
  Box,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import KeyboardDoubleArrowRightIcon from '@mui/icons-material/KeyboardDoubleArrowRight';
import KeyboardDoubleArrowLeftIcon from '@mui/icons-material/KeyboardDoubleArrowLeft';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';

export interface DualListSelectorProps {
  /** Every item that may be selected, in its natural order. */
  items: string[];
  /** The selected items, in their chosen order. */
  value: string[];
  onChange: (value: string[]) => void;
  availableLabel: string;
  selectedLabel: string;
  /** Items that must stay selected (e.g. the main account of a dimension set). */
  locked?: string[];
  disabled?: boolean;
  /** Shows move up/down for an ordered selection. */
  orderable?: boolean;
  labels?: Partial<Record<'add' | 'remove' | 'addAll' | 'removeAll' | 'up' | 'down', string>>;
  height?: number;
}

const panel = (height: number) => ({
  width: 260,
  height,
  overflow: 'auto',
  border: 1,
  borderColor: 'divider',
  bgcolor: 'background.paper',
});

/**
 * D365 "available / selected" pair of lists with move buttons, as used by financial dimension
 * sets, account structure segments and report column choosers. Purely presentational.
 */
export function DualListSelector({
  items,
  value,
  onChange,
  availableLabel,
  selectedLabel,
  locked = [],
  disabled = false,
  orderable = true,
  labels = {},
  height = 270,
}: DualListSelectorProps): React.ReactElement {
  const [current, setCurrent] = useState<{ side: 'available' | 'selected'; item: string } | null>(
    null
  );
  const available = items.filter((x) => !value.includes(x));
  const index = current?.side === 'selected' ? value.indexOf(current.item) : -1;
  const removable = (item: string) => !locked.includes(item);

  const add = () => current?.side === 'available' && onChange([...value, current.item]);
  const remove = () =>
    current?.side === 'selected' &&
    removable(current.item) &&
    onChange(value.filter((x) => x !== current.item));
  const move = (delta: number) => {
    const target = index + delta;
    if (index < 0 || target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const list = (side: 'available' | 'selected', rows: string[]) => (
    <Box>
      <Typography
        variant="caption"
        sx={{ fontWeight: 700, textTransform: 'uppercase', display: 'block', mb: 0.5 }}
      >
        {side === 'available' ? availableLabel : selectedLabel}
      </Typography>
      <List
        dense
        disablePadding
        sx={panel(height)}
        aria-label={side === 'available' ? availableLabel : selectedLabel}
      >
        {rows.map((item) => (
          <ListItemButton
            key={item}
            selected={current?.side === side && current.item === item}
            onClick={() => setCurrent({ side, item })}
            onDoubleClick={() => {
              if (disabled) return;
              if (side === 'available') onChange([...value, item]);
              else if (removable(item)) onChange(value.filter((x) => x !== item));
            }}
          >
            <ListItemText primary={item} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  );

  const button = (label: string, icon: React.ReactNode, onClick: () => void, off: boolean) => (
    <Tooltip title={label}>
      <span>
        <IconButton
          size="small"
          aria-label={label}
          disabled={disabled || off}
          onClick={onClick}
          sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}
        >
          {icon}
        </IconButton>
      </span>
    </Tooltip>
  );

  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
      {list('available', available)}
      <Stack spacing={1.5} sx={{ pt: 4 }}>
        {button(
          labels.add ?? 'Add',
          <ArrowForwardIcon fontSize="small" />,
          add,
          current?.side !== 'available'
        )}
        {button(
          labels.remove ?? 'Remove',
          <ArrowBackIcon fontSize="small" />,
          remove,
          current?.side !== 'selected' || !removable(current.item)
        )}
        {button(
          labels.addAll ?? 'Add all',
          <KeyboardDoubleArrowRightIcon fontSize="small" />,
          () => onChange([...value, ...available]),
          !available.length
        )}
        {button(
          labels.removeAll ?? 'Remove all',
          <KeyboardDoubleArrowLeftIcon fontSize="small" />,
          () => onChange(value.filter((x) => !removable(x))),
          !value.some(removable)
        )}
      </Stack>
      {list('selected', value)}
      {orderable && (
        <Stack spacing={1.5} sx={{ pt: 4 }}>
          {button(
            labels.up ?? 'Move up',
            <ArrowUpwardIcon fontSize="small" />,
            () => move(-1),
            index <= 0
          )}
          {button(
            labels.down ?? 'Move down',
            <ArrowDownwardIcon fontSize="small" />,
            () => move(1),
            index < 0 || index >= value.length - 1
          )}
        </Stack>
      )}
    </Stack>
  );
}
