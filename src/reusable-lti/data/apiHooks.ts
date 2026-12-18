import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import type { CourseListParams } from '@src/generic/course-list';
import { isConfirmedStudioSessionError, isStudioUnauthorizedError } from '@src/generic/studio-login-redirect';
import {
  catalogParameters,
  createReusableConfiguration,
  getReusableConfigurations,
  updateReusableConfiguration,
} from './api';
import { getPickerCourses, pickerCoursesParameters, PickerCoursesQuery } from './scopePicker';
import { CatalogFailure, CatalogQuery, PickerOrdering, UpdateConfigurationInput } from './types';

export const reusableLtiQueryKeys = {
  all: ['reusableLti'] as const,
  lists: () => [...reusableLtiQueryKeys.all, 'list'] as const,
  list: (query: CatalogQuery = {}) => [...reusableLtiQueryKeys.lists(), catalogParameters(query)] as const,
  pickerCourses: (query: PickerCoursesQuery = {}) =>
    [...reusableLtiQueryKeys.all, 'pickerCourses', pickerCoursesParameters(query)] as const,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isDrfDetailError = (error: unknown): boolean => {
  if (!isAxiosError(error)) {
    return false;
  }
  const data: unknown = error.response?.data;
  return isRecord(data) && typeof data.detail === 'string';
};

export function catalogFailure(error: unknown, query: CatalogQuery = {}): CatalogFailure {
  if (isConfirmedStudioSessionError(error)) {
    return { state: 'unavailable' };
  }
  if (isStudioUnauthorizedError(error) || (isAxiosError(error) && error.response?.status === 403)) {
    return { state: 'unauthorized' };
  }
  if (isAxiosError(error)) {
    if (error.response?.status === 404) {
      if ((query.page ?? 1) > 1 && isDrfDetailError(error)) {
        return { state: 'invalidPage' };
      }
      return { state: 'unsupported' };
    }
  }
  return { state: 'unavailable' };
}

export const reusableCatalogOptions = (query: CatalogQuery = {}) =>
  queryOptions({
    queryKey: reusableLtiQueryKeys.list(query),
    queryFn: () => getReusableConfigurations(query),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: false,
  });

export const useReusableCatalog = (query: CatalogQuery = {}, enabled = true) =>
  useQuery({
    ...reusableCatalogOptions(query),
    enabled,
  });

export const usePickerCourses = (
  query: PickerCoursesQuery = {},
  options?: {
    enabled?: boolean;
    keepPreviousData?: boolean;
  },
) =>
  useQuery({
    queryKey: reusableLtiQueryKeys.pickerCourses(query),
    queryFn: () => getPickerCourses(query),
    enabled: options?.enabled ?? true,
    placeholderData: options?.keepPreviousData ? keepPreviousData : undefined,
    staleTime: 5 * 60_000,
    retry: false,
  });

export const usePickerCourseList = (params: CourseListParams) =>
  usePickerCourses(
    {
      search: params.search || undefined,
      status: params.activeOnly ? 'active' : params.archivedOnly ? 'archived' : undefined,
      ordering: params.order as PickerOrdering,
      page: params.currentPage,
    },
    { keepPreviousData: true },
  );

/** Returns detail with its one-time credentials; invalidates lists instead of inserting detail into them. */
export const useCreateReusableConfiguration = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: createReusableConfiguration,
    onSuccess: () => client.invalidateQueries({ queryKey: reusableLtiQueryKeys.lists() }),
  });
};

export const useUpdateReusableConfiguration = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ configId, input }: { configId: string; input: UpdateConfigurationInput; }) =>
      updateReusableConfiguration(configId, input),
    onSuccess: () => client.invalidateQueries({ queryKey: reusableLtiQueryKeys.lists() }),
  });
};
