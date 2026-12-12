import { useQuery } from '@tanstack/react-query';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { RECORD_PREVIEW_STALE_TIME_MS, recordPreviewQueryKeys } from '../constants';
import { getRecordPreview } from '../recordPreviewRegistry';
import type { RecordPreviewRow } from '../types';
import { usePreviewHover } from './usePreviewHover';

/**
 * Hover/focus behaviour and data for one previewed value: opens after a short
 * rest, stays open while the pointer is on the card, closes on leave, typing
 * or Esc, and loads the record only once the card opens (cached per record).
 */
export function useRecordPreview(entity: string, recordKey: string, preloaded?: unknown) {
  const { t, i18n, isRtl } = useAppTranslation();
  const definition = getRecordPreview(entity);
  const { id, anchor, open, triggerProps, cardProps } = usePreviewHover();

  const query = useQuery({
    queryKey: recordPreviewQueryKeys.record(entity, recordKey),
    queryFn: ({ signal }) => definition!.load!(recordKey, signal),
    // A record the page already holds is shown as is, without a request.
    enabled: anchor !== null && preloaded === undefined && definition?.load !== undefined,
    staleTime: definition?.staleTimeMs ?? RECORD_PREVIEW_STALE_TIME_MS,
    retry: false,
  });

  // When loading fails (e.g. no access to the master's endpoint) a card still
  // shows the code, built like an option without a name.
  const fallback =
    query.isError && definition?.fromOption
      ? definition.fromOption({ code: recordKey })
      : undefined;
  const record = preloaded ?? query.data ?? fallback;
  const language = i18n.language;
  const rows: RecordPreviewRow[] =
    record && definition
      ? definition.fields
          .map((field) => ({
            label: t(field.labelKey, field.defaultLabel),
            value:
              typeof field.value === 'function'
                ? field.value(record as never, { isRtl, language })
                : (record as Record<string, unknown>)[field.value as string],
            lookup: field.lookup,
          }))
          .filter((row) => fallback === undefined || (row.value != null && row.value !== ''))
      : [];

  return {
    id,
    anchor,
    open,
    rows,
    loading: preloaded === undefined && query.isLoading,
    error:
      query.isError && fallback === undefined
        ? t('recordPreview.loadFailed', 'Details could not be loaded.')
        : null,
    emptyText: t('recordPreview.notFound', 'No details found.'),
    triggerProps,
    cardProps,
  };
}
