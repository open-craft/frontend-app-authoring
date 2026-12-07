import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  catalogParameters,
  createReusableConfiguration,
  getReusableConfigurations,
  getReusableConfiguration,
  updateReusableConfiguration,
} from './api';
import { CatalogQuery, UpdateConfigurationInput } from './types';

export const reusableLtiQueryKeys = {
  all: ['reusableLti'] as const,
  lists: () => [...reusableLtiQueryKeys.all, 'list'] as const,
  list: (query: CatalogQuery = {}) => [...reusableLtiQueryKeys.lists(), catalogParameters(query)] as const,
  detail: (configId: string) => [...reusableLtiQueryKeys.all, 'detail', configId] as const,
};

export const reusableCatalogOptions = (query: CatalogQuery = {}) =>
  queryOptions({
    queryKey: reusableLtiQueryKeys.list(query),
    queryFn: () => getReusableConfigurations(query),
    // Share successful/unsupported responses across mounts, but retry transient/auth states on focus or remount.
    staleTime: cached => ['available', 'unsupported'].includes(cached.state.data?.state ?? '') ? 60_000 : 0,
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
