import { getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import { MalformedResponseError } from './api';
import { CourseRunScopeOption } from './types';

export interface ReusableLtiScopes {
  orgs: string[];
  runs: CourseRunScopeOption[];
}

export const getReusableLtiScopesUrl = () =>
  `${getConfig().STUDIO_BASE_URL}/api/lti_consumer/v1/configurations/scopes/`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && Boolean(value.trim());

const parseOrganizations = (value: unknown): string[] => {
  if (!Array.isArray(value) || !value.every(isNonEmptyString)) {
    throw new MalformedResponseError('Unexpected reusable LTI scope organization');
  }
  return value;
};

const isNullableIsoDate = (value: unknown): value is string | null =>
  value === null || (typeof value === 'string' && !Number.isNaN(Date.parse(value)));

const parseCourseRun = (value: unknown): CourseRunScopeOption => {
  if (
    !isRecord(value)
    || !isNonEmptyString(value.course_key)
    || !isNonEmptyString(value.org)
    || !isNonEmptyString(value.course)
    || !isNonEmptyString(value.run)
    || typeof value.display_name !== 'string'
    || typeof value.is_active !== 'boolean'
    || !isNullableIsoDate(value.created)
  ) {
    throw new MalformedResponseError('Unexpected reusable LTI scope course run');
  }
  const displayName = value.display_name.trim();
  // Backend falls back to the raw key when platform metadata is unavailable; show a readable fallback instead.
  const label = displayName && displayName !== value.course_key
    ? displayName
    : `${value.course} · ${value.run}`;
  return {
    value: value.course_key,
    label,
    org: value.org,
    course: value.course,
    run: value.run,
    displayName: label,
    isActive: value.is_active,
    created: value.created,
  };
};

/**
 * Poll the exact backend scopes contract; org narrows only the course runs.
 * The future human run metadata and active/archived fields belong here when delivered.
 */
export async function getReusableLtiScopes(org?: string): Promise<ReusableLtiScopes> {
  const { data } = await getAuthenticatedHttpClient().get(
    getReusableLtiScopesUrl(),
    org ? { params: { org } } : undefined,
  );
  if (!isRecord(data) || !Array.isArray(data.runs)) {
    throw new MalformedResponseError('Unexpected reusable LTI scopes response');
  }
  return {
    orgs: parseOrganizations(data.orgs),
    runs: data.runs.map(parseCourseRun),
  };
}
