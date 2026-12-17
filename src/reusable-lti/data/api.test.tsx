import { camelCaseObject } from '@edx/frontend-platform';
import {
  act,
  initializeMocks,
  makeQueryClientWrapper,
  renderHook,
  waitFor,
} from '@src/testUtils';
import {
  addStudioLoginRedirectInterceptor,
  cancelSignIn,
  resetStudioLoginRedirect,
  startSignIn,
} from '@src/generic/studio-login-redirect';
import {
  createReusableConfiguration,
  getReusableConfigurationUrl,
  getReusableConfigurations,
  getReusableConfigurationsUrl,
  MalformedResponseError,
  updateReusableConfiguration,
} from './api';
import {
  catalogFailure,
  reusableCatalogOptions,
  reusableLtiQueryKeys,
  useCreateReusableConfiguration,
  useReusableCatalog,
  useUpdateReusableConfiguration,
} from './apiHooks';
import { CatalogQuery, CreateConfigurationInput } from './types';

import { row, page, empty, detail } from './api.mocks';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
let queryClient: ReturnType<typeof initializeMocks>['queryClient'];
const url = () => getReusableConfigurationsUrl();

beforeEach(() => {
  ({ axiosMock, queryClient } = initializeMocks());
  queryClient.setDefaultOptions({ queries: { staleTime: 60 * 60_000, retry: false } });
});
afterEach(() => {
  queryClient.clear();
  axiosMock.restore();
});

it('maps filters, pagination and ordering; preserves each row’s authority and unassigned rows', async () => {
  axiosMock.onGet(url()).reply(200, {
    ...page,
    count: 6,
    next: 'next-page',
    results: [
      { ...row, description: 'Described tool' },
      { ...row, config_id: 'other', can_manage: true },
      { ...row, config_id: 'unassigned', version: null, context: null },
      { ...row, config_id: 'unnamed', name: null },
      { ...row, config_id: 'duplicate', name_duplicate: true },
      { ...row, config_id: 'inactive', is_active: false },
    ],
  });
  const query: CatalogQuery = {
    search: 'tool',
    contextType: 'course',
    status: 'active',
    version: 'lti_1p3',
    courseKey: 'course-v1:org+course+run',
    ordering: 'recent',
    page: 2,
  };
  const result = await getReusableConfigurations(query);
  expect(axiosMock.history.get[0]).toMatchObject({
    url: url(),
    params: {
      search: 'tool',
      context_type: 'course',
      status: 'active',
      version: 'lti_1p3',
      course_key: query.courseKey,
      ordering: '-created_at',
      page: 2,
    },
  });
  expect(result).toMatchObject({
    count: 6,
    next: 'next-page',
    previous: null,
    results: [
      { canManage: false, description: 'Described tool', isActive: true, nameDuplicate: false },
      { canManage: true },
      { version: null, context: null, canManage: false },
      { name: null },
      { nameDuplicate: true },
      { isActive: false },
    ],
  });
  expect(result.results[1]).not.toHaveProperty('description');
  expect(result.results[3].name).toBeNull();
  expect(result.results[4].nameDuplicate).toBe(true);
  expect(result.results[5].isActive).toBe(false);

  // An empty but valid page stays available, and an unknown version filter is forwarded verbatim.
  axiosMock.resetHandlers();
  axiosMock.onGet(url()).replyOnce(200, empty);
  expect(await getReusableConfigurations({ version: 'unknown' })).toEqual(empty);
  expect(axiosMock.history.get[1].params).toMatchObject({ version: 'unknown', page: 1 });
  expect(axiosMock.history.get[1].params).not.toHaveProperty('status');
});

it('rejects a catalog row missing name_duplicate or is_active', async () => {
  const missingNameDuplicate = { ...row } as Partial<typeof row>;
  delete missingNameDuplicate.name_duplicate;
  const missingIsActive = { ...row } as Partial<typeof row>;
  delete missingIsActive.is_active;
  for (const incompleteRow of [missingNameDuplicate, missingIsActive]) {
    axiosMock.onGet(url()).replyOnce(200, { ...page, results: [incompleteRow] });
    await expect(getReusableConfigurations()).rejects.toBeInstanceOf(MalformedResponseError);
  }
});

it.each([
  ['a bare object row', [{}]],
  ['a non-object row', ['not a row']],
  ['a non-string id', [{ ...row, config_id: 42 }]],
  ['a non-string name', [{ ...row, name: 42 }]],
  ['a non-boolean name_duplicate', [{ ...row, name_duplicate: 'yes' }]],
  ['a non-boolean is_active', [{ ...row, is_active: 'yes' }]],
  ['a non-string description', [{ ...row, description: 42 }]],
  ['an unknown context kind', [{ ...row, context: { type: 'school' } }]],
])('rejects catalog rows that cannot be rendered: %s', async (_label, results) => {
  axiosMock.onGet(url()).replyOnce(200, { ...page, results });
  await expect(getReusableConfigurations()).rejects.toBeInstanceOf(MalformedResponseError);
});

it('classifies a collection 404 as unsupported without refetching', async () => {
  axiosMock.onGet(url()).reply(404);
  const wrapper = makeQueryClientWrapper(queryClient);
  const catalog = renderHook(() => useReusableCatalog(), { wrapper });
  await waitFor(() => expect(catalog.result.current.isError).toBe(true));
  expect(catalogFailure(catalog.result.current.error)).toEqual({ state: 'unsupported' });
  catalog.rerender();
  expect(axiosMock.history.get).toHaveLength(1);
  catalog.unmount();

  // The raw boundary still rejects, and a later success fills the cached collection.
  queryClient.removeQueries({ queryKey: reusableLtiQueryKeys.lists() });
  axiosMock.resetHandlers();
  axiosMock.onGet(url()).replyOnce(404).onGet(url()).reply(200, empty);
  await expect(getReusableConfigurations()).rejects.toMatchObject({ response: { status: 404 } });
  await queryClient.fetchQuery(reusableCatalogOptions());
  expect(queryClient.getQueryData(reusableLtiQueryKeys.list())).toEqual(empty);
});

it.each([401, 403])('maps real HTTP %s to unauthorized without a sticky negative result', async status => {
  axiosMock.onGet(url()).replyOnce(status).onGet(url()).reply(200, empty);
  const wrapper = makeQueryClientWrapper(queryClient);
  const first = renderHook(() => useReusableCatalog(), { wrapper });
  await waitFor(() => expect(first.result.current.isError).toBe(true));
  expect(catalogFailure(first.result.current.error)).toEqual({ state: 'unauthorized' });
  first.rerender();
  expect(axiosMock.history.get).toHaveLength(1);
  first.unmount();
  const second = renderHook(() => useReusableCatalog(), { wrapper });
  await waitFor(() => expect(second.result.current.data).toEqual(empty));
  expect(axiosMock.history.get).toHaveLength(2);
});

it.each(
  [
    ['network', false],
    ['timeout', false],
    ['HTML', true],
    ['missing results', true],
    ['wrong results', true],
  ] as const,
)('classifies %s as retryable and recovers on refetch', async (failure, malformed) => {
  const handler = axiosMock.onGet(url());
  if (failure === 'network') {
    handler.networkErrorOnce();
  } else if (failure === 'timeout') {
    handler.timeoutOnce();
  } else {
    const bodies = {
      HTML: '<html>Sign in</html>',
      'missing results': {},
      'wrong results': { ...empty, results: {} },
    };
    handler.replyOnce(200, bodies[failure]);
  }
  axiosMock.onGet(url()).reply(200, empty);
  const { result } = renderHook(() => useReusableCatalog(), {
    wrapper: makeQueryClientWrapper(queryClient),
  });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(catalogFailure(result.current.error)).toEqual({ state: 'unavailable' });
  if (malformed) {
    expect(result.current.error).toBeInstanceOf(MalformedResponseError);
  }
  await act(async () => {
    await result.current.refetch();
  });
  await waitFor(() => expect(result.current.data).toEqual(empty));
  expect(axiosMock.history.get).toHaveLength(2);
});

it.each(['retry', 'remount'])(
  'treats interceptor-only session failure as retryable unavailable and recovers on %s',
  async recovery => {
    const removeInterceptor = addStudioLoginRedirectInterceptor();
    try {
      startSignIn();
      axiosMock.onGet(url()).reply(200, empty);
      const wrapper = makeQueryClientWrapper(queryClient);
      const first = renderHook(() => useReusableCatalog(), { wrapper });
      await act(async () => {
        await Promise.resolve();
      });
      act(() => cancelSignIn());
      await waitFor(() => expect(first.result.current.isError).toBe(true));
      expect(catalogFailure(first.result.current.error)).toEqual({ state: 'unavailable' });
      expect(axiosMock.history.get).toHaveLength(0);
      if (recovery === 'retry') {
        await act(async () => {
          await first.result.current.refetch();
        });
        await waitFor(() => expect(first.result.current.data).toEqual(empty));
      } else {
        first.unmount();
        const second = renderHook(() => useReusableCatalog(), { wrapper });
        await waitFor(() => expect(second.result.current.data).toEqual(empty));
      }
      expect(axiosMock.history.get).toHaveLength(1);
    } finally {
      removeInterceptor();
      resetStudioLoginRedirect();
    }
  },
);

it('shares the default list request, reuses the remounted cache, and keys filter changes', async () => {
  axiosMock.onGet(url()).reply(200, page);
  const expected = camelCaseObject(page);
  const wrapper = makeQueryClientWrapper(queryClient);
  const shared = renderHook(() => useReusableCatalog(), { wrapper });
  const list = renderHook(() => useReusableCatalog({ page: 1, ordering: 'name' }), { wrapper });
  await waitFor(() => expect(list.result.current.data).toEqual(expected));
  expect(shared.result.current.data).toEqual(list.result.current.data);
  expect(axiosMock.history.get[0].params).not.toHaveProperty('ordering');
  list.rerender();
  list.unmount();
  const remount = renderHook(() => useReusableCatalog(), { wrapper });
  await waitFor(() => expect(remount.result.current.data).toEqual(expected));
  expect(axiosMock.history.get).toHaveLength(1);
  const filtered = renderHook(() => useReusableCatalog({ ordering: 'updated', search: 'other' }), { wrapper });
  await waitFor(() => expect(filtered.result.current.data).toEqual(expected));
  expect(axiosMock.history.get).toHaveLength(2);
  expect(axiosMock.history.get[1].params).toMatchObject({ ordering: '-updated_at', search: 'other' });
});

it('writes snake-case protocol members without changing values', async () => {
  const detailUrl = getReusableConfigurationUrl(row.config_id);
  const input: CreateConfigurationInput = {
    name: 'Tool',
    context: { type: 'site' },
    version: 'lti_1p3',
    lti1p3: { launchUrl: detail.launch_url, oidcUrl: detail.oidc_url, toolKeyMode: 'public_key', toolPublicKey: 'key' },
    defaults: { customParameters: ['case_sensitive=Keep_This'] },
  };
  axiosMock.onPost(url()).reply(201, detail);
  await createReusableConfiguration(input);
  expect(JSON.parse(axiosMock.history.post[0].data)).toEqual({
    name: 'Tool',
    context: { type: 'site' },
    version: 'lti_1p3',
    lti_1p3: {
      launch_url: detail.launch_url,
      oidc_url: detail.oidc_url,
      tool_key_mode: 'public_key',
      tool_public_key: 'key',
    },
    defaults: { custom_parameters: ['case_sensitive=Keep_This'] },
  });
  axiosMock.onPatch(detailUrl).reply(200, detail);
  await updateReusableConfiguration(row.config_id, { lti1p1: { launchUrl: detail.launch_url } });
  expect(JSON.parse(axiosMock.history.patch[0].data)).toEqual({ lti_1p1: { launch_url: detail.launch_url } });
});

it('returns one-time credentials only from create, refreshes a mounted list on mutations, and preserves field errors', async () => {
  const credentials = { client_key: 'once', client_secret: 'secret' };
  axiosMock.onGet(url()).replyOnce(200, page).onGet(url()).reply(200, empty);
  const wrapper = makeQueryClientWrapper(queryClient);
  const list = renderHook(() => useReusableCatalog(), { wrapper });
  await waitFor(() => expect(list.result.current.data).toEqual(camelCaseObject(page)));

  axiosMock.onPost(url()).replyOnce(201, { ...detail, one_time_credentials: credentials });
  const create = renderHook(() => useCreateReusableConfiguration(), { wrapper });
  await act(async () => {
    const response = await create.result.current.mutateAsync({
      name: 'Tool',
      version: 'lti_1p1',
      context: { type: 'site' },
      lti1p1: { launchUrl: detail.launch_url },
    });
    expect(response.oneTimeCredentials).toEqual({ clientKey: 'once', clientSecret: 'secret' });
  });
  // The mounted list refetches and shows the fresh server page; no credentials leak into it.
  await waitFor(() => expect(list.result.current.data).toEqual(empty));
  expect(axiosMock.history.get).toHaveLength(2);

  const update = renderHook(() => useUpdateReusableConfiguration(), { wrapper });
  axiosMock.onPatch(getReusableConfigurationUrl(row.config_id)).replyOnce(200, detail);
  await act(async () => {
    const response = await update.result.current.mutateAsync({ configId: row.config_id, input: { name: 'Edited' } });
    expect(response).not.toHaveProperty('oneTimeCredentials');
  });
  await waitFor(() => expect(axiosMock.history.get).toHaveLength(3));
  const errors = { lti_1p3: { tool_public_key: ['Invalid key.'] } };
  axiosMock.onPatch(getReusableConfigurationUrl(row.config_id)).replyOnce(400, errors);
  await expect(updateReusableConfiguration(row.config_id, {})).rejects.toMatchObject({
    response: { status: 400, data: errors },
  });
});
