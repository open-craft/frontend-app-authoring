import { camelCaseObject, getConfig, snakeCaseObject } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import { isAxiosError } from 'axios';
import { isStudioSessionError, isStudioUnauthorizedError } from '@src/generic/studio-login-redirect';
import {
  CatalogPage,
  CatalogQuery,
  CatalogResult,
  ConfigurationDetail,
  CreateConfigurationInput,
  CreateConfigurationResponse,
  UpdateConfigurationInput,
} from './types';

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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isNullableString = (value: unknown) => value === null || typeof value === 'string';

function isCatalogPage(value: unknown): boolean {
  if (
    !isRecord(value) || !Number.isInteger(value.count) || (value.count as number) < 0
    || !isNullableString(value.next) || !isNullableString(value.previous) || !Array.isArray(value.results)
  ) {
    return false;
  }
  return value.results.every(row =>
    isRecord(row)
    && ['config_id', 'name', 'created_at', 'updated_at'].every(key => typeof row[key] === 'string')
    && (row.version === null || row.version === 'lti_1p1' || row.version === 'lti_1p3')
    && typeof row.ags_mode === 'string' && ['disabled', 'declarative', 'programmatic'].includes(row.ags_mode)
    && ['can_manage', 'deep_linking_enabled', 'nrps_enabled'].every(key => typeof row[key] === 'boolean')
    && (row.context === null || (isRecord(row.context)
      && typeof row.context.type === 'string' && ['course', 'organization', 'site'].includes(row.context.type)
      && (row.context.key === undefined || typeof row.context.key === 'string')))
  );
}

/** Collection-only classification: detail errors must never change site availability. */
export async function getReusableConfigurations(query: CatalogQuery = {}): Promise<CatalogResult> {
  try {
    const { data } = await getAuthenticatedHttpClient().get(getReusableConfigurationsUrl(), {
      params: catalogParameters(query),
    });
    if (!isCatalogPage(data)) {
      return { state: 'unavailable', retryable: true, reason: 'shape' };
    }
    return { state: 'available', page: camelCaseObject(data) as CatalogPage };
  } catch (error) {
    if (
      isStudioUnauthorizedError(error)
      || (isAxiosError(error) && error.response?.status === 403)
    ) {
      return { state: 'unauthorized' };
    }
    if (isStudioSessionError(error)) {
      return { state: 'unavailable', retryable: true, reason: 'server' };
    }
    if (isAxiosError(error) && error.response?.status === 404) {
      return { state: 'unsupported' };
    }
    const timeout = isAxiosError(error) && ['ECONNABORTED', 'ETIMEDOUT'].includes(error.code ?? '');
    return { state: 'unavailable', retryable: true, reason: timeout ? 'timeout' : 'server' };
  }
}

export async function getReusableConfiguration(configId: string): Promise<ConfigurationDetail> {
  const { data } = await getAuthenticatedHttpClient().get(getReusableConfigurationUrl(configId));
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
