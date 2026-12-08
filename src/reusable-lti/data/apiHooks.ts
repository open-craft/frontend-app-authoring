import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { isConfirmedStudioSessionError, isStudioUnauthorizedError } from '@src/generic/studio-login-redirect';
import {
  catalogParameters,
  createReusableConfiguration,
  getReusableConfigurations,
  getReusableConfiguration,
  updateReusableConfiguration,
} from './api';
import { CatalogFailure, CatalogQuery, UpdateConfigurationInput } from './types';

export const reusableLtiQueryKeys = {
  all: ['reusableLti'] as const,
  lists: () => [...reusableLtiQueryKeys.all, 'list'] as const,
  list: (query: CatalogQuery = {}) => [...reusableLtiQueryKeys.lists(), catalogParameters(query)] as const,
  detail: (configId: string) => [...reusableLtiQueryKeys.all, 'detail', configId] as const,
};

/** Small domain mapping from a failed query to the catalog states the UI renders. */
export function catalogFailure(error: unknown, query: CatalogQuery = {}): CatalogFailure {
  // The interceptor only marks an error once it has confirmed the missing Studio session, so that a
  // cancelled sign-in stays retryable. A bare Studio 401 is the permission answer, not a lost session.
  if (isConfirmedStudioSessionError(error)) {
    return { state: 'unavailable' };
  }
  if (isStudioUnauthorizedError(error) || (isAxiosError(error) && error.response?.status === 403)) {
    return { state: 'unauthorized' };
  }
  if (isAxiosError(error)) {
    if (error.response?.status === 404) {
      // DRF answers a page past the last result with 404 and a translated `Invalid page.` detail, which
      // cannot be matched safely. Page one keeps the site-availability meaning; a later page offers its
      // own way back, and the first page then answers for the collection.
      return { state: (query.page ?? 1) > 1 ? 'invalidPage' : 'unsupported' };
    }
    if (error.response?.status === 400) {
      const fieldError = error.response.data?.course_key;
      const text = Array.isArray(fieldError)
        ? fieldError.filter((item): item is string => typeof item === 'string').join(' ')
        : fieldError;
      if (typeof text === 'string') {
        return { state: 'validation', courseKeyError: text };
      }
    }
  }
  return { state: 'unavailable' };
}

export const reusableCatalogOptions = (query: CatalogQuery = {}) =>
  queryOptions({
    queryKey: reusableLtiQueryKeys.list(query),
    queryFn: () => getReusableConfigurations(query),
    // Successful pages are shared across mounts; failed requests are retried on remount, never cached as results.
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: false,
  });

export const useReusableCatalog = (query: CatalogQuery = {}) => useQuery(reusableCatalogOptions(query));
export const useReusableCatalogAvailability = useReusableCatalog;

export const useReusableConfiguration = (configId: string) =>
  useQuery({
    queryKey: reusableLtiQueryKeys.detail(configId),
    queryFn: () => getReusableConfiguration(configId),
    staleTime: 0,
    retry: false,
  });

/** Return detail (including one-time credentials) to the caller; invalidate, never insert it into list caches. */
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
