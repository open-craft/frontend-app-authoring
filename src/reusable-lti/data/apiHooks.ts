import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { isConfirmedStudioSessionError, isStudioUnauthorizedError } from '@src/generic/studio-login-redirect';
import {
  catalogParameters,
  createReusableConfiguration,
  getReusableConfigurations,
  updateReusableConfiguration,
} from './api';
import { getPickerCourses, pickerCoursesParameters, PickerCoursesQuery } from './scopePicker';
import { CatalogFailure, CatalogQuery, UpdateConfigurationInput } from './types';

export const reusableLtiQueryKeys = {
  all: ['reusableLti'] as const,
  lists: () => [...reusableLtiQueryKeys.all, 'list'] as const,
  list: (query: CatalogQuery = {}) => [...reusableLtiQueryKeys.lists(), catalogParameters(query)] as const,
  pickerCourses: (query: PickerCoursesQuery = {}) =>
    [...reusableLtiQueryKeys.all, 'pickerCourses', pickerCoursesParameters(query)] as const,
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
      return { state: (query.page ?? 1) > 1 ? 'invalidPage' : 'unsupported' };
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
