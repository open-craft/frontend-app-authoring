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

const NON_DEFAULT_ORDERING: Partial<Record<NonNullable<CatalogQuery['ordering']>, string>> = {
  recent: '-created_at',
  updated: '-updated_at',
};

export const getReusableConfigurationsUrl = () => `${getConfig().STUDIO_BASE_URL}/api/lti_consumer/v1/configurations/`;
export const getReusableConfigurationUrl = (configId: string) =>
  `${getReusableConfigurationsUrl()}${encodeURIComponent(configId)}/`;

export function catalogParameters(query: CatalogQuery = {}) {
  const ordering = query.ordering ? NON_DEFAULT_ORDERING[query.ordering] : undefined;
  return {
    search: query.search || undefined,
    context_type: query.contextType,
    version: query.version,
    course_key: query.courseKey,
    ...(ordering ? { ordering } : {}),
    page: query.page ?? 1,
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const CONTEXT_KINDS = new Set<unknown>(['course', 'organization', 'site']);

/**
 * Only checks the few raw fields the catalog and drawer cannot degrade: the id addresses the
 * detail request, a present name is trimmed, and the context kind selects its label and icon.
 */
const hasRenderableCatalogFields = (value: unknown) =>
  isRecord(value)
  && typeof value.config_id === 'string'
  && (value.name == null || typeof value.name === 'string')
  && (value.context == null || (isRecord(value.context) && CONTEXT_KINDS.has(value.context.type)));

export class MalformedResponseError extends Error {}

export async function getReusableConfigurations(query: CatalogQuery = {}): Promise<CatalogPage> {
  const { data } = await getAuthenticatedHttpClient().get(getReusableConfigurationsUrl(), {
    params: catalogParameters(query),
  });
  // A CMS 200 can still be HTML (e.g. a sign-in page), lack the results the page needs, or
  // carry a row the table cannot render.
  if (
    !isRecord(data)
    || typeof data.count !== 'number'
    || !Array.isArray(data.results)
    || !data.results.every(hasRenderableCatalogFields)
  ) {
    throw new MalformedResponseError('Unexpected reusable configuration catalog response');
  }
  return camelCaseObject(data) as CatalogPage;
}

export async function getReusableConfiguration(configId: string): Promise<ConfigurationDetail> {
  const { data } = await getAuthenticatedHttpClient().get(getReusableConfigurationUrl(configId));
  // The drawer reads `privacy` directly and shares the catalog fields, so a payload missing
  // either cannot be rendered.
  if (!isRecord(data) || !isRecord(data.privacy) || !hasRenderableCatalogFields(data)) {
    throw new MalformedResponseError('Unexpected reusable configuration detail response');
  }
  return camelCaseObject(data);
}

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
