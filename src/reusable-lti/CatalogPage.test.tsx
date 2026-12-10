import { getConfig, setConfig } from '@edx/frontend-platform';
import {
  act,
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from '@src/testUtils';
import { getHttpClient } from '@edx/frontend-platform/auth';
import {
  addStudioLoginRedirectInterceptor,
  cancelSignIn,
  getSignInPromptStatus,
  resetStudioLoginRedirect,
} from '@src/generic/studio-login-redirect';
import { reusableLtiQueryKeys } from './data/apiHooks';
import { AdminWrapper, CatalogEntry, CatalogPage } from '.';
import { getReusableConfigurationUrl, getReusableConfigurationsUrl } from './data/api';
import { detail, empty, page, row } from './data/api.mocks';

jest.mock('@src/header', () => ({ __esModule: true, default: () => <header /> }));
jest.mock('@edx/frontend-component-footer', () => ({ StudioFooterSlot: () => <footer /> }));

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
let queryClient: ReturnType<typeof initializeMocks>['queryClient'];
const url = () => getReusableConfigurationsUrl();
function detailsButton(name: string, configId = row.config_id) {
  return screen.getByRole('button', { name: `View details for ${name} (${configId})` });
}
const openDetails = (name = row.name) => userEvent.click(detailsButton(name));
const originalFetch = global.fetch;
/** A `fetch` response, as far as axios reads it. */
const fetchResponse = (type: ResponseType, status: number) => ({ type, status, text: async () => '' });
/** Starts the Studio login probe with a stub fetch that redirects instead of reaching Studio. */
const startStudioSignIn = () => {
  const removeInterceptor = addStudioLoginRedirectInterceptor();
  global.fetch = jest.fn(async (_url: string, init?: RequestInit) => {
    if (init?.mode === 'no-cors') {
      return fetchResponse('opaque', 0);
    }
    return fetchResponse('opaqueredirect', 0);
  }) as unknown as typeof fetch;
  getHttpClient().defaults.env = { ...getHttpClient().defaults.env, fetch: global.fetch };
  return removeInterceptor;
};

beforeEach(() => {
  ({ axiosMock, queryClient } = initializeMocks());
  resetStudioLoginRedirect();
});

afterEach(() => {
  global.fetch = originalFetch;
});

it('serves the default catalog from one request and keeps filters through paging and view changes', async () => {
  const longCourseKey = 'course-v1:VeryLongOrganization+VeryLongCourse+VeryLongRunName';
  const rows = Array.from({ length: 20 }, (_, index) => ({
    ...row,
    config_id: `config-${index}`,
    name: `Shared app ${index}`,
    can_manage: index === 0,
    ...(index === 2 ? { context: { type: 'course', key: longCourseKey }, version: null } : {}),
  }));
  const filteredName = (params: Record<string, string | number | undefined>) => {
    if (params.page === 2) { return 'Page two only'; }
    if (params.ordering === '-updated_at') { return 'Updated only'; }
    if (params.ordering === '-created_at') { return 'Recent only'; }
    if (params.course_key) { return 'Course key only'; }
    if (params.context_type) { return 'Course context only'; }
    return 'Search only';
  };
  axiosMock.onGet(url()).reply(config => [200, {
    count: 21,
    next: config.params.page === 2 ? null : 'next',
    previous: config.params.page === 2 ? 'previous' : null,
    results: config.params.search
      ? [{ ...row, config_id: 'filtered', name: filteredName(config.params) }]
      : rows,
  }]);
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  const table = await screen.findByRole('table');
  expect(within(table).getAllByRole('row')).toHaveLength(21);
  expect(screen.getAllByText('Can manage')).toHaveLength(1);
  expect(screen.getAllByText('Read only')).toHaveLength(18);
  expect(screen.getAllByText('Needs configuration').length).toBeGreaterThan(0);
  expect(axiosMock.history.get).toHaveLength(1);
  expect(axiosMock.history.get[0].params).not.toHaveProperty('ordering');
  await userEvent.click(screen.getByRole('button', { name: 'Grid view' }));
  expect(screen.getByRole('button', { name: 'Grid view' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /View details for/ })).toHaveLength(20);
  expect(await screen.findByTitle(`Course — ${longCourseKey}`)).toHaveTextContent(longCourseKey);
  expect(axiosMock.history.get).toHaveLength(1);
  await userEvent.click(screen.getByRole('button', { name: 'List view' }));
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search by name' }), 'shared');
  expect(await screen.findByText('Search only')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /Creation context: All contexts/ }));
  expect(screen.getByRole('menuitemradio', { name: 'All contexts' })).toHaveAttribute('aria-checked', 'true');
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Course' }));
  expect(await screen.findByText('Course context only')).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('Applicable course key'), 'course-v1:org+course+run');
  await userEvent.tab();
  expect(await screen.findByText('Course key only')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /Sort by: Name A–Z/ }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Recently added' }));
  expect(await screen.findByText('Recent only')).toBeInTheDocument();
  expect(axiosMock.history.get).toHaveLength(5);
  expect(axiosMock.history.get[4].params).toMatchObject({
    search: 'shared',
    context_type: 'course',
    course_key: 'course-v1:org+course+run',
    ordering: '-created_at',
    page: 1,
  });
  await userEvent.click(screen.getAllByRole('button', { name: /Page 2/ })[0]);
  expect(await screen.findByRole('button', { name: /View details for Page two only/ })).toBeInTheDocument();
  expect(axiosMock.history.get[5].params).toMatchObject({
    search: 'shared',
    context_type: 'course',
    course_key: 'course-v1:org+course+run',
    ordering: '-created_at',
    page: 2,
  });
  await userEvent.click(screen.getByRole('button', { name: /Sort by: Recently added/ }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Recently added' }));
  expect(await screen.findByText('Recent only')).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('Showing 1–1 of 21');
  expect(axiosMock.history.get).toHaveLength(6);
  await userEvent.click(screen.getByRole('button', { name: /Sort by: Recently added/ }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Last updated' }));
  expect(await screen.findByText('Updated only')).toBeInTheDocument();
  expect(axiosMock.history.get[6].params).toMatchObject({ ordering: '-updated_at', page: 1 });
  expect(axiosMock.history.post).toHaveLength(0);
  expect(axiosMock.history.patch).toHaveLength(0);
  expect(screen.queryByRole('button', { name: /Create|Edit|Delete|Archive|View As/ })).not.toBeInTheDocument();
});

it('keeps the pager while an uncached page loads but not while new filters load', async () => {
  const firstPage = Array.from({ length: 20 }, (_, index) => ({
    ...row,
    config_id: `first-page-${index}`,
    name: 'Shared app',
  }));
  const secondPage = Array.from({ length: 5 }, (_, index) => ({
    ...row,
    config_id: `second-page-${index}`,
    name: 'Shared app',
  }));
  const filteredPage = Array.from({ length: 2 }, (_, index) => ({
    ...row,
    config_id: `filtered-${index}`,
    name: 'Filtered app',
  }));
  let releaseSecondPage = () => {};
  const secondPageGate = new Promise<void>(resolve => {
    releaseSecondPage = resolve;
  });
  let releaseFilteredPage = () => {};
  const filteredPageGate = new Promise<void>(resolve => {
    releaseFilteredPage = resolve;
  });
  axiosMock.onGet(url()).reply(async config => {
    const isSecondPage = config.params.page === 2;
    if (isSecondPage) {
      await secondPageGate;
    }
    if (config.params.context_type === 'course') {
      await filteredPageGate;
      return [200, { count: 2, next: null, previous: null, results: filteredPage }];
    }
    return [200, {
      count: 25,
      next: isSecondPage ? null : 'next',
      previous: isSecondPage ? 'previous' : null,
      results: isSecondPage ? secondPage : firstPage,
    }];
  });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('table');
  expect(screen.getAllByText('Shared app')).toHaveLength(20);
  expect(axiosMock.history.get[0].params).not.toHaveProperty('ordering');
  await userEvent.click(screen.getByRole('button', { name: /Sort by: Name A–Z/ }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Name A–Z' }));
  expect(axiosMock.history.get).toHaveLength(1);
  expect(axiosMock.history.get[0].params).not.toHaveProperty('ordering');
  const heading = screen.getByRole('heading', { name: 'App results' });
  expect(heading).not.toHaveFocus();

  const nextPage = screen.getAllByRole('button', { name: /Page 2/ })[0];
  nextPage.focus();
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('navigation', { name: 'Configuration pages' })).toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  await waitFor(() => expect(heading).toHaveFocus());

  await act(async () => {
    releaseSecondPage();
  });
  const table = await screen.findByRole('table');
  expect(within(table).getAllByRole('row')).toHaveLength(6);
  expect(screen.getByRole('status')).toHaveTextContent('Showing 21–25 of 25');
  expect(screen.getAllByText('Shared app')).toHaveLength(5);
  expect(screen.getByRole('navigation', { name: 'Configuration pages' })).toBeInTheDocument();
  expect(heading).toHaveFocus();
  expect(axiosMock.history.get[1].params).toMatchObject({ page: 2 });
  expect(axiosMock.history.get[1].params).not.toHaveProperty('ordering');

  await userEvent.click(screen.getByRole('button', { name: /Creation context: All contexts/ }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Course' }));
  expect(screen.queryByRole('navigation', { name: 'Configuration pages' })).not.toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();

  await act(async () => {
    releaseFilteredPage();
  });
  const filteredTable = await screen.findByRole('table');
  expect(within(filteredTable).getAllByRole('row')).toHaveLength(3);
  expect(screen.queryByRole('navigation', { name: 'Configuration pages' })).not.toBeInTheDocument();
  expect(axiosMock.history.get[2].params).toMatchObject({ context_type: 'course', page: 1 });
});

it('shows empty states, addresses a server-rejected course key, and clears filters', async () => {
  axiosMock.onGet(url()).reply(config =>
    config.params.course_key === 'bad'
      ? [400, { course_key: ['Enter a valid course key.'] }]
      : [200, empty]
  );
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  expect(await screen.findByText('No LTI apps yet.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('Applicable course key'), 'bad');
  await userEvent.tab();
  expect(await screen.findByText('Enter a valid course key.')).toBeInTheDocument();
  expect(await screen.findByRole('alert')).toHaveTextContent('Enter a valid course key.');
  expect(screen.getByLabelText('Applicable course key')).toHaveAttribute('aria-invalid', 'true');
  expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  expect(screen.queryByText(/Configurations could not be loaded/)).not.toBeInTheDocument();
  await userEvent.clear(screen.getByLabelText('Applicable course key'));
  await userEvent.type(screen.getByLabelText('Applicable course key'), 'course-v1:other+course+run');
  await userEvent.tab();
  expect(await screen.findByRole('status')).toHaveTextContent('No apps match your filters.');
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(await screen.findByText('No LTI apps yet.')).toBeInTheDocument();
  expect(screen.getByLabelText('Applicable course key')).toHaveValue('');
  expect(screen.getByRole('searchbox', { name: 'Search by name' })).toHaveFocus();
  expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  expect(screen.queryByText(/not available on this site/)).not.toBeInTheDocument();
});

it('applies a search still waiting in the debounce to page one, and discards one another control clears', async () => {
  jest.useFakeTimers();
  try {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const apps = Array.from({ length: 20 }, (_, index) => ({
      ...row,
      config_id: `app-${index}`,
      name: `App ${index}`,
    }));
    const requests = () => axiosMock.history.get.filter(request => request.url === url());
    axiosMock.onGet(url()).reply(config => [
      200,
      config.params.search
        ? { count: 0, next: null, previous: null, results: [] }
        : { count: 21, next: 'next', previous: null, results: apps },
    ]);
    render(
      <AdminWrapper>
        <CatalogPage />
      </AdminWrapper>,
    );
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(21);
    const heading = screen.getByRole('heading', { name: 'App results' });

    // The pager on screen belongs to the applied search, not to the text still waiting in the debounce.
    await user.type(screen.getByRole('searchbox', { name: 'Search by name' }), 'matching');
    await user.click(screen.getAllByRole('button', { name: /Page 2/ })[0]);
    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    expect(requests()).toHaveLength(2);
    expect(requests()[1].params).toMatchObject({ search: 'matching', page: 1 });
    expect(screen.getByRole('searchbox', { name: 'Search by name' })).toHaveValue('matching');
    expect(heading).toHaveFocus();
    expect(await screen.findByText('No apps match your filters.')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Configuration pages' })).not.toBeInTheDocument();

    // Clear filters drops a search that is still waiting in the debounce: no request, no draft, focus back.
    await user.type(screen.getByRole('searchbox', { name: 'Search by name' }), 'x');
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('searchbox', { name: 'Search by name' })).toHaveValue('');
    expect(screen.getByRole('searchbox', { name: 'Search by name' })).toHaveFocus();
    const unfiltered = await screen.findByRole('table');
    expect(within(unfiltered).getAllByRole('row')).toHaveLength(21);
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(requests()).toHaveLength(2);
    expect(screen.getByRole('searchbox', { name: 'Search by name' })).toHaveValue('');
    expect(screen.queryByText('No apps match your filters.')).not.toBeInTheDocument();
  } finally {
    jest.useRealTimers();
  }
});

it('keeps duplicate and unnamed rows addressable in both views instead of rejecting the page', async () => {
  const duplicate = { ...row, config_id: 'aaaaaaaa-1111-2222-3333-444444444444', name: 'Shared app' };
  const sameName = { ...row, config_id: 'bbbbbbbb-1111-2222-3333-444444444444', name: 'Shared app' };
  const unnamed = { ...row, config_id: 'cccccccc-1111-2222-3333-444444444444', name: null };
  axiosMock.onGet(url()).reply(200, { count: 3, next: null, previous: null, results: [duplicate, sameName, unnamed] });
  axiosMock.onGet(getReusableConfigurationUrl(unnamed.config_id)).reply(200, {
    ...detail,
    config_id: unnamed.config_id,
    name: null,
  });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  const table = await screen.findByRole('table');
  expect(screen.queryByText(/Configurations could not be loaded/)).not.toBeInTheDocument();
  expect(screen.getAllByText('Shared app')).toHaveLength(2);
  expect(within(table).getByText('Unnamed configuration')).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: `View details for Shared app (${duplicate.config_id})` }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: `View details for Shared app (${sameName.config_id})` }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: `View details for Unnamed configuration (${unnamed.config_id})` }),
  ).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Grid view' }));
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.getAllByText('Shared app')).toHaveLength(2);
  expect(screen.getByText('(aaaaaaaa)')).toBeInTheDocument();
  expect(screen.getByText('(bbbbbbbb)')).toBeInTheDocument();
  expect(screen.getByText('(cccccccc)')).toBeInTheDocument();

  await userEvent.click(
    screen.getByRole('button', { name: `View details for Unnamed configuration (${unnamed.config_id})` }),
  );
  const drawer = await screen.findByRole('dialog', { name: 'Configuration details' });
  expect(await within(drawer).findByRole('heading', { name: 'Unnamed configuration' })).toBeInTheDocument();
  expect(within(drawer).getByText(unnamed.config_id)).toBeInTheDocument();
});

it('offers a way out of an out-of-range page instead of claiming an empty catalog', async () => {
  const apps = Array.from({ length: 20 }, (_, index) => ({
    ...row,
    config_id: `app-${index}`,
    name: `App ${index}`,
  }));
  const matching = Array.from({ length: 20 }, (_, index) => ({
    ...row,
    config_id: `match-${index}`,
    name: `Matching app ${index}`,
  }));
  axiosMock.onGet(url()).reply(config => {
    if (config.params.page === 2) {
      return [404, { detail: 'Invalid page.' }];
    }
    return [200, {
      count: 21,
      next: 'next',
      previous: null,
      results: config.params.search ? matching : apps,
    }];
  });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('table');
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search by name' }), 'shared');
  expect(await screen.findByText('Matching app 19')).toBeInTheDocument();
  await userEvent.click(screen.getAllByRole('button', { name: /Page 2/ })[0]);
  expect(await screen.findByText(/This page is no longer available/)).toBeInTheDocument();
  expect(screen.queryByText(/not available on this site/)).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  expect(screen.queryByText('No LTI apps yet.')).not.toBeInTheDocument();
  expect(screen.queryByText('No apps match your filters.')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Go to first page' }));
  expect(screen.getByRole('searchbox', { name: 'Search by name' })).toHaveValue('shared');
  const table = await screen.findByRole('table');
  expect(within(table).getAllByRole('row')).toHaveLength(21);
  expect(within(table).getByText('Matching app 19')).toBeInTheDocument();
  expect(screen.queryByText('No apps match your filters.')).not.toBeInTheDocument();
});

it('returns focus to the row or card action that opened the drawer in both views', async () => {
  axiosMock.onGet(url()).reply(200, page);
  axiosMock.onGet(getReusableConfigurationUrl(row.config_id)).reply(200, detail);
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('table');
  const rowTrigger = detailsButton(row.name);
  await userEvent.click(rowTrigger);
  await screen.findByRole('dialog', { name: 'Configuration details' });
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await waitFor(() => expect(rowTrigger).toHaveFocus());
  expect(rowTrigger).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Grid view' }));
  const cardTrigger = await screen.findByRole('button', { name: `View details for ${row.name} (${row.config_id})` });
  await userEvent.click(cardTrigger);
  await screen.findByRole('dialog', { name: 'Configuration details' });
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await waitFor(() => expect(cardTrigger).toHaveFocus());
  expect(cardTrigger).toBeInTheDocument();
});

it('shows allowlisted detail, copies only the configuration UUID, and handles clipboard failure', async () => {
  axiosMock.onGet(url()).reply(200, page);
  axiosMock.onGet(getReusableConfigurationUrl(row.config_id)).reply(200, {
    ...detail,
    description: 'A saved tool description',
    custom_parameters: ['case_sensitive=Keep_This'],
    registration_urls: { login_url: 'https://platform.invalid/login', jwks_url: 'https://platform.invalid/keys' },
  });
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('table');
  await openDetails();
  const drawer = await screen.findByRole('dialog', { name: 'Configuration details' });
  expect(await within(drawer).findByText('A saved tool description')).toBeInTheDocument();
  expect(within(drawer).getByText('Saved · Not yet available for launches')).toBeInTheDocument();
  expect(within(drawer).getByText('case_sensitive=Keep_This')).toBeInTheDocument();
  expect(within(drawer).getByText('client')).toBeInTheDocument();
  expect(drawer).not.toHaveTextContent('platform.invalid');
  expect(drawer).not.toHaveTextContent('Inactive');
  expect(drawer).not.toHaveTextContent('registration_urls');
  expect(within(drawer).getByText('Inline frame')).toBeInTheDocument();
  expect(within(drawer).getByText('Declarative')).toBeInTheDocument();
  expect(drawer).not.toHaveTextContent('iframe');
  expect(drawer).not.toHaveTextContent('declarative');
  expect(drawer.closest('[role="alert"], [aria-atomic="true"]')).toBeNull();
  await waitFor(() => expect(within(drawer).getByRole('button', { name: 'Close details' })).toHaveFocus());
  expect(within(drawer).queryByRole('button', { name: /Edit|Archive|Deactivate/ })).not.toBeInTheDocument();
  await userEvent.click(within(drawer).getByRole('button', { name: 'Copy configuration ID' }));
  expect(writeText).toHaveBeenCalledWith(row.config_id);
  expect(await within(drawer).findByText('Configuration ID copied.')).toBeInTheDocument();
  writeText.mockRejectedValueOnce(new Error('Clipboard denied'));
  await userEvent.click(within(drawer).getByRole('button', { name: 'Copy configuration ID' }));
  expect(await within(drawer).findByText(/Could not copy the configuration ID/)).toBeInTheDocument();
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await waitFor(() => expect(screen.getByRole('button', { name: /View details for/ })).toHaveFocus());
  expect(axiosMock.history.get).toHaveLength(2);
});

it('shows unassigned rows as needing configuration without inferring identity or offering edits', async () => {
  axiosMock.onGet(url()).reply(200, { ...page, results: [{ ...row, version: null, context: null, can_manage: true }] });
  axiosMock.onGet(getReusableConfigurationUrl(row.config_id)).reply(200, {
    ...detail,
    version: null,
    context: null,
    launch_url: null,
    oidc_url: null,
    tool_key_mode: null,
    client_id: null,
    deployment_id: null,
    can_manage: true,
  });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('table');
  await openDetails();
  const drawer = await screen.findByRole('dialog');
  await within(drawer).findByRole('button', { name: 'Copy configuration ID' });
  expect(within(drawer).getAllByText('Needs configuration').length).toBeGreaterThan(0);
  expect(within(drawer).getAllByText('Not provided').length).toBeGreaterThan(0);
  expect(within(drawer).queryByText('Saved · Not yet available for launches')).not.toBeInTheDocument();
  expect(within(drawer).queryByText('LTI 1.3')).not.toBeInTheDocument();
  expect(within(drawer).queryByRole('button', { name: /Edit/ })).not.toBeInTheDocument();
});

it.each([404, 401, 403, 500, 'HTML'] as const)(
  'keeps detail %s isolated from site availability and allows retry',
  async failure => {
    axiosMock.onGet(url()).reply(200, page);
    const handler = axiosMock.onGet(getReusableConfigurationUrl(row.config_id));
    if (failure === 'HTML') { handler.replyOnce(200, '<html>Sign in</html>'); }
    else { handler.replyOnce(failure); }
    axiosMock.onGet(getReusableConfigurationUrl(row.config_id)).reply(200, detail);
    render(
      <AdminWrapper>
        <CatalogPage />
      </AdminWrapper>,
    );
    await screen.findByRole('table');
    await openDetails();
    const drawer = await screen.findByRole('dialog');
    const copy = failure === 404
      ? /no longer available to you/
      : failure === 401 || failure === 403
      ? /do not have access/
      : /details could not be loaded/;
    expect(await within(drawer).findByText(copy)).toBeInTheDocument();
    await userEvent.click(within(drawer).getByRole('button', { name: 'Retry' }));
    expect(await within(drawer).findByText('Saved · Not yet available for launches')).toBeInTheDocument();
    await userEvent.click(within(drawer).getByRole('button', { name: 'Close details' }));
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.queryByText(/not available on this site/)).not.toBeInTheDocument();
    expect(axiosMock.history.get.filter(request => request.url === url())).toHaveLength(1);
  },
);

it.each([
  {
    overrides: { tool_key_mode: 'keyset_url', open_tool_in: 'new_window', ags_mode: 'programmatic' },
    labels: ['Key set URL', 'New window', 'Programmatic'],
    unknownCount: 0,
  },
  {
    overrides: { tool_key_mode: 'public_key', open_tool_in: 'modal', ags_mode: 'disabled' },
    labels: ['Public key', 'Modal window', 'Disabled'],
    unknownCount: 0,
  },
  {
    overrides: { tool_key_mode: 'rotating_key', open_tool_in: 'popout', ags_mode: 'declarative' },
    labels: ['Not recognized', 'Declarative'],
    unknownCount: 2,
  },
])('localizes stored modes without showing wire tokens', async ({ overrides, labels, unknownCount }) => {
  axiosMock.onGet(url()).reply(200, page);
  axiosMock.onGet(getReusableConfigurationUrl(row.config_id)).reply(200, { ...detail, ...overrides });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('table');
  await openDetails();
  const drawer = await screen.findByRole('dialog', { name: 'Configuration details' });
  await within(drawer).findByRole('button', { name: 'Copy configuration ID' });
  // Every stored mode shown either resolves to its label or, at most, to the honest 'Not recognized' fallback.
  expect(within(drawer).queryAllByText('Not recognized')).toHaveLength(unknownCount);
  labels.forEach(label => expect(within(drawer).getAllByText(label).length).toBeGreaterThan(0));
  Object.values(overrides).forEach(token => expect(drawer).not.toHaveTextContent(token));
});

it('keeps the stale catalog with one retry when a default or filtered refresh fails', async () => {
  let failDefault = false;
  let failFiltered = false;
  const filtered = { ...page, results: [{ ...row, name: 'Filtered shared tool' }] };
  axiosMock.onGet(url()).reply(config => {
    const isFiltered = config.params.search === 'shared';
    if ((failDefault && !isFiltered) || (failFiltered && isFiltered)) {
      return [500];
    }
    return [200, isFiltered ? filtered : page];
  });
  axiosMock.onGet(getReusableConfigurationUrl(row.config_id)).reply(200, detail);
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('table');

  // The page and the list share one request, so a failed default refresh reports exactly once and keeps the table.
  failDefault = true;
  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: reusableLtiQueryKeys.lists() });
  });
  expect(await screen.findByText(/Configurations could not be loaded/)).toBeInTheDocument();
  expect(screen.getAllByText(/Configurations could not be loaded/)).toHaveLength(1);
  expect(screen.getAllByRole('button', { name: 'Retry' })).toHaveLength(1);
  expect(screen.getByRole('table')).toBeInTheDocument();
  failDefault = false;
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await waitFor(() => expect(screen.queryByText(/Configurations could not be loaded/)).not.toBeInTheDocument());
  expect(screen.getByRole('table')).toBeInTheDocument();
  expect(axiosMock.history.get.filter(request => request.url === url())).toHaveLength(3);

  // A failed filtered refresh keeps the previous rows, the search value and the open drawer, with a single alert.
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search by name' }), 'shared');
  await screen.findByText('Filtered shared tool');
  await openDetails('Filtered shared tool');
  const drawer = await screen.findByRole('dialog', { name: 'Configuration details' });
  await within(drawer).findByRole('button', { name: 'Copy configuration ID' });
  failFiltered = true;
  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: reusableLtiQueryKeys.lists() });
  });
  expect(await screen.findByText(/Configurations could not be loaded/)).toBeInTheDocument();
  expect(screen.getAllByText(/Configurations could not be loaded/)).toHaveLength(1);
  expect(screen.getByText('Filtered shared tool')).toBeInTheDocument();
  expect(screen.getByRole('table', { hidden: true })).toBeInTheDocument();
  expect(screen.getByDisplayValue('shared')).toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: 'Configuration details' })).toBeInTheDocument();
  await userEvent.click(within(drawer).getByRole('button', { name: 'Close details' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  failFiltered = false;
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await waitFor(() => expect(screen.queryByText(/Configurations could not be loaded/)).not.toBeInTheDocument());
  expect(screen.getByRole('table')).toBeInTheDocument();
  expect(screen.getByRole('searchbox', { name: 'Search by name' })).toHaveValue('shared');
});

it('drops the filtered rows and shows one permission alert when a filtered refresh is refused', async () => {
  let refuseFiltered = false;
  const filtered = { ...page, results: [{ ...row, name: 'Filtered shared tool' }] };
  axiosMock.onGet(url()).reply(config => {
    if (config.params.search === 'shared' && refuseFiltered) {
      return [401];
    }
    return [200, config.params.search === 'shared' ? filtered : page];
  });
  axiosMock.onGet(getReusableConfigurationUrl(row.config_id)).reply(200, detail);
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('table');
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search by name' }), 'shared');
  await screen.findByText('Filtered shared tool');
  await openDetails('Filtered shared tool');
  const drawer = await screen.findByRole('dialog', { name: 'Configuration details' });
  await within(drawer).findByText('Saved · Not yet available for launches');
  expect(queryClient.getQueryData(reusableLtiQueryKeys.list({ search: 'shared' }))).toBeTruthy();

  refuseFiltered = true;
  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: reusableLtiQueryKeys.lists() });
  });

  expect(await screen.findByText('You do not have access to reusable LTI configurations.')).toBeInTheDocument();
  expect(screen.getAllByText('You do not have access to reusable LTI configurations.')).toHaveLength(1);
  expect(screen.queryByText('Filtered shared tool')).not.toBeInTheDocument();
  expect(screen.queryByRole('table', { hidden: true })).not.toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: 'Configuration details' })).toBeInTheDocument();
  expect(within(drawer).getByText('Saved · Not yet available for launches')).toBeInTheDocument();

  await userEvent.click(within(drawer).getByRole('button', { name: 'Close details' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getAllByText('You do not have access to reusable LTI configurations.')).toHaveLength(1);
  expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  expect(screen.getByRole('searchbox', { name: 'Search by name' })).toHaveValue('shared');
  expect(
    axiosMock.history.get.filter(request => request.url === url() && request.params?.search === 'shared'),
  ).toHaveLength(2);
});

it('keeps the filtered view and its draft when the unfiltered list is refused in the background', async () => {
  let refuseUnfiltered = false;
  const filtered = { ...page, results: [{ ...row, name: 'Filtered shared tool' }] };
  const unfilteredRequests = () =>
    axiosMock.history.get.filter(request => request.url === url() && !request.params?.search);
  axiosMock.onGet(url()).reply(config => {
    if (config.params.search === 'shared') {
      return [200, filtered];
    }
    return refuseUnfiltered ? [401] : [200, page];
  });
  axiosMock.onGet(getReusableConfigurationUrl(row.config_id)).reply(200, detail);
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('table');
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search by name' }), 'shared');
  await screen.findByText('Filtered shared tool');
  await openDetails('Filtered shared tool');
  const drawer = await screen.findByRole('dialog', { name: 'Configuration details' });
  await within(drawer).findByText('Saved · Not yet available for launches');

  // A background refresh only re-requests the list on screen, so the unfiltered refusal is not seen.
  refuseUnfiltered = true;
  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: reusableLtiQueryKeys.lists() });
  });
  expect(unfilteredRequests()).toHaveLength(1);
  expect(screen.getByRole('dialog', { name: 'Configuration details' })).toBeInTheDocument();
  expect(within(drawer).getByText('Saved · Not yet available for launches')).toBeInTheDocument();
  // The page behind the modal is out of the accessibility tree, not unmounted, so its row is read by text.
  expect(screen.getByText('Filtered shared tool')).toBeInTheDocument();
  expect(screen.queryByText('You do not have access to reusable LTI configurations.')).not.toBeInTheDocument();

  // Closing the drawer hands the page back with its filtered rows and its search draft intact.
  await userEvent.click(within(drawer).getByRole('button', { name: 'Close details' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(await screen.findByRole('table')).toBeInTheDocument();
  expect(screen.getByText('Filtered shared tool')).toBeInTheDocument();
  expect(screen.getByRole('searchbox', { name: 'Search by name' })).toHaveValue('shared');
  expect(screen.getByRole('status')).toHaveTextContent('Showing 1–1 of 1');

  // Returning to the unfiltered list reports the refusal once, drops its stale rows, and keeps the controls.
  await userEvent.clear(screen.getByRole('searchbox', { name: 'Search by name' }));
  expect(await screen.findByText('You do not have access to reusable LTI configurations.')).toBeInTheDocument();
  expect(screen.getAllByText('You do not have access to reusable LTI configurations.')).toHaveLength(1);
  expect(unfilteredRequests()).toHaveLength(2);
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.queryByText('Shared tool')).not.toBeInTheDocument();
  expect(screen.queryByText('Filtered shared tool')).not.toBeInTheDocument();
  expect(screen.getByRole('searchbox', { name: 'Search by name' })).toHaveValue('');
  expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
});

it('offers retry, not a permission problem, after a cancelled sign-in for a Studio 401', async () => {
  const removeInterceptor = startStudioSignIn();
  try {
    axiosMock.onGet(url()).replyOnce(401).onGet(url()).reply(200, page);
    render(
      <AdminWrapper>
        <CatalogPage />
      </AdminWrapper>,
    );
    await waitFor(() => expect(getSignInPromptStatus()).toEqual('signedOut'));
    act(() => cancelSignIn());
    expect(await screen.findByText(/Configurations could not be loaded/)).toBeInTheDocument();
    expect(screen.queryByText(/do not have access/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(axiosMock.history.get.filter(request => request.url === url())).toHaveLength(2);
  } finally {
    removeInterceptor();
    resetStudioLoginRedirect();
  }
});

it('keeps the detail drawer retryable after a cancelled sign-in for a Studio 401', async () => {
  const removeInterceptor = startStudioSignIn();
  try {
    const detailUrl = getReusableConfigurationUrl(row.config_id);
    axiosMock.onGet(url()).reply(200, page);
    axiosMock.onGet(detailUrl).replyOnce(401).onGet(detailUrl).reply(200, detail);
    render(
      <AdminWrapper>
        <CatalogPage />
      </AdminWrapper>,
    );
    await screen.findByRole('table');
    await openDetails();
    await waitFor(() => expect(getSignInPromptStatus()).toEqual('signedOut'));
    act(() => cancelSignIn());
    const drawer = await screen.findByRole('dialog');
    expect(await within(drawer).findByText(/details could not be loaded/)).toBeInTheDocument();
    expect(within(drawer).queryByText(/do not have access/)).not.toBeInTheDocument();
    await userEvent.click(within(drawer).getByRole('button', { name: 'Retry' }));
    expect(await within(drawer).findByText('Saved · Not yet available for launches')).toBeInTheDocument();
  } finally {
    removeInterceptor();
    resetStudioLoginRedirect();
  }
});

it.each([
  [404, 'not available on this site'],
  [401, 'do not have access'],
  [403, 'do not have access'],
])('shows honest direct-URL copy for %s without an entry or catalog', async (status, copy) => {
  setConfig({ ...getConfig(), ENABLE_REUSABLE_LTI_CONFIGURATIONS: 'true' });
  axiosMock.onGet(url()).reply(status);
  render(
    <>
      <CatalogEntry />
      <AdminWrapper>
        <CatalogPage />
      </AdminWrapper>
    </>,
  );
  expect(await screen.findByText(new RegExp(String(copy)))).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'LTI Apps' })).not.toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(axiosMock.history.get).toHaveLength(1);
});
