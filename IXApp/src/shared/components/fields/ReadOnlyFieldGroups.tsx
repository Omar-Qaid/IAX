import React from 'react';
import { Box, Stack, Switch, Typography } from '@mui/material';
import { d365 } from '@shared/constants/enterpriseUiTokens';
import { DocumentFieldLabel } from './DocumentFieldLabel';
import { EditableViewField } from './EditableViewField';

/** One read-only field of a D365 inquiry tab (General, Amount, History…). */
export interface ReadOnlyFieldDef {
  label: string;
  value?: string | number | boolean | null;
  /** text (default), number (end aligned), lookup (accent, underlined) or toggle (Yes/No switch). */
  kind?: 'text' | 'number' | 'lookup' | 'toggle';
  /** A D365 field this ERP does not store: shown empty, with the given hover text. */
  unavailableHint?: string;
}

/** A D365 field group: an optional upper-case caption over a column of fields. */
export interface ReadOnlyFieldGroupDef {
  title?: string;
  fields: ReadOnlyFieldDef[];
}

/** Groups stacked in one column, as D365 stacks AMOUNT under PERIOD. */
export type ReadOnlyFieldColumn = ReadOnlyFieldGroupDef[];

function ReadOnlyFieldValue({
  field,
  yesLabel,
  noLabel,
}: {
  field: ReadOnlyFieldDef;
  yesLabel: string;
  noLabel: string;
}): React.ReactElement {
  if (field.kind === 'toggle') {
    const checked = !field.unavailableHint && Boolean(field.value);
    return (
      <Stack
        direction="row"
        sx={{ alignItems: 'center', gap: 0.5, minHeight: d365.fieldControlHeight }}
      >
        <Switch
          size="small"
          checked={checked}
          disabled
          slotProps={{ input: { 'aria-label': field.label } }}
        />
        <Typography sx={{ fontSize: d365.fontSize }}>{checked ? yesLabel : noLabel}</Typography>
      </Stack>
    );
  }
  return (
    <EditableViewField
      label={field.label}
      value={field.unavailableHint ? '' : (field.value as string | number | null | undefined)}
      numeric={field.kind === 'number'}
      lookup={field.kind === 'lookup'}
    />
  );
}

/**
 * D365 read-only field groups of the selected record, laid out as columns of captioned groups
 * (the General / Amount / History tabs of an inquiry). Values are display only.
 */
export function ReadOnlyFieldGroups({
  columns,
  yesLabel,
  noLabel,
  columnWidth = 180,
}: {
  columns: ReadOnlyFieldColumn[];
  yesLabel: string;
  noLabel: string;
  columnWidth?: number;
}): React.ReactElement {
  return (
    <Box
      sx={{
        p: 2,
        display: 'grid',
        gridTemplateColumns: `repeat(auto-fill, minmax(${columnWidth}px, ${columnWidth}px))`,
        columnGap: 2,
        rowGap: 2,
        alignItems: 'start',
      }}
    >
      {columns.map((column, columnIndex) => (
        <Stack key={columnIndex} sx={{ gap: 2, minWidth: 0 }}>
          {column.map((group, groupIndex) => (
            <Stack
              key={group.title ?? groupIndex}
              role="group"
              aria-label={group.title}
              sx={{ gap: 1.25, minWidth: 0 }}
            >
              {group.title && (
                <Typography
                  sx={{
                    fontSize: d365.labelFontSize,
                    fontWeight: 700,
                    lineHeight: 1.5,
                    textTransform: 'uppercase',
                  }}
                >
                  {group.title}
                </Typography>
              )}
              {group.fields.map((field) => (
                <Box key={field.label} title={field.unavailableHint} sx={{ minWidth: 0 }}>
                  <DocumentFieldLabel>{field.label}</DocumentFieldLabel>
                  <ReadOnlyFieldValue field={field} yesLabel={yesLabel} noLabel={noLabel} />
                </Box>
              ))}
            </Stack>
          ))}
        </Stack>
      ))}
    </Box>
  );
}
