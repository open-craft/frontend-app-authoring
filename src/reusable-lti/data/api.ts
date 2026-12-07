import { camelCaseObject, getConfig, snakeCaseObject } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import {
  CatalogPage,
  CatalogQuery,
  ConfigurationDetail,
  CreateConfigurationInput,
  CreateConfigurationResponse,
  UpdateConfigurationInput,
} from './types';

export const CATALOG_PAGE_SIZE = 20;

export const getReusableConfigurationsUrl = () => `${getConfig().STUDIO_BASE_URL}/api/lti_consumer/v1/configurations/`;
export const getReusableConfigurationUrl = (configId: string) =>
  `${getReusableConfigurationsUrl()}${encodeURIComponent(configId)}/`;

export function catalogParameters(query: CatalogQuery = {}) {
  return {
    search: query.search || undefined,
    context_type: query.contextType,
    version: query.version,
    course_key: query.courseKey,
    ordering: { recent: '-created_at', name: 'name', updated: '-updated_at' }[query.ordering ?? 'name'],
    page: query.page ?? 1,
  };
}

const VERSIONS = ['lti_1p1', 'lti_1p3'];
const AGS_MODES = ['disabled', 'declarative', 'programmatic'];
const CONTEXT_TYPES = ['course', 'organization', 'site'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isNullableString = (value: unknown) => value === null || typeof value === 'string';

function isConfigurationContext(value: unknown): boolean {
  return isRecord(value)
    && typeof value.type === 'string' && CONTEXT_TYPES.includes(value.type)
    && (value.key === undefined || typeof value.key === 'string');
}

/** HTTP payloads are untyped, so one shared guard keeps malformed rows out of both list and detail. */
function isCatalogRow(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }
  return ['config_id', 'name', 'created_at', 'updated_at'].every(key => typeof value[key] === 'string')
    && (value.version === null || (typeof value.version === 'string' && VERSIONS.includes(value.version)))
    && typeof value.ags_mode === 'string' && AGS_MODES.includes(value.ags_mode)
    && ['can_manage', 'deep_linking_enabled', 'nrps_enabled'].every(key => typeof value[key] === 'boolean')
    && (value.context === null || isConfigurationContext(value.context));
}

function isCatalogPage(value: unknown): boolean {
  return isRecord(value)
    && Number.isInteger(value.count) && (value.count as number) >= 0
    && isNullableString(value.next)
    && isNullableString(value.previous)
    && Array.isArray(value.results)
    && value.results.every(isCatalogRow);
}

function isConfigurationDetail(value: unknown): boolean {
  if (!isRecord(value) || !isCatalogRow(value) || !isRecord(value.privacy)) {
    return false;
  }
  const privacy = value.privacy;
  return ['description', 'deep_linking_launch_url', 'display_name', 'open_tool_in', 'launch_button_text']
    .every(key => typeof value[key] === 'string')
    && ['launch_url', 'oidc_url', 'tool_key_mode', 'client_id', 'deployment_id']
      .every(key => isNullableString(value[key]))
    && ['redirect_uris', 'custom_parameters'].every(key => {
      const items = value[key];
      return Array.isArray(items) && items.every(item => typeof item === 'string');
    })
    && [
      'tool_key_configured',
      'enable_grading',
      'accept_grades_after_due_date',
      'send_extra_parameters',
      'hide_external_tool',
    ]
      .every(key => typeof value[key] === 'boolean')
    && ['grade_weight', 'inline_height', 'modal_height', 'modal_width'].every(key => typeof value[key] === 'number')
    && ['share_username', 'share_full_name', 'share_email', 'require_user_confirmation']
      .every(key => typeof privacy[key] === 'boolean')
    && typeof privacy.data_sharing_notice === 'string';
}

/** A malformed success response is a retryable failure, never a catalog state or row. */
export class MalformedResponseError extends Error {}

export async function getReusableConfigurations(query: CatalogQuery = {}): Promise<CatalogPage> {
  const { data } = await getAuthenticatedHttpClient().get(getReusableConfigurationsUrl(), {
    params: catalogParameters(query),
  });
  if (!isCatalogPage(data)) {
    throw new MalformedResponseError('Unexpected reusable configuration catalog response');
  }
  return camelCaseObject(data) as CatalogPage;
}

export async function getReusableConfiguration(configId: string): Promise<ConfigurationDetail> {
  const { data } = await getAuthenticatedHttpClient().get(getReusableConfigurationUrl(configId));
  if (!isConfigurationDetail(data)) {
    throw new MalformedResponseError('Unexpected reusable configuration detail response');
  }
  return camelCaseObject(data);
}

// Keep the protocol's numeric version members intact across the camelCase boundary.
function configurationBody(input: CreateConfigurationInput | UpdateConfigurationInput) {
  const { lti1p1, lti1p3, ...settings } = input;
  return {
    ...snakeCaseObject(settings),
    ...(lti1p1 ? { lti_1p1: snakeCaseObject(lti1p1) } : {}),
    ...(lti1p3 ? { lti_1p3: snakeCaseObject(lti1p3) } : {}),
  };
}

export async function createReusableConfiguration(
  input: CreateConfigurationInput,
): Promise<CreateConfigurationResponse> {
  const { data } = await getAuthenticatedHttpClient().post(getReusableConfigurationsUrl(), configurationBody(input));
  return camelCaseObject(data);
}

export async function updateReusableConfiguration(
  configId: string,
  input: UpdateConfigurationInput,
): Promise<ConfigurationDetail> {
  const { data } = await getAuthenticatedHttpClient().patch(
    getReusableConfigurationUrl(configId),
    configurationBody(input),
  );
  return camelCaseObject(data);
}
