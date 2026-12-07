import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type SetStateAction,
} from 'react';
import type { PageEditor } from '@shared/components/data-grid/PageEditSession';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { DetailValue, EnterpriseListDetailsConfig, ListDetailRecord } from './types';
import {
  createEnterpriseFilterCondition,
  matchesEnterpriseFilter,
  type EnterpriseFilterCondition,
} from '@shared/components/data-grid/EnterpriseFilterPanel';
import { useUnsavedChanges } from '@shared/hooks/useUnsavedChanges';
import { useLocalStorage } from '@shared/hooks/useLocalStorage';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

export interface NumberSequenceMetadata {
  sequenceKey: string;
  mode: 'automatic' | 'manual';
  manual: boolean;
  available: boolean;
  blocked: boolean;
  previewCode: string | null;
  scope: string | null;
  message: string | null;
}

export function useListDetailsPage<T extends ListDetailRecord>(
  config: EnterpriseListDetailsConfig<T>
) {
  const source = config.dataSource;
  const queryClient = useQueryClient();
  const controlledRecords = source.type === 'controlled' ? source.records : null;
  const controlledLoading = source.type === 'controlled' ? Boolean(source.loading) : false;
  const controlledError = source.type === 'controlled' ? (source.error ?? null) : null;
  const remoteSourceKey = source.type === 'remote' ? source.key : '';
  const [localRecords, setLocalRecords] = useState<T[]>(
    source.type === 'remote' ? (source.initialRecords ?? []) : source.records
  );
  const [loading, setLoading] = useState(
    source.type === 'remote' || (source.type === 'controlled' && Boolean(source.loading))
  );
  const [error, setError] = useState<string | null>(
    source.type === 'controlled' ? (source.error ?? null) : null
  );
  const remoteQuery = useQuery({
    queryKey: ['list-details', remoteSourceKey],
    queryFn: ({ signal }) =>
      source.type === 'remote' ? source.load(signal) : Promise.resolve([] as T[]),
    enabled: source.type === 'remote',
    initialData: source.type === 'remote' ? source.initialRecords : undefined,
    refetchInterval: source.type === 'remote' ? source.refreshIntervalMs : false,
  });
  const sequenceKey = config.numberSequence?.key ?? '';
  const numberSequenceQuery = useQuery({
    queryKey: ['number-sequence', sequenceKey],
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<ApiResponse<NumberSequenceMetadata>>(
        `/v1/${sequenceKey}/number-sequence`,
        { signal }
      );
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.message || `Number sequence ${sequenceKey} is unavailable.`);
      }
      return response.data.data;
    },
    enabled: Boolean(sequenceKey),
    staleTime: 0,
  });
  const records = controlledRecords ?? localRecords;
  const [selectedId, setSelectedId] = useState<string | null>(
    config.initialSelectedId ?? records[0]?.id ?? null
  );
  const filterStorageId =
    (config.filterStorageKey ??
      config.presentation?.storageKey ??
      config.recordTableName ??
      remoteSourceKey) ||
    globalThis.location?.pathname ||
    'default';
  const [query, setQuery] = useLocalStorage<string>(
    `ixapp.list-details.query.${filterStorageId}`,
    config.initialQuery ?? ''
  );
  const [filterVisible, setFilterVisible] = useState(true);
  const [filterPanelOpen, setFilterPanelOpen] = useState(config.advancedFilterOpenOnLoad ?? false);
  const [informationPanelOpen, setInformationPanelOpen] = useState(
    config.informationOpenOnLoad ?? false
  );
  const defaultAdvancedField = config.advancedFilter?.fields?.[0]?.id ?? 'default';
  const [draftAdvancedFilters, setDraftAdvancedFilters] = useState<EnterpriseFilterCondition[]>([
    createEnterpriseFilterCondition(defaultAdvancedField),
  ]);
  const [advancedFilters, setAdvancedFilters] = useState<EnterpriseFilterCondition[]>([]);
  const [editing, setEditing] = useState(
    config.initialMode === 'new' || config.initialMode === 'edit'
  );
  useUnsavedChanges(editing);
  const [isNew, setIsNew] = useState(config.initialMode === 'new');
  const [saving, setSaving] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const selected = records.find((record) => record.id === selectedId) ?? null;
  const [draft, storeDraft] = useState<T | null>(() =>
    config.initialMode === 'new' ? config.createRecord() : selected
  );
  const draftRef = useRef(draft);
  const setDraft = useCallback((value: SetStateAction<T | null>) => {
    const next = typeof value === 'function' ? value(draftRef.current) : value;
    draftRef.current = next;
    storeDraft(next);
  }, []);
  const editors = useRef(new Set<PageEditor>());
  const saveLock = useRef(false);
  const registerEditor = useCallback((editor: PageEditor) => {
    editors.current.add(editor);
    return () => {
      editors.current.delete(editor);
    };
  }, []);

  useEffect(() => {
    if (source.type !== 'remote') return;
    setLoading(remoteQuery.isLoading || remoteQuery.isFetching);
    setError(
      remoteQuery.error instanceof Error
        ? remoteQuery.error.message
        : remoteQuery.error
          ? String(remoteQuery.error)
          : null
    );
    if (!remoteQuery.data || editing || config.interactionLocked) return;
    const loaded = remoteQuery.data;
    setLocalRecords(loaded);
    setSelectedId((current) =>
      loaded.some((record) => record.id === current) ? current : (loaded[0]?.id ?? null)
    );
    setDraft((current) => loaded.find((record) => record.id === current?.id) ?? loaded[0] ?? null);
  }, [
    remoteQuery.data,
    remoteQuery.error,
    remoteQuery.isFetching,
    remoteQuery.isLoading,
    editing,
    config.interactionLocked,
    source.type,
    setDraft,
  ]);
  useEffect(() => {
    if (source.type !== 'controlled') return;
    setLoading(controlledLoading);
    setError(controlledError);
    if (editing) return;
    setSelectedId((current) =>
      controlledRecords?.some((record) => record.id === current)
        ? current
        : (controlledRecords?.[0]?.id ?? null)
    );
    setDraft(
      (current) =>
        controlledRecords?.find((record) => record.id === current?.id) ??
        controlledRecords?.[0] ??
        null
    );
  }, [controlledError, controlledLoading, controlledRecords, editing, setDraft, source.type]);

  const deferredQuery = useDeferredValue(query);
  const visibleRecords = useMemo(() => {
    const normalized = deferredQuery.trim();
    return records.filter((record) => {
      const matchesQuery =
        !normalized ||
        (config.matchesSearch
          ? config.matchesSearch(record, normalized)
          : config
              .getPrimaryText(record)
              .toLocaleLowerCase()
              .includes(normalized.toLocaleLowerCase()));
      const matchesAdvanced =
        !config.advancedFilter ||
        advancedFilters.every((condition) => {
          const field = config.advancedFilter?.fields?.find(
            (candidate) => candidate.id === condition.field
          );
          const value = field?.getValue(record) ?? config.advancedFilter?.getValue?.(record);
          return value !== undefined
            ? matchesEnterpriseFilter(value, condition)
            : config.advancedFilter!.matches(record, condition.value);
        });
      return matchesQuery && matchesAdvanced;
    });
  }, [advancedFilters, config, deferredQuery, records]);
  const replaceRecords = (next: T[]) => {
    if (source.type === 'controlled') source.onRecordsChange(next);
    else {
      setLocalRecords(next);
      if (source.type === 'remote')
        queryClient.setQueryData(['list-details', remoteSourceKey], next);
    }
  };
  const refresh = useCallback(() => {
    if (editing || config.interactionLocked) return;
    if (source.type === 'controlled') void source.refresh?.();
    else if (source.type === 'remote') void remoteQuery.refetch();
  }, [remoteQuery, source, editing, config.interactionLocked]);
  const choose = (record: T) => {
    if (editing || config.interactionLocked) return;
    setSelectedId(record.id);
    setDraft(record);
    setValidationErrors({});
  };
  const startEdit = () => {
    if (config.interactionLocked) return;
    if (!selected) return;
    if (config.canEditRecord && !config.canEditRecord(selected)) return;
    setDraft(selected);
    setIsNew(false);
    setEditing(true);
    setValidationErrors({});
  };
  const startNew = async () => {
    if (config.interactionLocked) return;
    let record = config.createRecord();
    if (config.numberSequence) {
      setError(null);
      const result = await numberSequenceQuery.refetch();
      const metadata = result.data;
      if (!metadata?.available) {
        setError(metadata?.message || result.error?.message || 'Number sequence is unavailable.');
        return;
      }
      record = {
        ...record,
        [config.numberSequence.field]: metadata.manual ? '' : (metadata.previewCode ?? ''),
      };
    }
    setDraft(record);
    setSelectedId(record.id);
    setIsNew(true);
    setEditing(true);
    setValidationErrors({});
  };
  const save = async () => {
    if (!draftRef.current || saveLock.current || config.interactionLocked) return;
    saveLock.current = true;
    setSaving(true);
    setError(null);
    try {
      for (const editor of editors.current) {
        if (!(await editor.saveEdit())) return;
      }
      const currentDraft = draftRef.current;
      if (!currentDraft) return;
      const preparedDraft = config.prepareSave
        ? await config.prepareSave(currentDraft)
        : currentDraft;
      setDraft(preparedDraft);
      const errors = (await config.validate?.(preparedDraft)) ?? {};
      if (isNew && config.numberSequence && numberSequenceQuery.data?.manual) {
        const code = preparedDraft[config.numberSequence.field];
        if (typeof code !== 'string' || !code.trim())
          errors[String(config.numberSequence.field)] =
            'Code is required for a manual number sequence.';
      }
      setValidationErrors(errors);
      if (Object.keys(errors).length) return;
      const createPayload =
        isNew && config.numberSequence && !numberSequenceQuery.data?.manual
          ? { ...preparedDraft, [config.numberSequence.field]: null }
          : preparedDraft;
      const result =
        source.type === 'remote'
          ? await (isNew ? source.create(createPayload) : source.update(preparedDraft))
          : preparedDraft;
      const created = isNew && Array.isArray(result) ? result : [result as T];
      if (created.length === 0) throw new Error('The create operation did not return any records.');
      const persisted = created[0];
      replaceRecords(
        isNew
          ? [...created, ...records]
          : records.map((record) => (record.id === preparedDraft.id ? persisted : record))
      );
      setDraft(persisted);
      setSelectedId(persisted.id);
      editors.current.forEach((editor) => editor.cancelEdit());
      setEditing(false);
      setIsNew(false);
      if (isNew && config.numberSequence) await numberSequenceQuery.refetch();
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };
  const cancel = () => {
    if (saveLock.current) return;
    editors.current.forEach((editor) => editor.cancelEdit());
    if (isNew) setSelectedId(records[0]?.id ?? null);
    setDraft(isNew ? (records[0] ?? null) : selected);
    setEditing(false);
    setIsNew(false);
    setValidationErrors({});
    config.onCancel?.();
  };
  const remove = async () => {
    if (config.interactionLocked) return;
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      if (source.type === 'remote') {
        if (!source.delete) throw new Error('Delete is not available for this record.');
        await source.delete(selected);
      }
      const remaining = records.filter((record) => record.id !== selected.id);
      replaceRecords(remaining);
      setSelectedId(remaining[0]?.id ?? null);
      setDraft(remaining[0] ?? null);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setSaving(false);
    }
  };
  const changeValue = (name: string, value: DetailValue) => {
    setValidationErrors((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });
    setDraft((current) =>
      current ? config.setValues(current, { ...config.getValues(current), [name]: value }) : current
    );
  };
  const changeHeader = (fieldId: string, value: DetailValue) => {
    setValidationErrors((current) => {
      const next = { ...current };
      delete next[fieldId];
      return next;
    });
    setDraft((current) => {
      const field = config.headerFields.find((candidate) => candidate.id === fieldId);
      return current && field ? field.setValue(current, value) : current;
    });
  };
  return {
    records,
    selectedId,
    selected,
    draft,
    query,
    filterVisible,
    filterPanelOpen,
    informationPanelOpen,
    draftAdvancedFilters,
    editing,
    isNew,
    saving,
    loading,
    error,
    validationErrors,
    visibleRecords,
    numberSequenceMetadata: numberSequenceQuery.data ?? null,
    numberSequenceLoading: numberSequenceQuery.isFetching,
    setQuery,
    setDraftAdvancedFilters,
    applyAdvancedFilter: () =>
      setAdvancedFilters(draftAdvancedFilters.filter((condition) => condition.value.trim())),
    resetAdvancedFilter: () => {
      setDraftAdvancedFilters([createEnterpriseFilterCondition(defaultAdvancedField)]);
      setAdvancedFilters([]);
    },
    toggleFilter: () =>
      config.advancedFilter
        ? setFilterPanelOpen((open) => !open)
        : setFilterVisible((visible) => !visible),
    toggleInformation: () => setInformationPanelOpen((open) => !open),
    choose,
    startEdit,
    startNew,
    save,
    cancel,
    remove,
    refresh,
    changeValue,
    changeHeader,
    changeRecord: setDraft,
    registerEditor,
  };
}
