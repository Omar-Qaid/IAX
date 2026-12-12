import React from 'react';
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { AppDialog } from './AppDialog';

/** One range line of the D365 query form: which table field the criteria applies to. */
export interface InquiryQueryRange {
  id: string;
  table: string;
  derivedTable?: string;
  field: string;
}

export type InquiryQueryCriteria = Record<string, string>;

export interface InquiryQueryDialogProps {
  open: boolean;
  ranges: readonly InquiryQueryRange[];
  initialCriteria?: InquiryQueryCriteria;
  onApply: (criteria: InquiryQueryCriteria) => void;
  onCancel: () => void;
  title?: string;
}

/** Splits a D365 range criteria such as `2026-01-01..2026-03-31` into its two ends. */
export function splitRangeCriteria(value: string | undefined): [string, string] {
  const text = (value ?? '').trim();
  if (!text) return ['', ''];
  const [from, to] = text.includes('..') ? text.split('..', 2) : [text, text];
  return [from.trim(), to.trim()];
}

const notAvailable = { component: 'span', sx: { display: 'inline-flex' } } as const;

/**
 * D365 query form (Inquiry) shown before an inquiry loads: the Range tab holds one criteria per
 * predefined table field. Saved queries, sorting, joins and adding ranges are not available yet.
 */
export function InquiryQueryDialog({
  open,
  ranges,
  initialCriteria,
  onApply,
  onCancel,
  title,
}: InquiryQueryDialogProps): React.ReactElement {
  const { t } = useAppTranslation();
  const label = (key: string) => t(`inquiryQuery.${key}`);
  const [criteria, setCriteria] = React.useState<InquiryQueryCriteria>(initialCriteria ?? {});
  const [selectedId, setSelectedId] = React.useState(ranges[0]?.id ?? '');
  React.useEffect(() => {
    if (open) setCriteria(initialCriteria ?? {});
  }, [initialCriteria, open]);
  const hint = t('common.notAvailableYet');

  return (
    <AppDialog
      open={open}
      onClose={onCancel}
      title={title ?? label('title')}
      maxWidth="lg"
      fullWidth
      actions={
        <Stack direction="row" sx={{ gap: 1 }}>
          <Button variant="contained" onClick={() => onApply(criteria)}>
            {t('common.ok')}
          </Button>
          <Button variant="outlined" onClick={() => setCriteria({})}>
            {label('reset')}
          </Button>
          <Button variant="outlined" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        </Stack>
      }
    >
      <Stack direction="row" sx={{ gap: 1, alignItems: 'flex-end', mb: 1 }}>
        <Box {...notAvailable} title={hint}>
          <TextField
            select
            size="small"
            disabled
            label={label('selectQuery')}
            value="previous"
            sx={{ width: 190 }}
          >
            <MenuItem value="previous">{label('previouslyUsedQuery')}</MenuItem>
          </TextField>
        </Box>
        <Box {...notAvailable} title={hint}>
          <Button variant="outlined" size="small" disabled>
            {label('modify')}
          </Button>
        </Box>
      </Stack>
      <Tabs value="range">
        <Tab value="range" label={label('range')} />
        <Tab value="sorting" label={label('sorting')} disabled />
        <Tab value="joins" label={label('joins')} disabled />
      </Tabs>
      <Stack direction="row" sx={{ gap: 1, my: 1 }}>
        <Box {...notAvailable} title={hint}>
          <Button size="small" startIcon={<AddIcon />} disabled>
            {label('add')}
          </Button>
        </Box>
        <Box {...notAvailable} title={hint}>
          <Button size="small" startIcon={<DeleteOutlineIcon />} disabled>
            {t('common.remove')}
          </Button>
        </Box>
      </Stack>
      <Box sx={{ border: 1, borderColor: 'divider', minHeight: 280 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{label('table')}</TableCell>
              <TableCell>{label('derivedTable')}</TableCell>
              <TableCell>{label('field')}</TableCell>
              <TableCell sx={{ width: '45%' }}>{label('criteria')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ranges.map((range) => (
              <TableRow
                key={range.id}
                hover
                selected={range.id === selectedId}
                onClick={() => setSelectedId(range.id)}
              >
                <TableCell>{range.table}</TableCell>
                <TableCell>{range.derivedTable ?? range.table}</TableCell>
                <TableCell>{range.field}</TableCell>
                <TableCell sx={{ py: 0.25 }}>
                  <TextField
                    variant="standard"
                    fullWidth
                    value={criteria[range.id] ?? ''}
                    onChange={(event) =>
                      setCriteria((current) => ({ ...current, [range.id]: event.target.value }))
                    }
                    slotProps={{
                      htmlInput: { 'aria-label': `${range.field} ${label('criteria')}` },
                    }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
      <Box {...notAvailable} title={hint} sx={{ mt: 1 }}>
        <FormControlLabel
          control={<Checkbox disabled />}
          label={label('replaceCriteriaOnLookup')}
        />
      </Box>
    </AppDialog>
  );
}
