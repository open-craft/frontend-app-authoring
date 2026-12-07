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
  getReusableConfiguration,
  getReusableConfigurationUrl,
  getReusableConfigurations,
  getReusableConfigurationsUrl,
  updateReusableConfiguration,
} from './api';
import {
  reusableCatalogOptions,
  reusableLtiQueryKeys,
  useCreateReusableConfiguration,
  useReusableCatalog,
  useReusableCatalogAvailability,
  useUpdateReusableConfiguration,
} from './apiHooks';
import { CatalogQuery, CreateConfigurationInput } from './types';

const row = {
  config_id: '1e770d62-84b7-450a-b9fa-5f7426a190c1',
  name: 'Shared tool',
  version: 'lti_1p3',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  can_manage: false,
  deep_linking_enabled: false,
  ags_mode: 'declarative',
  nrps_enabled: false,
  context: { type: 'site' },
};
const page = { count: 1, next: null, previous: null, results: [row] };
const empty = { count: 0, next: null, previous: null, results: [] };
const detail = {
  ...row,
  description: '',
  launch_url: 'https://tool.example/launch',
  oidc_url: 'https://tool.example/login',
  redirect_uris: [],
  tool_key_mode: 'public_key',
  tool_key_configured: true,
  client_id: 'client',
  deployment_id: 'deployment',
  deep_linking_launch_url: '',
  display_name: 'LTI Consumer',
  enable_grading: false,
  grade_weight: 1,
  accept_grades_after_due_date: false,
  open_tool_in: 'iframe',
  inline_height: 800,
  modal_height: 80,
  modal_width: 80,
  launch_button_text: '',
  send_extra_parameters: false,
  custom_parameters: [],
  hide_external_tool: false,
  privacy: {
    share_username: false,
    share_full_name: false,
    share_email: false,
    data_sharing_notice: '',
    require_user_confirmation: true,
  },
};
let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
let queryClient: ReturnType<typeof initializeMocks>['queryClient'];
const url = () => getReusableConfigurationsUrl();

beforeEach(() => {
  ({ axiosMock, queryClient } = initializeMocks());
  // Prove that this query overrides the application's hour-long freshness default.
  queryClient.setDefaultOptions({ queries: { staleTime: 60 * 60_000, retry: false } });
});
afterEach(() => {
  queryClient.clear();
  axiosMock.restore();
});

it('maps filters, pagination and ordering; preserves each row’s authority and unassigned rows', async () => {
  axiosMock.onGet(url()).reply(200, {
    ...page,
    count: 3,
    next: 'next-page',
    results: [row, { ...row, config_id: 'other', can_manage: true }, { ...row, version: null, context: null }],
  });
  const query: CatalogQuery = {
    search: 'tool',
    contextType: 'course',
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
      version: 'lti_1p3',
      course_key: query.courseKey,
      ordering: '-created_at',
      page: 2,
    },
  });
  expect(result).toMatchObject({
    state: 'available',
    page: {
      count: 3,
      next: 'next-page',
      previous: null,
      results: [{ canManage: false }, { canManage: true }, { version: null, context: null, canManage: false }],
    },
  });
});

it('treats an empty page as available, including an unknown version filter', async () => {
  axiosMock.onGet(url()).reply(200, empty);
  expect(await getReusableConfigurations({ version: 'unknown' })).toEqual({ state: 'available', page: empty });
});

it('distinguishes collection 404 from a missing detail without poisoning availability', async () => {
  axiosMock.onGet(url()).replyOnce(404).onGet(url()).reply(200, empty);
  expect(await getReusableConfigurations()).toEqual({ state: 'unsupported' });
  await queryClient.fetchQuery(reusableCatalogOptions());
  axiosMock.onGet(getReusableConfigurationUrl(row.config_id)).reply(404);
  await expect(getReusableConfiguration(row.config_id)).rejects.toMatchObject({ response: { status: 404 } });
  expect(queryClient.getQueryData(reusableLtiQueryKeys.list())).toEqual({ state: 'available', page: empty });
});

it.each([401, 403])('maps real HTTP %s to unauthorized without sticky negative availability', async status => {
  axiosMock.onGet(url()).replyOnce(status).onGet(url()).reply(200, empty);
  const wrapper = makeQueryClientWrapper(queryClient);
  const first = renderHook(() => useReusableCatalogAvailability(), { wrapper });
  await waitFor(() => expect(first.result.current.data).toEqual({ state: 'unauthorized' }));
  first.rerender();
  expect(axiosMock.history.get).toHaveLength(1);
  first.unmount();
  const second = renderHook(() => useReusableCatalogAvailability(), { wrapper });
  await waitFor(() => expect(second.result.current.data).toEqual({ state: 'available', page: empty }));
  expect(axiosMock.history.get).toHaveLength(2);
});

it.each(
  [
    ['500', 'server'],
    ['network', 'server'],
    ['timeout', 'timeout'],
    ['HTML', 'shape'],
    ['missing results', 'shape'],
    ['wrong results', 'shape'],
    ['invalid permission', 'shape'],
    ['invalid envelope', 'shape'],
  ] as const,
)('makes %s retryable and recovers on refetch', async (failure, reason) => {
  const handler = axiosMock.onGet(url());
  if (failure === '500') {
    handler.replyOnce(500);
  } else if (failure === 'network') {
    handler.networkErrorOnce();
  } else if (failure === 'timeout') {
    handler.timeoutOnce();
  } else {
    const bodies = {
      HTML: '<html>Sign in</html>',
      'missing results': {},
      'wrong results': { ...empty, results: {} },
      'invalid permission': { ...page, results: [{ ...row, can_manage: 'true' }] },
      'invalid envelope': { ...empty, next: 42 },
    };
    handler.replyOnce(200, bodies[failure]);
  }
  axiosMock.onGet(url()).reply(200, empty);
  const { result } = renderHook(() => useReusableCatalogAvailability(), {
    wrapper: makeQueryClientWrapper(queryClient),
  });
  await waitFor(() => expect(result.current.data).toEqual({ state: 'unavailable', retryable: true, reason }));
  await act(async () => {
    await result.current.refetch();
  });
  await waitFor(() => expect(result.current.data).toEqual({ state: 'available', page: empty }));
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
      const first = renderHook(() => useReusableCatalogAvailability(), { wrapper });
      // Let the interceptor hold the request, then simulate dismissing the sign-in dialog.
      await act(async () => {
        await Promise.resolve();
      });
      act(() => cancelSignIn());
      await waitFor(() =>
        expect(first.result.current.data).toEqual({
          state: 'unavailable',
          retryable: true,
          reason: 'server',
        })
      );
      expect(axiosMock.history.get).toHaveLength(0);
      if (recovery === 'retry') {
        await act(async () => {
          await first.result.current.refetch();
        });
        await waitFor(() => expect(first.result.current.data).toEqual({ state: 'available', page: empty }));
      } else {
        first.unmount();
        const second = renderHook(() => useReusableCatalogAvailability(), { wrapper });
        await waitFor(() => expect(second.result.current.data).toEqual({ state: 'available', page: empty }));
      }
      expect(axiosMock.history.get).toHaveLength(1);
    } finally {
      removeInterceptor();
      resetStudioLoginRedirect();
    }
  },
);

it('shares availability and default list requests, reuses remounted cache, and keys filter changes', async () => {
  axiosMock.onGet(url()).reply(200, page);
  const wrapper = makeQueryClientWrapper(queryClient);
  const gate = renderHook(() => useReusableCatalogAvailability(), { wrapper });
  const list = renderHook(() => useReusableCatalog({ page: 1, ordering: 'name' }), { wrapper });
  await waitFor(() => expect(list.result.current.data?.state).toBe('available'));
  expect(gate.result.current.data).toEqual(list.result.current.data);
  list.rerender();
  list.unmount();
  const remount = renderHook(() => useReusableCatalog(), { wrapper });
  await waitFor(() => expect(remount.result.current.data?.state).toBe('available'));
  expect(axiosMock.history.get).toHaveLength(1);
  const filtered = renderHook(() => useReusableCatalog({ ordering: 'updated', search: 'other' }), { wrapper });
  await waitFor(() => expect(filtered.result.current.data?.state).toBe('available'));
  expect(axiosMock.history.get).toHaveLength(2);
  expect(axiosMock.history.get[1].params).toMatchObject({ ordering: '-updated_at', search: 'other' });
});

it('reuses unsupported results within the freshness window', async () => {
  axiosMock.onGet(url()).reply(404);
  const wrapper = makeQueryClientWrapper(queryClient);
  const first = renderHook(() => useReusableCatalogAvailability(), { wrapper });
  await waitFor(() => expect(first.result.current.data).toEqual({ state: 'unsupported' }));
  first.unmount();
  const second = renderHook(() => useReusableCatalog(), { wrapper });
  await waitFor(() => expect(second.result.current.data).toEqual({ state: 'unsupported' }));
  expect(axiosMock.history.get).toHaveLength(1);
});

it('retrieves released detail and writes snake-case protocol members without changing values', async () => {
  const detailUrl = getReusableConfigurationUrl(row.config_id);
  axiosMock.onGet(detailUrl).reply(200, detail);
  expect(await getReusableConfiguration(row.config_id)).toMatchObject({
    configId: row.config_id,
    toolKeyConfigured: true,
    privacy: { requireUserConfirmation: true },
  });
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

it('returns one-time credentials only from create; mutations invalidate lists and preserve server field errors', async () => {
  const credentials = { client_key: 'once', client_secret: 'secret' };
  axiosMock.onPost(url()).replyOnce(201, { ...detail, one_time_credentials: credentials });
  queryClient.setQueryData(reusableLtiQueryKeys.list(), { state: 'available', page: empty });
  const wrapper = makeQueryClientWrapper(queryClient);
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
  expect(queryClient.getQueryState(reusableLtiQueryKeys.list())?.isInvalidated).toBe(true);
  expect(queryClient.getQueryData(reusableLtiQueryKeys.list())).toEqual({ state: 'available', page: empty });
  queryClient.setQueryData(reusableLtiQueryKeys.list(), { state: 'available', page: empty });
  const update = renderHook(() => useUpdateReusableConfiguration(), { wrapper });
  axiosMock.onPatch(getReusableConfigurationUrl(row.config_id)).replyOnce(200, detail);
  await act(async () => {
    await update.result.current.mutateAsync({ configId: row.config_id, input: { name: 'Edited' } });
  });
  expect(queryClient.getQueryState(reusableLtiQueryKeys.list())?.isInvalidated).toBe(true);
  const errors = { lti_1p3: { tool_public_key: ['Invalid key.'] } };
  axiosMock.onPatch(getReusableConfigurationUrl(row.config_id)).replyOnce(400, errors);
  await expect(updateReusableConfiguration(row.config_id, {})).rejects.toMatchObject({
    response: { status: 400, data: errors },
  });
});
