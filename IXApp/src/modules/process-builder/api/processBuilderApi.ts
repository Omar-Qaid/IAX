import { ApiError } from '@core/api/apiError';
import { requireApiData } from '@core/api/apiResponseData';
import { resolveDateBound } from '@modules/workflow/components/dateBounds';
import { readControlMetadataForSave } from './controlMetadata';
import { validateRecordOwnership } from './recordOwnership';
import { validateVisibilityCycles } from './visibilityGraph';
import { matchStoredOptions } from './processBuilderOptions';
import { wfProcessApi, type WfProcessRecord } from '@modules/workflow/api/wfProcessApi';
import { wfStepApi } from '@modules/workflow/api/wfStepApi';
import { wfVariableApi } from '@modules/workflow/api/wfVariableApi';
import { wfActivityApi } from '@modules/workflow/api/wfActivityApi';
import { wfActivityControlApi } from '@modules/workflow/api/wfActivityControlApi';
import { wfActivityControlOptionApi } from '@modules/workflow/api/wfActivityControlOptionApi';
import { wfActivityControlValidationApi } from '@modules/workflow/api/wfActivityControlValidationApi';
import {
  wfActivityTypeApi,
  wfControlApi,
  wfOperatorApi,
  wfDataTypeApi,
} from '@modules/workflow/api/workflowSetupApis';
import {
  wfRequestControlApi,
  type WfRequestControlRecord,
} from '@modules/workflow/api/wfRequestControlApi';
import { wfRequestControlOptionApi } from '@modules/workflow/api/wfRequestControlOptionApi';
import { wfRequestControlValidationApi } from '@modules/workflow/api/wfRequestControlValidationApi';
import { wfTransitionApi } from '@modules/workflow/api/wfTransitionApi';
import {
  wfActivityMappingVariableApi,
  wfRequestMappingVariableApi,
} from '@modules/workflow/api/wfVariableMappingApis';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';
import type {
  BuilderActivity,
  BuilderControl,
  BuilderControlType,
  BuilderStep,
  BuilderTransition,
  BuilderVariable,
  ProcessBuilderDocument,
} from '../types/processBuilderTypes';
import { resolvedValidationMessage, validationUsesCustomMessage } from '../validationDefaults';
import {
  parseBuilderOperator,
  resolveBuilderOperator,
  resolveOperatorId,
} from './processBuilderOperators';
import { resolveBuilderDataType, resolveVariableDataTypeId } from './processBuilderDataTypes';

const numericId = (id: string): number | null => (/^\d+$/.test(id) ? Number(id) : null);
const validateControlDateRange = (control: BuilderControl) => {
  const bounds = control.validations.filter((rule) => rule.active && rule.severity === 'Error');
  const minimum = bounds
    .filter((rule) => rule.type === 'minDate')
    .map((rule) => resolveDateBound(rule.value))
    .filter((value): value is string => value != null)
    .sort()
    .at(-1);
  const maximum = bounds
    .filter((rule) => rule.type === 'maxDate')
    .map((rule) => resolveDateBound(rule.value))
    .filter((value): value is string => value != null)
    .sort()[0];
  if (minimum && maximum && minimum > maximum)
    throw new Error(`Control '${control.label}': minimum date must not exceed maximum date.`);
};
const optionControlTypes = new Set<BuilderControlType>([
  'dropdown-manual',
  'checkboxlist',
  'radiobuttonlist',
  'table',
]);
export const builderControlType = (value: string): BuilderControlType => {
  const normalized = value.replace(/[^a-z0-9]/gi, '').toLocaleLowerCase();
  const types: BuilderControlType[] = [
    'digits',
    'longtext',
    'date',
    'time',
    'url',
    'checkboxlist',
    'checkbox',
    'radiobuttonlist',
    'table',
    'label',
    'employeesearch',
    'employeeid',
    'file',
    'showroom',
    'signature',
    'location',
    'advertiser',
  ];
  if (
    normalized.includes('dropdown') &&
    (normalized.includes('database') || normalized.includes('db'))
  )
    return 'dropdown-db';
  if (normalized.includes('dropdown')) return 'dropdown-manual';
  // WfControl RECID 1 is stored as code "number" and ControlType "TextBox".
  // Treat that legacy metadata as the builder's numeric Digits control.
  if (normalized.includes('number') || normalized.includes('numeric')) return 'digits';
  return types.find((type) => normalized.includes(type.replace(/[^a-z0-9]/gi, ''))) ?? 'text';
};
const parseObject = (value: string | null): Record<string, unknown> => {
  if (!value) return {};
  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch {
    return {};
  }
};
const normalizeOptionFeatureConfiguration = (
  value: unknown
): NonNullable<BuilderControl['optionFeatureConfigurations']>[number] => {
  const item = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    requireFileUpload: item.requireFileUpload === true || item.allowFileUpload === true,
    sendAlertMessage: item.sendAlertMessage === true || item.sendAlert === true,
    alertMessage: typeof item.alertMessage === 'string' ? item.alertMessage : '',
    performerIds: Array.isArray(item.performerIds)
      ? item.performerIds.filter((id): id is string => typeof id === 'string')
      : [],
    showOtherControls:
      item.showOtherControls === true ||
      (Array.isArray(item.visibleControlIds) && item.visibleControlIds.length > 0),
    visibleControlIds: Array.isArray(item.visibleControlIds)
      ? item.visibleControlIds.filter((id): id is string => typeof id === 'string')
      : [],
  };
};
export const builderValidationType = (
  value: string
): BuilderControl['validations'][number]['type'] => {
  const normalized = value.replace(/[^a-z0-9]/gi, '').toLocaleLowerCase();
  const aliases: Record<string, BuilderControl['validations'][number]['type']> = {
    required: 'required',
    regex: 'regex',
    pattern: 'pattern',
    minlength: 'minLength',
    maxlength: 'maxLength',
    exactlength: 'exactLength',
    length: 'length',
    minvalue: 'minValue',
    mindate: 'minDate',
    maxdate: 'maxDate',
    maxvalue: 'maxValue',
    range: 'range',
    uniqueperapplicant: 'uniquePerApplicant',
    uniqueglobal: 'uniqueGlobal',
    compare: 'compare',
    comparison: 'expression',
    expression: 'expression',
    custom: 'expression',
    customexpression: 'expression',
    crossfield: 'crossField',
    mask: 'mask',
    inputmask: 'inputMask',
    startswith: 'startsWith',
    endswith: 'endsWith',
    contains: 'contains',
    email: 'email',
    url: 'url',
    phone: 'phone',
    saudimobile: 'saudiMobile',
    saudinationalid: 'saudiNationalId',
    saudiiban: 'saudiIban',
    taxnumber: 'taxNumber',
    passport: 'passport',
    fileextensions: 'fileExtensions',
    filesize: 'fileSize',
    maxfiles: 'maxFiles',
    minselected: 'minSelected',
    maxselected: 'maxSelected',
  };
  return aliases[normalized] ?? 'expression';
};
const builderActivityType = (value: string): BuilderActivity['type'] => {
  const normalized = value.replace(/[^a-z0-9]/gi, '').toLocaleLowerCase();
  if (normalized.includes('dataentry')) return 'data-entry';
  if (normalized.includes('notification')) return 'notification';
  if (normalized.includes('review')) return 'review';
  if (normalized.includes('api')) return 'api';
  return 'approval';
};
const resolveActivityType = (
  activityTypes: Awaited<ReturnType<typeof wfActivityTypeApi.list>>,
  activity: BuilderActivity
) => {
  const explicitId = Number(activity.activityTypeId);
  const explicit =
    explicitId > 0 ? activityTypes.find((item) => item.recId === explicitId) : undefined;
  if (explicit) return explicit;

  const normalizedType = activity.type.replace(/[^a-z0-9]/gi, '').toLocaleLowerCase();
  const matching = activityTypes.find((item) =>
    `${item.code ?? ''} ${item.name ?? ''}`
      .replace(/[^a-z0-9]/gi, '')
      .toLocaleLowerCase()
      .includes(normalizedType)
  );
  if (matching) return matching;

  // Designer modes such as "approval" describe behavior, while the seeded
  // backend activity classification is NORMAL/PARTIAL. New activities use NORMAL.
  return (
    activityTypes.find((item) => item.code?.trim().toLocaleUpperCase() === 'NORMAL') ??
    activityTypes.find((item) => item.isActive !== false)
  );
};
const validateVariables = (variables: BuilderVariable[]) => {
  const names = new Set<string>();
  for (const [index, variable] of variables.entries()) {
    const name = variable.name.trim();
    if (!name) throw new Error(`Variable ${index + 1}: name is required.`);
    const normalizedName = name.toLocaleLowerCase();
    if (names.has(normalizedName)) throw new Error(`Variable name '${name}' is duplicated.`);
    names.add(normalizedName);
    if (!Number.isInteger(variable.sortOrder) || variable.sortOrder < 0 || variable.sortOrder > 255)
      throw new Error(`Variable '${name}': sort order must be a whole number from 0 to 255.`);
  }
};

const validateTransitionValue = (
  transition: BuilderTransition,
  variable: BuilderVariable,
  index: number
) => {
  if (transition.operator === 'isEmpty') return;
  const value = transition.value.trim();
  if (!value) throw new Error(`Transition ${index + 1}: comparison value is required.`);
  if (variable.dataType === 'number' && !Number.isFinite(Number(value)))
    throw new Error(`Transition ${index + 1}: comparison value must be a number.`);
  if (variable.dataType === 'boolean' && value !== 'true' && value !== 'false')
    throw new Error(`Transition ${index + 1}: comparison value must be Yes or No.`);
  if (variable.dataType === 'date') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    const date = match
      ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
      : null;
    if (
      !match ||
      !date ||
      date.getUTCFullYear() !== Number(match[1]) ||
      date.getUTCMonth() !== Number(match[2]) - 1 ||
      date.getUTCDate() !== Number(match[3])
    )
      throw new Error(`Transition ${index + 1}: comparison value must be a valid date.`);
  }
  if (variable.dataType === 'object') {
    try {
      const parsed = JSON.parse(value) as unknown;
      if (parsed == null || typeof parsed !== 'object') throw new Error();
    } catch {
      throw new Error(`Transition ${index + 1}: comparison value must be a valid JSON object.`);
    }
  }
};

const toBuilderVariable = (
  variable: Awaited<ReturnType<typeof wfVariableApi.list>>[number],
  dataTypes: Awaited<ReturnType<typeof wfDataTypeApi.list>>
): BuilderVariable => ({
  id: String(variable.recId),
  code: variable.code ?? '',
  name: variable.name ?? '',
  nameAlias: variable.nameAlias ?? null,
  description: variable.description ?? '',
  dataType: resolveBuilderDataType(variable.dataTypeId, dataTypes),
  sortOrder: variable.sortOrder,
  required: false,
  active: variable.isActive,
  scope: 'process',
  defaultValue: '',
});

export interface ProcessCodeMetadata {
  mode: 'automatic' | 'manual';
  manual: boolean;
  available: boolean;
  previewCode: string | null;
  message: string | null;
}

async function getCodeMetadata(entity: string, signal?: AbortSignal): Promise<ProcessCodeMetadata> {
  const response = await apiClient.get<ApiResponse<ProcessCodeMetadata>>(
    `/v1/${entity}/number-sequence`,
    { signal }
  );
  const unavailable = 'Workflow process number sequence is unavailable.';
  const metadata = requireApiData(response.data, { message: unavailable });
  if (!metadata.available) throw new ApiError(metadata.message || unavailable, 500);
  return metadata;
}

export const getProcessCodeMetadata = (signal?: AbortSignal) =>
  getCodeMetadata('WfProcess', signal);
export const getVariableCodeMetadata = (signal?: AbortSignal) =>
  getCodeMetadata('WfVariable', signal);
export const getStepCodeMetadata = (signal?: AbortSignal) => getCodeMetadata('WfStep', signal);
export const getActivityCodeMetadata = (signal?: AbortSignal) =>
  getCodeMetadata('WfActivity', signal);
export const getRequestControlCodeMetadata = (signal?: AbortSignal) =>
  getCodeMetadata('WfRequestControl', signal);

export async function loadProcessBuilder(
  processId: number,
  signal?: AbortSignal
): Promise<ProcessBuilderDocument> {
  const [
    process,
    variables,
    steps,
    activities,
    activityTypes,
    activityControls,
    activityValidations,
    activityOptions,
    requestControls,
    controlTypes,
    requestValidations,
    requestOptions,
    transitions,
    operators,
    dataTypes,
    requestMappings,
    activityMappings,
  ] = await Promise.all([
    wfProcessApi.getById(processId, signal),
    wfVariableApi.list(signal, processId),
    wfStepApi.list(signal, processId),
    wfActivityApi.list(signal, processId),
    wfActivityTypeApi.list(signal),
    wfActivityControlApi.list(signal, processId),
    wfActivityControlValidationApi.list(signal, processId),
    wfActivityControlOptionApi.list(signal, processId),
    wfRequestControlApi.list(signal, processId),
    wfControlApi.list(signal),
    wfRequestControlValidationApi.list(signal, processId),
    wfRequestControlOptionApi.list(signal, processId),
    wfTransitionApi.list(signal, processId),
    wfOperatorApi.list(signal),
    wfDataTypeApi.list(signal),
    wfRequestMappingVariableApi.list(signal),
    wfActivityMappingVariableApi.list(signal),
  ]);
  const processSteps = steps
    .filter((step) => step.processId === processId)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const builderSteps: BuilderStep[] = processSteps.map((step) => ({
    id: String(step.recId),
    code: step.code ?? '',
    name: step.name ?? '',
    nameAlias: step.nameAlias ?? null,
    order: step.sortOrder,
    score: step.score,
    allMandatory: step.mustCompleteAll,
    active: step.isActive,
    systemField: step.isSystemDefined,
    condition: null,
    activities: activities
      .filter((activity) => activity.stepId === step.recId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map<BuilderActivity>((activity) => ({
        id: String(activity.recId),
        code: activity.code ?? '',
        name: activity.name ?? '',
        nameAlias: activity.nameAlias ?? null,
        type: builderActivityType(
          activityTypes.find((type) => type.recId === activity.activityTypeId)?.name ?? ''
        ),
        activityTypeId: String(activity.activityTypeId || ''),
        performer: String(activity.performerId || ''),
        score: activity.score,
        sortOrder: activity.sortOrder,
        assignmentMode: 'any',
        active: activity.isActive,
        required: true,
        mandatoryDocs: activity.mandatoryDocuments,
        autoPassEnabled: activity.isAutoPassEnabled,
        autoPassingHours: activity.autoPassAfterHours,
        sysNotificationTemplateId: activity.sysNotificationTemplateId ?? null,
        isSystemNotificationEnabled: activity.isSystemNotificationEnabled ?? false,
        isEmailNotificationEnabled: activity.isEmailNotificationEnabled ?? false,
        isSmsNotificationEnabled: activity.isSmsNotificationEnabled ?? false,
        isWhatsAppNotificationEnabled: activity.isWhatsAppNotificationEnabled ?? false,
        canViewPreviousSteps: activity.canViewPreviousSteps ?? false,
        canViewPreviousDocuments: activity.canViewPreviousDocuments ?? false,
        controls: activityControls
          .filter((control) => control.activityId === activity.recId)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map<BuilderControl>((control, controlIndex) => {
            const properties = parseObject(control.extendedProperties);
            return {
              id: String(control.recId),
              code: control.code ?? '',
              label: control.name ?? '',
              labelAR:
                control.nameAlias ??
                (typeof properties.labelAR === 'string' ? properties.labelAR : ''),
              labelColor:
                typeof properties.labelColor === 'string' ? properties.labelColor : '#7a4b00',
              type: (() => {
                const item = controlTypes.find(
                  (candidate) => candidate.recId === control.controlId
                );
                return builderControlType(
                  `${item?.code ?? ''} ${item?.name ?? ''} ${item?.controlType ?? ''}`
                );
              })(),
              controlId: String(control.controlId || ''),
              sortOrder: controlIndex + 1,
              columnSpan: ([1, 2, 3].includes(Number(properties.columnSpan))
                ? Number(properties.columnSpan)
                : 1) as 1 | 2 | 3,
              score: control.score,
              required: Boolean(properties.required ?? control.mandatory),
              readOnly: Boolean(properties.readOnly),
              visible: properties.visible !== false,
              uniqueKey: Boolean(properties.uniqueKey ?? control.uniqueKey),
              usedAsCriteria: Boolean(properties.usedAsCriteria ?? control.usedAsCriteria),
              canFilter: true,
              canGroup: true,
              canSort: true,
              referenceType: null,
              fieldRole: 'Dimension',
              dataType: 'String',
              defaultAggregation: 'NONE',
              defaultValue:
                typeof properties.defaultValue === 'string' ? properties.defaultValue : '',
              options: activityOptions
                .filter((option) => option.activityControlId === control.recId && option.isActive)
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((option) => option.name || option.value),
              optionIds: activityOptions
                .filter((option) => option.activityControlId === control.recId && option.isActive)
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((option) => String(option.recId)),
              optionAliases: activityOptions
                .filter((option) => option.activityControlId === control.recId && option.isActive)
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((option) => option.nameAlias ?? ''),
              optionFeatureConfigurations: activityOptions
                .filter((option) => option.activityControlId === control.recId && option.isActive)
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((_, index) =>
                  normalizeOptionFeatureConfiguration(
                    Array.isArray(properties.optionFeatureConfigurations)
                      ? properties.optionFeatureConfigurations[index]
                      : undefined
                  )
                ),
              validations: activityValidations
                .filter((validation) => validation.activityControlId === control.recId)
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((validation) => ({
                  id: String(validation.recId),
                  type: builderValidationType(validation.validationType),
                  value: validation.value ?? '',
                  secondaryValue: validation.validationExpression ?? '',
                  operator: validation.operator ?? '',
                  mask: validation.maskInput ?? '',
                  message: validation.errorMessage,
                  severity:
                    validation.severity as BuilderControl['validations'][number]['severity'],
                  sortOrder: validation.sortOrder,
                  active: validation.isActive,
                })),
              visibilityCondition: null,
              bindVariableId: activityMappings
                .find((mapping) => mapping.isActive && mapping.activityControlId === control.recId)
                ?.variableId.toString(),
            };
          }),
        actions: [],
        validations: [],
        condition: null,
        config: { apiMethod: 'GET', apiUrl: '', notifyEmails: '' },
      })),
  }));
  const builderVariables: BuilderVariable[] = variables
    .filter((variable) => variable.processId === processId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((variable) => toBuilderVariable(variable, dataTypes));
  const builderRequestControls: BuilderControl[] = requestControls
    .filter((control) => control.processId === processId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((control, controlIndex) => {
      const properties = parseObject(control.extendedProperties);
      const controlOptions = requestOptions
        .filter((option) => option.requestControlId === control.recId && option.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      const optionFeatures = Array.isArray(properties.optionFeatureConfigurations)
        ? properties.optionFeatureConfigurations
        : [];
      const validations = requestValidations
        .filter((validation) => validation.requestControlId === control.recId)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map<BuilderControl['validations'][number]>((validation) => ({
          id: String(validation.recId),
          type: builderValidationType(validation.validationType),
          value: validation.value ?? '',
          secondaryValue: validation.validationExpression ?? '',
          operator: validation.operator ?? '',
          mask: validation.maskInput ?? '',
          message: validation.errorMessage,
          messageAlias: validation.errorMessageAlias ?? '',
          severity: validation.severity as BuilderControl['validations'][number]['severity'],
          sortOrder: validation.sortOrder,
          active: validation.isActive,
        }));
      return {
        id: String(control.recId),
        code: control.code ?? '',
        label: control.name ?? '',
        labelAR:
          control.nameAlias ?? (typeof properties.labelAR === 'string' ? properties.labelAR : ''),
        labelColor: typeof properties.labelColor === 'string' ? properties.labelColor : '#7a4b00',
        type: (() => {
          const item = controlTypes.find((candidate) => candidate.recId === control.controlId);
          return builderControlType(
            `${item?.code ?? ''} ${item?.name ?? ''} ${item?.controlType ?? ''}`
          );
        })(),
        controlId: String(control.controlId || ''),
        sortOrder: controlIndex + 1,
        columnSpan: ([1, 2, 3].includes(Number(properties.columnSpan))
          ? Number(properties.columnSpan)
          : 1) as 1 | 2 | 3,
        score: control.score,
        required: Boolean(properties.required ?? control.mandatory),
        readOnly: Boolean(properties.readOnly),
        visible: properties.visible !== false,
        uniqueKey: Boolean(properties.uniqueKey ?? control.uniqueKey),
        usedAsCriteria: Boolean(properties.usedAsCriteria ?? control.usedAsCriteria),
        canFilter: control.canFilter ?? true,
        canGroup: control.canGroup ?? true,
        canSort: control.canSort ?? true,
        referenceType: control.referenceType ?? null,
        referenceFilter: (() => {
          const filter = properties.referenceFilter;
          const item =
            filter && typeof filter === 'object' ? (filter as Record<string, unknown>) : {};
          const departmentId = Number(item.departmentId);
          const occupationId = Number(item.occupationId);
          const managerLevel = Number(item.managerLevel);
          const rules = Array.isArray(item.rules)
            ? item.rules
                .filter(
                  (rule): rule is Record<string, unknown> =>
                    Boolean(rule) && typeof rule === 'object'
                )
                .map((rule, index) => ({
                  id: typeof rule.id === 'string' ? rule.id : `reference-filter-${index}`,
                  field: typeof rule.field === 'string' ? rule.field : '',
                  operator: typeof rule.operator === 'string' ? rule.operator : 'equals',
                  value: typeof rule.value === 'string' ? rule.value : '',
                }))
                .filter((rule) => rule.field)
            : [];
          return {
            departmentId: departmentId > 0 ? departmentId : null,
            occupationId: occupationId > 0 ? occupationId : null,
            managerLevel: ([1, 2, 3].includes(managerLevel) ? managerLevel : null) as
              1 | 2 | 3 | null,
            rules,
          };
        })(),
        fieldRole: control.fieldRole ?? 'Dimension',
        dataType: control.dataType ?? 'String',
        defaultAggregation: control.defaultAggregation ?? 'NONE',
        defaultValue: typeof properties.defaultValue === 'string' ? properties.defaultValue : '',
        options: controlOptions.map((option) => option.name || option.value),
        optionIds: controlOptions.map((option) => String(option.recId)),
        optionAliases: controlOptions.map((option) => option.nameAlias ?? ''),
        optionScores: controlOptions.map((option) => option.score ?? 0),
        optionFeatureConfigurations: controlOptions.map((option, index) =>
          normalizeOptionFeatureConfiguration(
            Object.keys(parseObject(option.extendedProperties)).length > 0
              ? parseObject(option.extendedProperties)
              : optionFeatures[index]
          )
        ),
        validations,
        visibilityCondition: (() => {
          const condition = properties.visibilityCondition;
          if (!condition || typeof condition !== 'object') return null;
          const item = condition as Record<string, unknown>;
          const sourceControlId = Number(item.sourceControlId);
          return sourceControlId > 0
            ? {
                variableId: String(sourceControlId),
                operator: parseBuilderOperator(
                  typeof item.operator === 'string' ? item.operator : '='
                ),
                value: typeof item.value === 'string' ? item.value : '',
              }
            : null;
        })(),
        bindVariableId: requestMappings
          .find((mapping) => mapping.isActive && mapping.requestControlId === control.recId)
          ?.variableId.toString(),
      };
    });
  const builderTransitions: BuilderTransition[] = transitions
    .filter((transition) => transition.processId === processId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((transition) => {
      const triggerActivity =
        transition.activityId == null
          ? null
          : activities.find((activity) => activity.recId === transition.activityId);
      const operator = operators.find((item) => item.recId === transition.operatorId);
      return {
        id: String(transition.recId),
        name: `Transition ${transition.recId}`,
        sourceStepId: triggerActivity ? String(triggerActivity.stepId) : '',
        targetStepId: String(transition.stepId),
        variableId: String(transition.variableId),
        operator: operator ? resolveBuilderOperator(operator) : parseBuilderOperator(''),
        operatorId: String(transition.operatorId),
        value: transition.value,
        sortOrder: transition.sortOrder,
        active: transition.isActive,
        triggerSource:
          transition.activityId != null
            ? 'activity'
            : transition.requestControlId != null
              ? 'requestControl'
              : 'none',
        triggerId: String(transition.activityId ?? transition.requestControlId ?? ''),
      };
    });

  return {
    id: String(process.recId),
    dataTypeCatalogVersion: 1,
    code: process.code ?? '',
    name: process.name ?? '',
    nameAlias: process.nameAlias ?? null,
    description: process.description ?? '',
    categoryId: String(process.categoryId || ''),
    priorityId: String(process.priorityId || ''),
    processType: String(process.processTypeId || ''),
    score: process.score,
    repeatIntervalHours: process.repeatIntervalHours ?? 0,
    canRepeat: process.isRepeatable,
    mandatoryDocs: process.mandatoryDocuments,
    active: process.isActive,
    variables: builderVariables,
    requestControls: builderRequestControls,
    steps: builderSteps,
    transitions: builderTransitions,
  };
}

export async function saveProcessBuilder(
  document: ProcessBuilderDocument
): Promise<ProcessBuilderDocument> {
  assertScalarTransitionContract(document);
  const categoryId = Number(document.categoryId);
  const priorityId = Number(document.priorityId);
  const processTypeId = Number(document.processType);
  if (!document.name.trim()) throw new Error('Process name is required.');
  if (!Number.isSafeInteger(categoryId) || categoryId <= 0)
    throw new Error('Category is required.');
  if (!Number.isSafeInteger(priorityId) || priorityId <= 0)
    throw new Error('Priority is required.');
  if (!Number.isSafeInteger(processTypeId) || processTypeId <= 0)
    throw new Error('Process type is required.');

  await validateStoredDocumentOwnership(document);

  const existing = document.id !== 'new' ? await wfProcessApi.getById(Number(document.id)) : null;
  const record: WfProcessRecord = {
    ...(existing ?? {
      id: `new-${crypto.randomUUID()}`,
      recId: 0,
      code: null,
      usersProcesses: [],
      rowVersion: null,
      recVersion: 1,
      dataAreaId: 'dat',
      isSystemDefined: false,
      sortOrder: 0,
    }),
    name: document.name.trim(),
    ...(document.nameAlias !== undefined ? { nameAlias: document.nameAlias?.trim() || null } : {}),
    description: document.description.trim() || null,
    categoryId,
    priorityId,
    processTypeId,
    score: document.score,
    repeatIntervalHours: document.repeatIntervalHours ?? 0,
    isRepeatable: document.canRepeat,
    mandatoryDocuments: document.mandatoryDocs,
    isActive: document.active,
  };
  const persisted = existing
    ? await wfProcessApi.update(record)
    : await wfProcessApi.create({ ...record, code: null });
  const [serverSteps, activityTypes, stepCodeMetadata] = await Promise.all([
    wfStepApi.list(undefined, persisted.recId),
    wfActivityTypeApi.list(),
    getStepCodeMetadata(),
  ]);
  const variableResult = await saveProcessVariables({ ...document, id: String(persisted.recId) });
  const requestControlResult = await persistProcessRequestControls(
    {
      ...document,
      id: String(persisted.recId),
      variables: variableResult.variables,
    },
    false
  );

  const stepIds = new Map<string, number>();
  for (const step of document.steps) {
    const id = numericId(step.id);
    const current = id == null ? null : serverSteps.find((item) => item.recId === id);
    const stepRecord = {
      ...(current ?? {
        id: `new-${crypto.randomUUID()}`,
        recId: 0,
        code: null,
        description: null,
        rowVersion: null,
        recVersion: 1,
        dataAreaId: persisted.dataAreaId,
      }),
      code: current?.code ?? (stepCodeMetadata.manual ? step.code.trim() || null : null),
      name: step.name,
      ...(step.nameAlias !== undefined ? { nameAlias: step.nameAlias?.trim() || null } : {}),
      processId: persisted.recId,
      sortOrder: step.order,
      score: step.score,
      mustCompleteAll: step.allMandatory,
      isSystemDefined: step.systemField,
      isActive: step.active,
    };
    const savedStep = current
      ? await wfStepApi.update(stepRecord)
      : await wfStepApi.create(stepRecord);
    stepIds.set(step.id, savedStep.recId);
  }

  const [serverActivities, activityCodeMetadata] = await Promise.all([
    wfActivityApi.list(undefined, persisted.recId),
    getActivityCodeMetadata(),
  ]);
  const activityIds = new Map<string, number>();
  for (const step of document.steps) {
    const stepId = stepIds.get(step.id);
    if (!stepId) continue;
    for (const activity of step.activities) {
      const id = numericId(activity.id);
      const current = id == null ? null : serverActivities.find((item) => item.recId === id);
      const activityType = resolveActivityType(activityTypes, activity);
      const performerId = Number(activity.performer);
      if (!activityType) throw new Error(`No backend activity type matches '${activity.type}'.`);
      if (performerId <= 0)
        throw new Error(`Performer is required for activity '${activity.name}'.`);
      const activityRecord = {
        ...(current ?? {
          id: `new-${crypto.randomUUID()}`,
          recId: 0,
          code: null,
          description: null,
          rowVersion: null,
          recVersion: 1,
          dataAreaId: persisted.dataAreaId,
          sysNotificationTemplateId: null,
          isSystemNotificationEnabled: false,
          isEmailNotificationEnabled: false,
          isSmsNotificationEnabled: false,
          isWhatsAppNotificationEnabled: false,
          canViewPreviousSteps: false,
          canViewPreviousDocuments: false,
          extendedProperties: null,
          sortOrder: 0,
        }),
        code: current?.code ?? (activityCodeMetadata.manual ? activity.code.trim() || null : null),
        name: activity.name,
        ...(activity.nameAlias !== undefined
          ? { nameAlias: activity.nameAlias?.trim() || null }
          : {}),
        stepId,
        activityTypeId: activityType.recId,
        performerId,
        score: activity.score,
        sortOrder: activity.sortOrder,
        mandatoryDocuments: activity.mandatoryDocs,
        isAutoPassEnabled: activity.autoPassEnabled,
        autoPassAfterHours: activity.autoPassingHours,
        sysNotificationTemplateId:
          activity.sysNotificationTemplateId === undefined
            ? (current?.sysNotificationTemplateId ?? null)
            : activity.sysNotificationTemplateId,
        isSystemNotificationEnabled:
          activity.isSystemNotificationEnabled ?? current?.isSystemNotificationEnabled ?? false,
        isEmailNotificationEnabled:
          activity.isEmailNotificationEnabled ?? current?.isEmailNotificationEnabled ?? false,
        isSmsNotificationEnabled:
          activity.isSmsNotificationEnabled ?? current?.isSmsNotificationEnabled ?? false,
        isWhatsAppNotificationEnabled:
          activity.isWhatsAppNotificationEnabled ?? current?.isWhatsAppNotificationEnabled ?? false,
        canViewPreviousSteps:
          activity.canViewPreviousSteps ?? current?.canViewPreviousSteps ?? false,
        canViewPreviousDocuments:
          activity.canViewPreviousDocuments ?? current?.canViewPreviousDocuments ?? false,
        isActive: activity.active,
      };
      const savedActivity = current
        ? await wfActivityApi.update(activityRecord)
        : await wfActivityApi.create(activityRecord);
      activityIds.set(activity.id, savedActivity.recId);
    }
  }

  await syncActivityControls(
    { ...document, id: String(persisted.recId), variables: variableResult.variables },
    persisted.recId,
    activityIds
  );

  const persistedTransitionsDocument: ProcessBuilderDocument = {
    ...document,
    id: String(persisted.recId),
    variables: variableResult.variables,
    requestControls: requestControlResult.controls,
    steps: document.steps.map((step) => ({
      ...step,
      id: String(stepIds.get(step.id) ?? step.id),
      activities: step.activities.map((activity) => ({
        ...activity,
        id: String(activityIds.get(activity.id) ?? activity.id),
      })),
    })),
    transitions: document.transitions.map((transition) => ({
      ...transition,
      sourceStepId: String(stepIds.get(transition.sourceStepId) ?? transition.sourceStepId),
      targetStepId: String(stepIds.get(transition.targetStepId) ?? transition.targetStepId),
      variableId: variableResult.variableIds[transition.variableId] ?? transition.variableId,
      triggerId:
        transition.triggerSource === 'requestControl'
          ? (requestControlResult.controlIds[transition.triggerId] ?? transition.triggerId)
          : transition.triggerSource === 'activity'
            ? String(activityIds.get(transition.triggerId) ?? transition.triggerId)
            : '',
    })),
  };
  return saveProcessTransitions(persistedTransitionsDocument);
}

async function validateStoredDocumentOwnership(document: ProcessBuilderDocument): Promise<void> {
  const processId = document.id === 'new' ? null : numericId(document.id);
  if (document.id !== 'new' && (!processId || !Number.isSafeInteger(processId)))
    throw new Error('Process identity is invalid. Reload before saving.');
  const [
    variables,
    steps,
    activities,
    requestControls,
    activityControls,
    requestValidations,
    activityValidations,
    transitions,
  ] = await Promise.all([
    wfVariableApi.list(undefined, processId ?? undefined),
    wfStepApi.list(undefined, processId ?? undefined),
    wfActivityApi.list(undefined, processId ?? undefined),
    wfRequestControlApi.list(undefined, processId ?? undefined),
    wfActivityControlApi.list(undefined, processId ?? undefined),
    wfRequestControlValidationApi.list(undefined, processId ?? undefined),
    wfActivityControlValidationApi.list(undefined, processId ?? undefined),
    wfTransitionApi.list(undefined, processId ?? undefined),
  ]);
  validateRecordOwnership(
    document.variables,
    variables.filter((item) => item.processId === processId),
    'Variables'
  );
  validateRecordOwnership(
    document.steps,
    steps.filter((item) => item.processId === processId),
    'Steps'
  );
  validateRecordOwnership(
    document.requestControls,
    requestControls.filter((item) => item.processId === processId),
    'Request controls'
  );
  validateRecordOwnership(
    document.transitions,
    transitions.filter((item) => item.processId === processId),
    'Transitions'
  );
  validateRecordOwnership(
    document.steps.flatMap((step) => step.activities),
    activities,
    'Activities'
  );
  validateRecordOwnership(
    document.steps.flatMap((step) => step.activities.flatMap((activity) => activity.controls)),
    activityControls,
    'Activity controls'
  );
  for (const control of document.requestControls)
    validateRecordOwnership(
      control.validations,
      requestValidations.filter((item) => item.requestControlId === numericId(control.id)),
      `Request control '${control.label}' validations`
    );
  for (const step of document.steps) {
    validateRecordOwnership(
      step.activities,
      activities.filter((item) => item.stepId === numericId(step.id)),
      `Step '${step.name}' activities`
    );
    for (const activity of step.activities) {
      validateRecordOwnership(
        activity.controls,
        activityControls.filter((item) => item.activityId === numericId(activity.id)),
        `Activity '${activity.name}' controls`
      );
      for (const control of activity.controls)
        validateRecordOwnership(
          control.validations,
          activityValidations.filter((item) => item.activityControlId === numericId(control.id)),
          `Activity control '${control.label}' validations`
        );
    }
  }
}

export interface SaveProcessVariablesResult {
  variables: BuilderVariable[];
  variableIds: Record<string, string>;
}

export async function saveProcessVariables(
  document: ProcessBuilderDocument
): Promise<SaveProcessVariablesResult> {
  const processId = Number(document.id);
  if (!Number.isInteger(processId) || processId <= 0)
    throw new Error('Save the process before saving variables.');
  validateVariables(document.variables);

  const [process, allVariables, codeMetadata, dataTypes] = await Promise.all([
    wfProcessApi.getById(processId),
    wfVariableApi.list(undefined, processId),
    getVariableCodeMetadata(),
    wfDataTypeApi.list(),
  ]);
  const serverVariables = allVariables.filter((item) => item.processId === processId);
  validateRecordOwnership(document.variables, serverVariables, 'Variables');
  const resolvedTypes = new Map(
    document.variables.map((variable) => [
      variable.id,
      resolveVariableDataTypeId(
        variable.dataType,
        dataTypes,
        serverVariables.find((item) => item.recId === numericId(variable.id))?.dataTypeId
      ),
    ])
  );
  const retainedIds = new Set(
    document.variables
      .map((variable) => numericId(variable.id))
      .filter((id): id is number => id != null)
  );

  for (const variable of serverVariables) {
    if (!retainedIds.has(variable.recId)) await wfVariableApi.delete(variable);
  }

  const savedVariableIds = new Map<string, number>();
  for (const variable of [...document.variables].sort((a, b) => a.sortOrder - b.sortOrder)) {
    const id = numericId(variable.id);
    const current = id == null ? null : serverVariables.find((item) => item.recId === id);
    const variableRecord = {
      ...(current ?? {
        id: `new-${crypto.randomUUID()}`,
        recId: 0,
        code: null,
        rowVersion: null,
        recVersion: 1,
        dataAreaId: process.dataAreaId,
        dataType: null,
        process: null,
      }),
      // Automatic sequences allocate the authoritative code during create.
      code: current?.code ?? (codeMetadata.manual ? variable.code.trim() || null : null),
      name: variable.name.trim(),
      ...(variable.nameAlias !== undefined
        ? { nameAlias: variable.nameAlias?.trim() || null }
        : {}),
      description: variable.description.trim() || null,
      processId,
      dataTypeId: resolvedTypes.get(variable.id)!,
      sortOrder: variable.sortOrder,
      isActive: variable.active,
    };
    const saved = current
      ? await wfVariableApi.update(variableRecord)
      : await wfVariableApi.create(variableRecord);
    savedVariableIds.set(variable.id, saved.recId);
  }

  const variables = (await wfVariableApi.list(undefined, processId))
    .filter((variable) => variable.processId === processId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((variable) => toBuilderVariable(variable, dataTypes));
  return {
    variables,
    variableIds: Object.fromEntries(
      [...savedVariableIds].map(([localId, persistedId]) => [localId, String(persistedId)])
    ),
  };
}

export interface SaveProcessStepsResult {
  steps: BuilderStep[];
  stepIds: Record<string, string>;
}

export async function saveProcessSteps(
  document: ProcessBuilderDocument
): Promise<SaveProcessStepsResult> {
  const processId = Number(document.id);
  if (!Number.isInteger(processId) || processId <= 0)
    throw new Error('Save the process before saving steps.');

  const names = new Set<string>();
  for (const [index, step] of document.steps.entries()) {
    const name = step.name.trim();
    if (!name) throw new Error(`Step ${index + 1}: name is required.`);
    const normalizedName = name.toLocaleLowerCase();
    if (names.has(normalizedName)) throw new Error(`Step name '${name}' is duplicated.`);
    names.add(normalizedName);
    if (!Number.isInteger(step.order) || step.order < 0 || step.order > 255)
      throw new Error(`Step '${name}': order must be a whole number from 0 to 255.`);
  }

  const [process, allSteps, codeMetadata] = await Promise.all([
    wfProcessApi.getById(processId),
    wfStepApi.list(undefined, processId),
    getStepCodeMetadata(),
  ]);
  const serverSteps = allSteps.filter((step) => step.processId === processId);
  validateRecordOwnership(document.steps, serverSteps, 'Steps');
  const retainedIds = new Set(
    document.steps.map((step) => numericId(step.id)).filter((id): id is number => id != null)
  );

  for (const step of serverSteps) {
    if (!retainedIds.has(step.recId)) await wfStepApi.delete(step);
  }

  const savedStepIds = new Map<string, number>();
  for (const step of [...document.steps].sort((a, b) => a.order - b.order)) {
    const id = numericId(step.id);
    const current = id == null ? null : serverSteps.find((item) => item.recId === id);
    const record = {
      ...(current ?? {
        id: `new-${crypto.randomUUID()}`,
        recId: 0,
        code: null,
        description: null,
        rowVersion: null,
        recVersion: 1,
        dataAreaId: process.dataAreaId,
      }),
      code: current?.code ?? (codeMetadata.manual ? step.code.trim() || null : null),
      name: step.name.trim(),
      ...(step.nameAlias !== undefined ? { nameAlias: step.nameAlias?.trim() || null } : {}),
      processId,
      sortOrder: step.order,
      score: step.score,
      mustCompleteAll: step.allMandatory,
      isSystemDefined: step.systemField,
      isActive: step.active,
    };
    const saved = current ? await wfStepApi.update(record) : await wfStepApi.create(record);
    savedStepIds.set(step.id, saved.recId);
  }

  const reloaded = await loadProcessBuilder(processId);
  return {
    steps: reloaded.steps,
    stepIds: Object.fromEntries(
      [...savedStepIds].map(([localId, persistedId]) => [localId, String(persistedId)])
    ),
  };
}

async function syncActivityControls(
  document: ProcessBuilderDocument,
  processId: number,
  activityIds: Map<string, number>
): Promise<void> {
  const [process, serverControls, controlTypes, serverValidations, serverOptions, serverMappings] =
    await Promise.all([
      wfProcessApi.getById(processId),
      wfActivityControlApi.list(undefined, processId),
      wfControlApi.list(),
      wfActivityControlValidationApi.list(undefined, processId),
      wfActivityControlOptionApi.list(undefined, processId),
      wfActivityMappingVariableApi.list(),
    ]);
  const persistedActivityIds = new Set(activityIds.values());
  const processControls = serverControls.filter((control) =>
    persistedActivityIds.has(control.activityId)
  );
  const controls = document.steps.flatMap((step) =>
    step.activities.flatMap((activity) =>
      activity.controls.map((control, controlIndex) => ({
        activity,
        control: { ...control, sortOrder: controlIndex + 1 },
      }))
    )
  );
  const retainedIds = new Set(
    controls.map(({ control }) => numericId(control.id)).filter((id): id is number => id != null)
  );
  validateRecordOwnership(
    controls.map(({ control }) => control),
    processControls,
    'Activity controls'
  );

  const resolved = controls.map(({ activity, control }, index) => {
    validateControlDateRange(control);
    const activityId = activityIds.get(activity.id);
    if (!activityId) throw new Error(`Save activity '${activity.name}' before saving its form.`);
    validateRecordOwnership(
      [control],
      processControls.filter((item) => item.activityId === activityId),
      `Activity '${activity.name}' controls`
    );
    validateRecordOwnership(
      control.validations,
      serverValidations.filter((item) => item.activityControlId === numericId(control.id)),
      `Activity control '${control.label}' validations`
    );
    if (!control.label.trim()) throw new Error(`Activity control ${index + 1}: label is required.`);
    if (!Number.isInteger(control.sortOrder) || control.sortOrder < 0 || control.sortOrder > 255)
      throw new Error(`Activity control '${control.label}': sort order must be from 0 to 255.`);
    const controlType =
      controlTypes.find((item) => item.recId === Number(control.controlId)) ??
      controlTypes.find(
        (item) =>
          builderControlType(`${item.controlType ?? ''} ${item.name ?? ''}`) === control.type
      );
    if (!controlType) throw new Error(`No backend WfControl matches '${control.type}'.`);
    if (optionControlTypes.has(control.type)) {
      const values = control.options.map((option) => option.trim()).filter(Boolean);
      if (new Set(values.map((option) => option.toLocaleLowerCase())).size !== values.length)
        throw new Error(`Activity control '${control.label}': option names must be unique.`);
      matchStoredOptions(
        values,
        serverOptions.filter((option) => option.activityControlId === numericId(control.id)),
        control.optionIds?.filter((_, optionIndex) => Boolean(control.options[optionIndex]?.trim()))
      );
    }
    const storedControl = processControls.find((item) => item.recId === numericId(control.id));
    readControlMetadataForSave(
      storedControl?.extendedProperties,
      `${control.label}: ExtendedProperties`
    );
    readControlMetadataForSave(storedControl?.validationRules, `${control.label}: ValidationRules`);
    for (const rule of control.validations) {
      if ((rule.type === 'minDate' || rule.type === 'maxDate') && !resolveDateBound(rule.value))
        throw new Error(
          `Control '${control.label}': invalid date bound. Use yyyy-MM-dd, today, today+1y, today+6m or today-30d (UTC).`
        );
      if (!rule.type) throw new Error(`Validation type is required for '${control.label}'.`);
      if (validationUsesCustomMessage(rule.type) && !rule.message.trim())
        throw new Error(`Error message is required for '${control.label}'.`);
    }
    return { activityId, control, controlType };
  });

  for (const mapping of serverMappings.filter(
    (item) =>
      processControls.some((control) => control.recId === item.activityControlId) &&
      !retainedIds.has(item.activityControlId)
  ))
    await wfActivityMappingVariableApi.delete(mapping);
  for (const control of processControls) {
    if (!retainedIds.has(control.recId)) await wfActivityControlApi.delete(control);
  }

  const savedControlIds = new Map<string, number>();
  for (const { activityId, control, controlType } of resolved) {
    const id = numericId(control.id);
    const current = id == null ? null : processControls.find((item) => item.recId === id);
    const record = {
      ...(current ?? {
        id: `new-${crypto.randomUUID()}`,
        recId: 0,
        code: control.code.trim() || null,
        description: null,
        rowVersion: null,
        recVersion: 1,
        dataAreaId: process.dataAreaId,
        mandatory: false,
        uniqueKey: false,
        usedAsCriteria: false,
        usedInSearch: false,
      }),
      name: control.label.trim(),
      nameAlias: control.labelAR.trim() || null,
      activityId,
      processId,
      controlId: controlType.recId,
      mandatory: control.required,
      uniqueKey: control.uniqueKey,
      score: control.score,
      usedAsCriteria: control.usedAsCriteria,
      usedInSearch: false,
      sortOrder: control.sortOrder,
      validationRules: JSON.stringify({
        ...readControlMetadataForSave(
          current?.validationRules,
          `${control.label}: ValidationRules`
        ),
        validations: control.validations,
      }),
      extendedProperties: JSON.stringify({
        ...readControlMetadataForSave(
          current?.extendedProperties,
          `${control.label}: ExtendedProperties`
        ),
        labelAR: control.labelAR,
        labelColor: control.labelColor,
        required: control.required,
        readOnly: control.readOnly,
        visible: control.visible,
        uniqueKey: control.uniqueKey,
        usedAsCriteria: control.usedAsCriteria,
        defaultValue: control.defaultValue,
        columnSpan: control.columnSpan ?? 1,
        optionFeatureConfigurations: control.options.flatMap((label, index) =>
          label.trim()
            ? [normalizeOptionFeatureConfiguration(control.optionFeatureConfigurations?.[index])]
            : []
        ),
      }),
      isActive: control.visible,
    };
    const saved = current
      ? await wfActivityControlApi.update(record)
      : await wfActivityControlApi.create(record);
    savedControlIds.set(control.id, saved.recId);
  }

  const retainedValidationIds = new Set(
    controls
      .flatMap(({ control }) => control.validations)
      .map((rule) => numericId(rule.id))
      .filter((id): id is number => id != null)
  );
  const retainedControlIds = new Set(savedControlIds.values());
  for (const validation of serverValidations) {
    if (
      retainedControlIds.has(validation.activityControlId) &&
      !retainedValidationIds.has(validation.recId)
    )
      await wfActivityControlValidationApi.delete(validation);
  }
  for (const { control } of controls) {
    const activityControlId = savedControlIds.get(control.id);
    if (!activityControlId) continue;
    for (const [ruleIndex, rule] of control.validations.entries()) {
      const id = numericId(rule.id);
      const current = id == null ? null : serverValidations.find((item) => item.recId === id);
      const record = {
        ...(current ?? {
          id: `new-${crypto.randomUUID()}`,
          recId: 0,
          rowVersion: null,
          recVersion: 1,
          dataAreaId: process.dataAreaId,
        }),
        activityControlId,
        validationType: builderValidationType(rule.type),
        validationExpression: rule.secondaryValue.trim() || null,
        operator: rule.operator.trim() || null,
        value: rule.value.trim() || null,
        maskInput: rule.mask.trim() || null,
        errorMessage: resolvedValidationMessage(rule),
        severity: rule.severity,
        sortOrder: (ruleIndex + 1) * 10,
        isActive: rule.active,
      };
      if (current) await wfActivityControlValidationApi.update(record);
      else await wfActivityControlValidationApi.create(record);
    }
  }

  const existingOptionsByControl = new Map<number, typeof serverOptions>();
  for (const option of serverOptions) {
    const options = existingOptionsByControl.get(option.activityControlId) ?? [];
    options.push(option);
    existingOptionsByControl.set(option.activityControlId, options);
  }
  for (const { control } of controls) {
    const activityControlId = savedControlIds.get(control.id);
    if (!activityControlId) continue;
    const existing = (existingOptionsByControl.get(activityControlId) ?? []).sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
    const entries = optionControlTypes.has(control.type)
      ? control.options
          .map((option, index) => ({
            value: option.trim(),
            nameAlias: control.optionAliases?.[index]?.trim() || null,
          }))
          .filter((entry) => Boolean(entry.value))
      : [];
    const values = entries.map((entry) => entry.value);
    const matched = matchStoredOptions(
      values,
      existing,
      values.length === 0
        ? []
        : control.optionIds?.filter((_, index) => Boolean(control.options[index]?.trim()))
    );
    const retainedOptionIds = new Set(matched.map((item) => item?.recId));
    for (const stale of existing.filter(
      (item) => item.isActive !== false && !retainedOptionIds.has(item.recId)
    ))
      await wfActivityControlOptionApi.delete(stale);
    for (const [index, value] of values.entries()) {
      const current = matched[index];
      const record = {
        ...(current ?? {
          id: `new-${crypto.randomUUID()}`,
          recId: 0,
          rowVersion: null,
          recVersion: 1,
          dataAreaId: process.dataAreaId,
        }),
        activityControlId,
        value: current?.value ?? value,
        name: value,
        nameAlias: entries[index].nameAlias,
        sortOrder: (index + 1) * 10,
        isActive: true,
      };
      if (current) await wfActivityControlOptionApi.update(record);
      else await wfActivityControlOptionApi.create(record);
    }
  }

  const processMappings = serverMappings.filter((mapping) =>
    retainedControlIds.has(mapping.activityControlId)
  );
  for (const { control } of controls) {
    const activityControlId = savedControlIds.get(control.id);
    if (!activityControlId) continue;
    const current = processMappings.find(
      (mapping) => mapping.activityControlId === activityControlId
    );
    const variableId = control.bindVariableId ? numericId(control.bindVariableId) : null;
    if (control.bindVariableId && !variableId)
      throw new Error(`Activity control '${control.label}': save and select a workflow variable.`);
    if (!variableId) {
      if (current) await wfActivityMappingVariableApi.delete(current);
      continue;
    }
    if (current) {
      if (current.variableId !== variableId || !current.isActive)
        await wfActivityMappingVariableApi.update({ ...current, variableId, isActive: true });
    } else {
      await wfActivityMappingVariableApi.create({
        id: `new-${crypto.randomUUID()}`,
        recId: 0,
        activityControlId,
        variableId,
        variableOrder: control.sortOrder,
        isActive: true,
        rowVersion: null,
        recVersion: 1,
        dataAreaId: process.dataAreaId,
      });
    }
  }
}

export interface SaveProcessActivitiesResult {
  document: ProcessBuilderDocument;
  activityIds: Record<string, string>;
}

export async function saveProcessActivities(
  document: ProcessBuilderDocument
): Promise<SaveProcessActivitiesResult> {
  const processId = Number(document.id);
  if (!Number.isInteger(processId) || processId <= 0)
    throw new Error('Save the process before saving activities.');
  const unsavedStep = document.steps.find((step) => numericId(step.id) == null);
  if (unsavedStep) throw new Error(`Save step '${unsavedStep.name}' before adding its activities.`);

  const [process, serverActivities, serverControls, activityTypes, codeMetadata, serverSteps] =
    await Promise.all([
      wfProcessApi.getById(processId),
      wfActivityApi.list(undefined, processId),
      wfActivityControlApi.list(undefined, processId),
      wfActivityTypeApi.list(),
      getActivityCodeMetadata(),
      wfStepApi.list(undefined, processId),
    ]);
  validateRecordOwnership(
    document.steps,
    serverSteps.filter((step) => step.processId === processId),
    'Activity parent steps'
  );
  for (const step of document.steps)
    validateRecordOwnership(
      step.activities,
      serverActivities.filter((activity) => activity.stepId === Number(step.id)),
      `Step '${step.name}' activities`
    );
  const stepIds = new Set(document.steps.map((step) => Number(step.id)));
  const processActivities = serverActivities.filter((activity) => stepIds.has(activity.stepId));
  validateRecordOwnership(
    document.steps.flatMap((step) => step.activities),
    processActivities,
    'Activities'
  );
  const retainedIds = new Set(
    document.steps
      .flatMap((step) => step.activities)
      .map((activity) => numericId(activity.id))
      .filter((id): id is number => id != null)
  );

  for (const activity of document.steps.flatMap((step) => step.activities)) {
    if (!activity.name.trim()) throw new Error('Activity name is required.');
    const activityType = resolveActivityType(activityTypes, activity);
    if (!activityType) throw new Error(`No backend activity type matches '${activity.type}'.`);
    if (Number(activity.performer) <= 0)
      throw new Error(`Performer is required for activity '${activity.name}'.`);
  }

  for (const activity of processActivities) {
    if (!retainedIds.has(activity.recId)) {
      for (const control of serverControls.filter((item) => item.activityId === activity.recId))
        await wfActivityControlApi.delete(control);
      await wfActivityApi.delete(activity);
    }
  }

  const activityIds = new Map<string, number>();
  for (const step of document.steps) {
    for (const activity of step.activities) {
      const activityType = resolveActivityType(activityTypes, activity);
      if (!activityType) continue; // Validated before mutations.
      const performerId = Number(activity.performer);
      const id = numericId(activity.id);
      const current = id == null ? null : processActivities.find((item) => item.recId === id);
      const record = {
        ...(current ?? {
          id: `new-${crypto.randomUUID()}`,
          recId: 0,
          code: null,
          description: null,
          rowVersion: null,
          recVersion: 1,
          dataAreaId: process.dataAreaId,
          sysNotificationTemplateId: null,
          isSystemNotificationEnabled: false,
          isEmailNotificationEnabled: false,
          isSmsNotificationEnabled: false,
          isWhatsAppNotificationEnabled: false,
          canViewPreviousSteps: false,
          canViewPreviousDocuments: false,
          extendedProperties: null,
          sortOrder: 0,
        }),
        code: current?.code ?? (codeMetadata.manual ? activity.code.trim() || null : null),
        name: activity.name.trim(),
        ...(activity.nameAlias !== undefined
          ? { nameAlias: activity.nameAlias?.trim() || null }
          : {}),
        stepId: Number(step.id),
        activityTypeId: activityType.recId,
        performerId,
        score: activity.score,
        sortOrder: activity.sortOrder,
        mandatoryDocuments: activity.mandatoryDocs,
        isAutoPassEnabled: activity.autoPassEnabled,
        autoPassAfterHours: activity.autoPassingHours,
        sysNotificationTemplateId:
          activity.sysNotificationTemplateId === undefined
            ? (current?.sysNotificationTemplateId ?? null)
            : activity.sysNotificationTemplateId,
        isSystemNotificationEnabled:
          activity.isSystemNotificationEnabled ?? current?.isSystemNotificationEnabled ?? false,
        isEmailNotificationEnabled:
          activity.isEmailNotificationEnabled ?? current?.isEmailNotificationEnabled ?? false,
        isSmsNotificationEnabled:
          activity.isSmsNotificationEnabled ?? current?.isSmsNotificationEnabled ?? false,
        isWhatsAppNotificationEnabled:
          activity.isWhatsAppNotificationEnabled ?? current?.isWhatsAppNotificationEnabled ?? false,
        canViewPreviousSteps:
          activity.canViewPreviousSteps ?? current?.canViewPreviousSteps ?? false,
        canViewPreviousDocuments:
          activity.canViewPreviousDocuments ?? current?.canViewPreviousDocuments ?? false,
        isActive: activity.active,
      };
      const saved = current
        ? await wfActivityApi.update(record)
        : await wfActivityApi.create(record);
      activityIds.set(activity.id, saved.recId);
    }
  }

  await syncActivityControls(document, processId, activityIds);

  return {
    document: await loadProcessBuilder(processId),
    activityIds: Object.fromEntries(
      [...activityIds].map(([localId, persistedId]) => [localId, String(persistedId)])
    ),
  };
}

export interface SaveProcessRequestControlsResult {
  controls: BuilderControl[];
  controlIds: Record<string, string>;
}

export async function saveProcessRequestControls(
  document: ProcessBuilderDocument
): Promise<SaveProcessRequestControlsResult> {
  return persistProcessRequestControls(document, true);
}

async function persistProcessRequestControls(
  document: ProcessBuilderDocument,
  reload: boolean
): Promise<SaveProcessRequestControlsResult> {
  const processId = Number(document.id);
  if (!Number.isInteger(processId) || processId <= 0)
    throw new Error('Save the process before saving request controls.');
  const [
    process,
    serverControls,
    controlTypes,
    codeMetadata,
    serverValidations,
    serverOptions,
    serverMappings,
  ] = await Promise.all([
    wfProcessApi.getById(processId),
    wfRequestControlApi.list(undefined, processId),
    wfControlApi.list(),
    getRequestControlCodeMetadata(),
    wfRequestControlValidationApi.list(undefined, processId),
    wfRequestControlOptionApi.list(undefined, processId),
    wfRequestMappingVariableApi.list(),
  ]);
  const processControls = serverControls.filter((control) => control.processId === processId);
  validateRecordOwnership(document.requestControls, processControls, 'Request controls');
  const requestControls = document.requestControls.map((control, index) => ({
    ...control,
    sortOrder: index + 1,
  }));
  validateVisibilityCycles(requestControls);
  const retainedIds = new Set(
    requestControls.map((control) => numericId(control.id)).filter((id): id is number => id != null)
  );
  const resolved = requestControls.map((control, index) => {
    validateControlDateRange(control);
    validateRecordOwnership(
      control.validations,
      serverValidations.filter((item) => item.requestControlId === numericId(control.id)),
      `Request control '${control.label}' validations`
    );
    if (!control.label.trim()) throw new Error(`Request control ${index + 1}: label is required.`);
    if (
      control.visibilityCondition &&
      !requestControls.some((source) => source.id === control.visibilityCondition?.variableId)
    )
      throw new Error(
        `Request control '${control.label}': visibility source is outside the current request form.`
      );
    if (!Number.isInteger(control.sortOrder) || control.sortOrder < 0 || control.sortOrder > 255)
      throw new Error(`Request control '${control.label}': sort order must be from 0 to 255.`);
    const controlType =
      controlTypes.find((item) => item.recId === Number(control.controlId)) ??
      controlTypes.find(
        (item) =>
          builderControlType(`${item.controlType ?? ''} ${item.name ?? ''}`) === control.type
      );
    if (!controlType) throw new Error(`No backend WfControl matches '${control.type}'.`);
    if (optionControlTypes.has(control.type)) {
      const normalizedOptions = control.options.map((option) => option.trim()).filter(Boolean);
      for (const [optionIndex, label] of control.options.entries()) {
        if (!label.trim()) continue;
        const features = normalizeOptionFeatureConfiguration(
          control.optionFeatureConfigurations?.[optionIndex]
        );
        for (const targetId of features.visibleControlIds) {
          if (!requestControls.some((target) => target.id === targetId))
            throw new Error(
              `Request control '${control.label}', option '${label}': visibility target is outside the current request form.`
            );
        }
      }
      if (
        new Set(normalizedOptions.map((option) => option.toLocaleLowerCase())).size !==
        normalizedOptions.length
      )
        throw new Error(`Request control '${control.label}': option names must be unique.`);
      const matchedOptions = matchStoredOptions(
        normalizedOptions,
        serverOptions.filter((option) => option.requestControlId === numericId(control.id)),
        control.optionIds?.filter((_, optionIndex) => Boolean(control.options[optionIndex]?.trim()))
      );
      for (const option of matchedOptions)
        readControlMetadataForSave(
          option?.extendedProperties,
          `${control.label}: option ExtendedProperties`
        );
    }
    const storedControl = processControls.find((item) => item.recId === numericId(control.id));
    readControlMetadataForSave(
      storedControl?.extendedProperties,
      `${control.label}: ExtendedProperties`
    );
    readControlMetadataForSave(storedControl?.validationRules, `${control.label}: ValidationRules`);
    for (const rule of control.validations) {
      if ((rule.type === 'minDate' || rule.type === 'maxDate') && !resolveDateBound(rule.value))
        throw new Error(
          `Control '${control.label}': invalid date bound. Use yyyy-MM-dd, today, today+1y, today+6m or today-30d (UTC).`
        );
      if (!rule.type) throw new Error(`Validation type is required for '${control.label}'.`);
      if (validationUsesCustomMessage(rule.type) && !rule.message.trim())
        throw new Error(`Error message is required for '${control.label}'.`);
    }
    return { control, controlType };
  });

  for (const mapping of serverMappings.filter(
    (item) =>
      processControls.some((control) => control.recId === item.requestControlId) &&
      !retainedIds.has(item.requestControlId)
  ))
    await wfRequestMappingVariableApi.delete(mapping);
  for (const control of processControls) {
    if (!retainedIds.has(control.recId)) await wfRequestControlApi.delete(control);
  }
  const savedControlIds = new Map<string, number>();
  const savedControlRecords = new Map<number, WfRequestControlRecord>();
  for (const { control, controlType } of resolved) {
    const id = numericId(control.id);
    const current = id == null ? null : processControls.find((item) => item.recId === id);
    const record = {
      ...(current ?? {
        id: `new-${crypto.randomUUID()}`,
        recId: 0,
        code: null,
        description: null,
        rowVersion: null,
        recVersion: 1,
        dataAreaId: process.dataAreaId,
        mandatory: false,
        uniqueKey: false,
        usedAsCriteria: false,
        canFilter: true,
        canGroup: true,
        canSort: true,
        referenceType: null,
        fieldRole: 'Dimension',
        dataType: 'String',
        defaultAggregation: 'NONE',
      }),
      code: current?.code ?? (codeMetadata.manual ? control.code.trim() || null : null),
      name: control.label.trim(),
      nameAlias: control.labelAR.trim() || null,
      processId,
      controlId: controlType.recId,
      score: control.score,
      sortOrder: control.sortOrder,
      mandatory: control.required,
      uniqueKey: control.uniqueKey,
      usedAsCriteria: control.usedAsCriteria,
      canFilter: control.canFilter,
      canGroup: control.canGroup,
      canSort: control.canSort,
      referenceType: control.referenceType,
      fieldRole: control.fieldRole,
      dataType: control.dataType,
      defaultAggregation: control.defaultAggregation,
      validationRules: JSON.stringify({
        ...readControlMetadataForSave(
          current?.validationRules,
          `${control.label}: ValidationRules`
        ),
        validations: control.validations,
      }),
      extendedProperties: JSON.stringify({
        ...readControlMetadataForSave(
          current?.extendedProperties,
          `${control.label}: ExtendedProperties`
        ),
        labelAR: control.labelAR,
        labelColor: control.labelColor,
        required: control.required,
        readOnly: control.readOnly,
        visible: control.visible,
        uniqueKey: control.uniqueKey,
        usedAsCriteria: control.usedAsCriteria,
        defaultValue: control.defaultValue,
        columnSpan: control.columnSpan ?? 1,
        referenceFilter:
          control.referenceType === 'Employee' || control.referenceType === 'Showroom'
            ? (control.referenceFilter ?? {
                departmentId: null,
                occupationId: null,
                managerLevel: null,
                rules: [],
              })
            : undefined,
      }),
      isActive: control.visible,
    };
    const saved = current
      ? await wfRequestControlApi.update(record)
      : await wfRequestControlApi.create(record);
    savedControlIds.set(control.id, saved.recId);
    savedControlRecords.set(saved.recId, saved);
  }

  const retainedValidationIds = new Set(
    requestControls
      .flatMap((control) => control.validations)
      .map((rule) => numericId(rule.id))
      .filter((id): id is number => id != null)
  );
  const retainedControlIds = new Set([...savedControlIds.values()]);
  for (const validation of serverValidations) {
    if (
      retainedControlIds.has(validation.requestControlId) &&
      !retainedValidationIds.has(validation.recId)
    )
      await wfRequestControlValidationApi.delete(validation);
  }
  for (const control of requestControls) {
    const requestControlId = savedControlIds.get(control.id);
    if (!requestControlId) continue;
    for (const [ruleIndex, rule] of control.validations.entries()) {
      const id = numericId(rule.id);
      const current = id == null ? null : serverValidations.find((item) => item.recId === id);
      const record = {
        ...(current ?? {
          id: `new-${crypto.randomUUID()}`,
          recId: 0,
          rowVersion: null,
          recVersion: 1,
          dataAreaId: process.dataAreaId,
        }),
        requestControlId,
        validationType: builderValidationType(rule.type),
        validationExpression: rule.secondaryValue.trim() || null,
        operator: rule.operator.trim() || null,
        value: rule.value.trim() || null,
        maskInput: rule.mask.trim() || null,
        errorMessage: resolvedValidationMessage(rule),
        errorMessageAlias: rule.messageAlias?.trim() || null,
        severity: rule.severity,
        sortOrder: (ruleIndex + 1) * 10,
        isActive: rule.active,
      };
      if (current) await wfRequestControlValidationApi.update(record);
      else await wfRequestControlValidationApi.create(record);
    }
  }
  const existingOptionsByControl = new Map<number, typeof serverOptions>();
  for (const option of serverOptions) {
    const options = existingOptionsByControl.get(option.requestControlId) ?? [];
    options.push(option);
    existingOptionsByControl.set(option.requestControlId, options);
  }
  for (const control of requestControls) {
    const requestControlId = savedControlIds.get(control.id);
    if (!requestControlId) continue;
    const existing = (existingOptionsByControl.get(requestControlId) ?? []).sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
    const entries = optionControlTypes.has(control.type)
      ? control.options
          .map((option, index) => {
            const features = normalizeOptionFeatureConfiguration(
              control.optionFeatureConfigurations?.[index]
            );
            const resolveControlId = (value: string) => savedControlIds.get(value) ?? Number(value);
            return {
              value: option.trim(),
              nameAlias: control.optionAliases?.[index]?.trim() || null,
              score: control.optionScores?.[index] ?? 0,
              extendedProperties: JSON.stringify({
                ...features,
                visibleControlIds: features.visibleControlIds
                  .map(resolveControlId)
                  .filter((value) => value > 0)
                  .map(String),
              }),
            };
          })
          .filter((entry) => Boolean(entry.value))
      : [];
    const matched = matchStoredOptions(
      entries.map((entry) => entry.value),
      existing,
      entries.length === 0
        ? []
        : control.optionIds?.filter((_, index) => Boolean(control.options[index]?.trim()))
    );
    const retainedOptionIds = new Set(matched.map((item) => item?.recId));
    for (const stale of existing.filter(
      (item) => item.isActive !== false && !retainedOptionIds.has(item.recId)
    ))
      await wfRequestControlOptionApi.delete(stale);
    for (const [index, entry] of entries.entries()) {
      const current = matched[index];
      const record = {
        ...(current ?? {
          id: `new-${crypto.randomUUID()}`,
          recId: 0,
          rowVersion: null,
          recVersion: 1,
          dataAreaId: process.dataAreaId,
          extendedProperties: null,
        }),
        requestControlId,
        value: current?.value ?? entry.value,
        name: entry.value,
        nameAlias: entry.nameAlias,
        score: entry.score,
        sortOrder: (index + 1) * 10,
        extendedProperties: JSON.stringify({
          ...readControlMetadataForSave(
            current?.extendedProperties,
            `${control.label}: option ExtendedProperties`
          ),
          allowFileUpload: undefined,
          sendAlert: undefined,
          ...readControlMetadataForSave(
            entry.extendedProperties,
            `${control.label}: option ExtendedProperties`
          ),
        }),
        isActive: true,
      };
      if (current) await wfRequestControlOptionApi.update(record);
      else await wfRequestControlOptionApi.create(record);
    }
  }
  for (const control of requestControls) {
    const requestControlId = savedControlIds.get(control.id);
    if (!requestControlId) continue;
    const saved = savedControlRecords.get(requestControlId);
    if (!saved) continue;
    const sourceControlId = control.visibilityCondition
      ? (savedControlIds.get(control.visibilityCondition.variableId) ??
        Number(control.visibilityCondition.variableId))
      : null;
    const properties = parseObject(saved.extendedProperties);
    const extendedProperties = JSON.stringify({
      ...properties,
      optionFeatureConfigurations: undefined,
      visibilityCondition:
        sourceControlId && sourceControlId > 0
          ? {
              sourceControlId,
              operator: control.visibilityCondition?.operator ?? '=',
              value: control.visibilityCondition?.value ?? '',
            }
          : null,
    });
    if (extendedProperties !== saved.extendedProperties)
      await wfRequestControlApi.update({ ...saved, extendedProperties });
  }
  const processMappings = serverMappings.filter((mapping) =>
    retainedControlIds.has(mapping.requestControlId)
  );
  for (const control of requestControls) {
    const requestControlId = savedControlIds.get(control.id);
    if (!requestControlId) continue;
    const current = processMappings.find(
      (mapping) => mapping.requestControlId === requestControlId
    );
    const variableId = control.bindVariableId ? numericId(control.bindVariableId) : null;
    if (control.bindVariableId && !variableId)
      throw new Error(`Request control '${control.label}': save and select a workflow variable.`);
    if (!variableId) {
      if (current) await wfRequestMappingVariableApi.delete(current);
      continue;
    }
    if (current) {
      if (current.variableId !== variableId || !current.isActive)
        await wfRequestMappingVariableApi.update({ ...current, variableId, isActive: true });
    } else {
      await wfRequestMappingVariableApi.create({
        id: `new-${crypto.randomUUID()}`,
        recId: 0,
        requestControlId,
        variableId,
        sortOrder: control.sortOrder,
        isActive: true,
        rowVersion: null,
        recVersion: 1,
        dataAreaId: process.dataAreaId,
      });
    }
  }
  // Full saves only need persisted control IDs for transitions. The final reload
  // reconciles validation/option IDs after all dependent writes have completed.
  const controls = reload
    ? (await loadProcessBuilder(processId)).requestControls
    : requestControls.map((control) => ({
        ...control,
        id: String(savedControlIds.get(control.id)!),
      }));
  return {
    controls,
    controlIds: Object.fromEntries(
      [...savedControlIds].map(([localId, persistedId]) => [localId, String(persistedId)])
    ),
  };
}

export async function saveProcessTransitions(
  document: ProcessBuilderDocument
): Promise<ProcessBuilderDocument> {
  assertScalarTransitionContract(document);
  const processId = Number(document.id);
  if (!Number.isInteger(processId) || processId <= 0)
    throw new Error('Save the process before saving transitions.');
  const [process, serverTransitions, operators] = await Promise.all([
    wfProcessApi.getById(processId),
    wfTransitionApi.list(undefined, processId),
    wfOperatorApi.list(),
  ]);
  const processTransitions = serverTransitions.filter(
    (transition) => transition.processId === processId
  );
  validateRecordOwnership(document.transitions, processTransitions, 'Transitions');
  const retainedIds = new Set(
    document.transitions
      .map((transition) => numericId(transition.id))
      .filter((id): id is number => id != null)
  );
  const resolved = document.transitions.map((transition, index) => {
    const variableId = numericId(transition.variableId);
    const stepId = numericId(transition.targetStepId);
    if (!variableId) throw new Error(`Transition ${index + 1}: save and select a variable.`);
    if (!stepId) throw new Error(`Transition ${index + 1}: save and select a target step.`);
    if (!document.steps.some((step) => step.id === transition.targetStepId))
      throw new Error(
        `Transition ${index + 1}: target step is outside the current process document.`
      );
    const variable = document.variables.find((item) => item.id === transition.variableId);
    if (!variable) throw new Error(`Transition ${index + 1}: selected variable is unavailable.`);
    validateTransitionValue(transition, variable, index);
    if (
      !Number.isInteger(transition.sortOrder) ||
      transition.sortOrder < 0 ||
      transition.sortOrder > 255
    )
      throw new Error(`Transition ${index + 1}: sort order must be from 0 to 255.`);
    const operatorId = resolveOperatorId(
      transition.operator,
      operators,
      Number(transition.operatorId)
    );
    const triggerId = transition.triggerSource === 'none' ? null : numericId(transition.triggerId);
    if (transition.triggerSource !== 'none' && !triggerId)
      throw new Error(`Transition ${index + 1}: save and select its trigger.`);
    if (
      transition.triggerSource === 'requestControl' &&
      !document.requestControls.some((control) => control.id === transition.triggerId)
    )
      throw new Error(
        `Transition ${index + 1}: request control is outside the current process document.`
      );
    if (
      transition.triggerSource === 'activity' &&
      !document.steps.some((step) =>
        step.activities.some((activity) => activity.id === transition.triggerId)
      )
    )
      throw new Error(`Transition ${index + 1}: activity is outside the current process document.`);
    return { transition, variableId, stepId, operatorId, triggerId };
  });

  for (const transition of processTransitions) {
    if (!retainedIds.has(transition.recId)) await wfTransitionApi.delete(transition);
  }
  for (const item of resolved) {
    const id = numericId(item.transition.id);
    const current =
      id == null ? null : processTransitions.find((transition) => transition.recId === id);
    const record = {
      ...(current ?? {
        id: `new-${crypto.randomUUID()}`,
        recId: 0,
        rowVersion: null,
        recVersion: 1,
        dataAreaId: process.dataAreaId,
      }),
      processId,
      activityId: item.transition.triggerSource === 'activity' ? item.triggerId : null,
      requestControlId: item.transition.triggerSource === 'requestControl' ? item.triggerId : null,
      variableId: item.variableId,
      operatorId: item.operatorId,
      value: item.transition.value.trim(),
      stepId: item.stepId,
      sortOrder: item.transition.sortOrder,
      isActive: item.transition.active,
    };
    if (current) await wfTransitionApi.update(record);
    else await wfTransitionApi.create(record);
  }
  return loadProcessBuilder(processId);
}

function assertScalarTransitionContract(document: ProcessBuilderDocument): void {
  const grouped = document.transitions.find(
    (transition) => transition.additionalConditions?.length
  );
  if (grouped)
    throw new Error(
      `Transition '${grouped.name || grouped.id}': AND/OR rule groups are draft only. The server cannot save compound conditions yet.`
    );
}
