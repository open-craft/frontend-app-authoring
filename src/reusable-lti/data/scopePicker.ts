import { getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import { MalformedResponseError } from './api';
import { CourseRunScopeOption, PickerOrdering } from './types';

export interface PickerCoursesQuery {
  courseKey?: string;
  org?: string;
  search?: string;
  status?: 'active' | 'archived';
  ordering?: PickerOrdering;
  page?: number;
  pageSize?: number;
}

export interface PickerCoursesPage {
  orgs: string[];
  courses: CourseRunScopeOption[];
  count: number;
  numPages: number;
}

export const getPickerCoursesUrl = () => `${getConfig().STUDIO_BASE_URL}/api/contentstore/v4/home/courses/`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && Boolean(value.trim());

const isNullableIsoDate = (value: unknown): value is string | null =>
  value === null || (typeof value === 'string' && !Number.isNaN(Date.parse(value)));

const parseCourseRun = (value: unknown): CourseRunScopeOption => {
  if (
    !isRecord(value)
    || !isNonEmptyString(value.course_key)
    || !isNonEmptyString(value.org)
    || !isNonEmptyString(value.number)
    || !isNonEmptyString(value.run)
    || typeof value.display_name !== 'string'
    || typeof value.is_active !== 'boolean'
    || !isNullableIsoDate(value.created)
  ) {
    throw new MalformedResponseError('Unexpected Studio course result');
  }
  const displayName = value.display_name.trim();
  const label = displayName && displayName !== value.course_key
    ? displayName
    : `${value.number} · ${value.run}`;
  return {
    value: value.course_key,
    label,
    org: value.org,
    course: value.number,
    run: value.run,
    displayName: label,
    isActive: value.is_active,
    created: value.created,
  };
};

export function pickerCoursesParameters(query: PickerCoursesQuery = {}) {
  return {
    picker: true,
    ...(query.courseKey ? { course_key: query.courseKey } : {}),
    ...(query.org ? { org: query.org } : {}),
    ...(query.search ? { search: query.search } : {}),
    ...(query.status === 'active'
      ? { active_only: true }
      : query.status === 'archived'
      ? { archived_only: true }
      : {}),
    ...(query.ordering ? { ordering: query.ordering } : {}),
    page: query.page ?? 1,
    ...(query.pageSize ? { page_size: query.pageSize } : {}),
  };
}

export async function getPickerCourses(query: PickerCoursesQuery = {}): Promise<PickerCoursesPage> {
  const { data } = await getAuthenticatedHttpClient().get(getPickerCoursesUrl(), {
    params: pickerCoursesParameters(query),
  });
  if (!isRecord(data) || typeof data.count !== 'number' || typeof data.num_pages !== 'number') {
    throw new MalformedResponseError('Unexpected Studio course picker response');
  }
  const { results } = data;
  if (
    !isRecord(results)
    || !Array.isArray(results.courses)
    || !Array.isArray(results.visible_orgs)
    || !results.visible_orgs.every(isNonEmptyString)
  ) {
    throw new MalformedResponseError('Unexpected Studio course picker response');
  }
  return {
    orgs: results.visible_orgs as string[],
    courses: results.courses.map(parseCourseRun),
    count: data.count,
    numPages: data.num_pages,
  };
}
