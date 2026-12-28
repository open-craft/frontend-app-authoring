import { getConfig, setConfig } from '@edx/frontend-platform';
import { useLocation } from 'react-router-dom';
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
import { DEFAULT_CATALOG_QUERY } from './useCatalogNavigation';
import { AdminWrapper, CatalogPage } from '.';
import { getReusableConfigurationsUrl } from './data/api';
import { getPickerCoursesUrl } from './data/scopePicker';
import { empty, page, row } from './data/api.mocks';

jest.mock('@src/header', () => ({ __esModule: true, default: () => <header /> }));
jest.mock('@edx/frontend-component-footer', () => ({ StudioFooterSlot: () => <footer /> }));

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
let queryClient: ReturnType<typeof initializeMocks>['queryClient'];
const url = () => getReusableConfigurationsUrl();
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
  axiosMock.onGet(getPickerCoursesUrl()).reply(200, {
    count: 1,
    num_pages: 1,
    current_page: 1,
    start: 0,
    next: null,
    previous: null,
    results: { courses: [], visible_orgs: [] },
  });
  resetStudioLoginRedirect();
});

afterEach(() => {
  global.fetch = originalFetch;
});

it('serves the default catalog from one request and keeps filters through paging and view changes', async () => {
  const longCourseKey = 'course-v1:VeryLongOrganization+VeryLongCourse+VeryLongRunName';
  const longCourseName = 'Very Long Course Name';
  const rows = Array.from({ length: 20 }, (_, index) => ({
    ...row,
    config_id: `config-${index}`,
    name: `Shared app ${index}`,
    can_manage: index === 0,
    ...(index === 2 ? { context: { type: 'course', key: longCourseKey, name: longCourseName }, version: null } : {}),
  }));
  const filteredName = (params: Record<string, string | number | undefined>) => {
    if (params.page === 2) { return 'Page two only'; }
    if (params.ordering === '-updated_at') { return 'Updated only'; }
    if (params.status === 'active') { return 'Active only'; }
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
  const results = await screen.findByRole('region', { name: 'App results' });
  expect(within(results).getAllByRole('heading', { level: 3 })).toHaveLength(20);
  expect(within(results).getByRole('heading', { name: 'Shared app 0' })).toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.queryByRole('columnheader')).not.toBeInTheDocument();
  expect(screen.queryByText('Can manage')).not.toBeInTheDocument();
  expect(screen.queryByText('Read only')).not.toBeInTheDocument();
  const catalogRequests = () => axiosMock.history.get.filter(request => request.url === url());
  expect(catalogRequests()).toHaveLength(1);
  // Recently Added is the list frame's default, so the first request states it rather than relying on the server.
  expect(catalogRequests()[0].params).toMatchObject({ ordering: '-created_at', page: 1 });
  const gridButton = screen.getByRole('button', { name: 'Grid view' });
  gridButton.focus();
  await userEvent.keyboard('{Enter}');
  expect(gridButton).toHaveFocus();
  expect(gridButton).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /View details/ })).not.toBeInTheDocument();
  expect(screen.getByRole('group', { name: `Configured for course: ${longCourseName}` }))
    .toHaveTextContent(longCourseName);
  expect(catalogRequests()).toHaveLength(1);
  const listButton = screen.getByRole('button', { name: 'List view' });
  listButton.focus();
  await userEvent.keyboard('{Enter}');
  expect(listButton).toHaveFocus();
  expect(listButton).toHaveAttribute('aria-pressed', 'true');
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'shared');
  expect(await screen.findByText('Search only')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /Filter apps: All Apps/ }));
  expect(screen.getByRole('menuitemradio', { name: 'All Apps' })).toHaveAttribute('aria-checked', 'true');
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Course Level' }));
  expect(await screen.findByText('Course context only')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Filter status: All Status' }));
  expect(screen.getByRole('menuitemradio', { name: 'All Status' })).toHaveAttribute('aria-checked', 'true');
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Active' }));
  expect(await screen.findByText('Active only')).toBeInTheDocument();
  expect(catalogRequests()).toHaveLength(4);
  expect(catalogRequests()[3].params).toMatchObject({
    search: 'shared',
    context_type: 'course',
    status: 'active',
    page: 1,
  });
  await userEvent.click(screen.getByRole('button', { name: /Sort by: Recently Added/ }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Name A–Z' }));
  expect(catalogRequests()).toHaveLength(5);
  expect(catalogRequests()[4].params).toMatchObject({
    search: 'shared',
    context_type: 'course',
    status: 'active',
    page: 1,
  });
  expect(catalogRequests()[4].params).not.toHaveProperty('ordering');
  await userEvent.click(screen.getAllByRole('button', { name: /Page 2/ })[0]);
  expect(await screen.findByText('Page two only')).toBeInTheDocument();
  expect(catalogRequests()[5].params).toMatchObject({
    search: 'shared',
    context_type: 'course',
    status: 'active',
    page: 2,
  });
  expect(catalogRequests()[5].params).not.toHaveProperty('ordering');
  expect(screen.getByRole('status')).toHaveTextContent('Showing 1 of 21');
  await userEvent.click(screen.getByRole('button', { name: /Sort by: Name A–Z/ }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Last updated' }));
  expect(await screen.findByText('Updated only')).toBeInTheDocument();
  expect(catalogRequests()[6].params).toMatchObject({ ordering: '-updated_at', status: 'active', page: 1 });
  expect(screen.getByRole('status')).toHaveTextContent('Showing 1 of 21');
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
  await screen.findByRole('region', { name: 'App results' });
  expect(screen.getAllByText('Shared app')).toHaveLength(20);
  const catalogRequests = () => axiosMock.history.get.filter(request => request.url === url());
  expect(catalogRequests()[0].params).toMatchObject({ ordering: '-created_at' });
  await userEvent.click(screen.getByRole('button', { name: /Sort by: Recently Added/ }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Name A–Z' }));
  expect(catalogRequests()).toHaveLength(2);
  expect(catalogRequests()[1].params).toMatchObject({ page: 1 });
  expect(catalogRequests()[1].params).not.toHaveProperty('ordering');
  const heading = screen.getByRole('heading', { name: 'App results' });
  expect(heading).not.toHaveFocus();

  const nextPage = screen.getAllByRole('button', { name: /Page 2/ })[0];
  nextPage.focus();
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('navigation', { name: 'Configuration pages' })).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'App results' })).not.toBeInTheDocument();
  await waitFor(() => expect(heading).toHaveFocus());

  await act(async () => {
    releaseSecondPage();
  });
  const secondResults = await screen.findByRole('region', { name: 'App results' });
  expect(within(secondResults).getAllByRole('heading', { level: 3 })).toHaveLength(5);
  expect(screen.getByRole('status')).toHaveTextContent('Showing 5 of 25');
  expect(screen.getAllByText('Shared app')).toHaveLength(5);
  expect(screen.getByRole('navigation', { name: 'Configuration pages' })).toBeInTheDocument();
  expect(heading).toHaveFocus();
  expect(catalogRequests()[2].params).toMatchObject({ page: 2 });
  expect(catalogRequests()[2].params).not.toHaveProperty('ordering');

  await userEvent.click(screen.getByRole('button', { name: /Filter apps: All Apps/ }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Course Level' }));
  expect(screen.queryByRole('navigation', { name: 'Configuration pages' })).not.toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'App results' })).not.toBeInTheDocument();

  await act(async () => {
    releaseFilteredPage();
  });
  const filteredResults = await screen.findByRole('region', { name: 'App results' });
  expect(within(filteredResults).getAllByRole('heading', { level: 3 })).toHaveLength(2);
  expect(screen.queryByRole('navigation', { name: 'Configuration pages' })).not.toBeInTheDocument();
  expect(catalogRequests()[3].params).toMatchObject({ context_type: 'course', page: 1 });
});

it('shows empty states and clears filters', async () => {
  axiosMock.onGet(url()).reply(200, empty);
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  expect(await screen.findByText('No LTI apps yet.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Filter status: All Status' }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Inactive' }));
  expect(await screen.findByText('No apps match your filters.')).toBeInTheDocument();
  expect(axiosMock.history.get.at(-1)?.params).toMatchObject({ status: 'inactive', page: 1 });
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'missing');
  await waitFor(() => {
    expect(axiosMock.history.get.at(-1)?.params).toMatchObject({ search: 'missing', status: 'inactive', page: 1 });
  });
  expect(await screen.findByText('No apps match your filters.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(await screen.findByText('No LTI apps yet.')).toBeInTheDocument();
  expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('');
  expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveFocus();
  expect(screen.getByRole('button', { name: 'Filter status: All Status' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  expect(screen.queryByText(/not available on this site/)).not.toBeInTheDocument();
});

it.each([
  ['organization', '?org=edX', []],
  ['course run', '?course_key=' + encodeURIComponent('course-v1:edX+CS101+2026'), [{
    course_key: 'course-v1:edX+CS101+2026',
    org: 'edX',
    number: 'CS101',
    run: '2026',
    display_name: 'Introduction to Programming',
    is_active: true,
    created: '2026-01-01T09:00:00Z',
  }]],
])('shows the scoped empty state without clear filters for %s scope', async (_label, query, courses) => {
  axiosMock.resetHandlers();
  axiosMock.onGet(getPickerCoursesUrl()).reply(200, {
    count: courses.length,
    num_pages: 1,
    current_page: 1,
    start: 0,
    next: null,
    previous: null,
    results: { courses, visible_orgs: ['edX'] },
  });
  axiosMock.onGet(url()).reply(200, empty);
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
    {
      routerProps: { initialEntries: [`/lti/configurations${query}`] },
    },
  );

  expect(
    await screen.findByText(
      'No apps found. Try selecting a different organization or course run.',
    ),
  ).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  expect(screen.queryByText('No LTI apps yet.')).not.toBeInTheDocument();
});

it.each([
  ['search', '?org=edX&search=missing'],
  ['status', '?org=edX&status=active'],
  ['context', '?org=edX&context_type=organization'],
])('keeps Clear filters ahead of the scoped empty state for %s', async (_label, query) => {
  axiosMock.resetHandlers();
  axiosMock.onGet(getPickerCoursesUrl()).reply(200, {
    count: 0,
    num_pages: 1,
    current_page: 1,
    start: 0,
    next: null,
    previous: null,
    results: { courses: [], visible_orgs: ['edX'] },
  });
  axiosMock.onGet(url()).reply(200, empty);
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
    {
      routerProps: { initialEntries: [`/lti/configurations${query}`] },
    },
  );

  expect(await screen.findByText('No apps match your filters.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
  expect(screen.queryByText(
    'No apps found. Try selecting a different organization or course run.',
  )).not.toBeInTheDocument();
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
    const results = await screen.findByRole('region', { name: 'App results' });
    expect(within(results).getAllByRole('heading', { level: 3 })).toHaveLength(20);
    const heading = screen.getByRole('heading', { name: 'App results' });

    // The pager on screen belongs to the applied search, not to the text still waiting in the debounce.
    await user.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'matching');
    await user.click(screen.getAllByRole('button', { name: /Page 2/ })[0]);
    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    expect(requests()).toHaveLength(2);
    expect(requests()[1].params).toMatchObject({ search: 'matching', page: 1 });
    expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('matching');
    expect(heading).toHaveFocus();
    expect(await screen.findByText('No apps match your filters.')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Configuration pages' })).not.toBeInTheDocument();

    // Clear filters drops a search that is still waiting in the debounce: no request, no draft, focus back.
    await user.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'x');
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('');
    expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveFocus();
    const unfiltered = await screen.findByRole('region', { name: 'App results' });
    expect(within(unfiltered).getAllByRole('heading', { level: 3 })).toHaveLength(20);
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(requests()).toHaveLength(2);
    expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('');
    expect(screen.queryByText('No apps match your filters.')).not.toBeInTheDocument();
  } finally {
    jest.useRealTimers();
  }
});

it('keeps duplicate and unnamed rows readable in both views instead of rejecting the page', async () => {
  const duplicate = {
    ...row,
    config_id: 'aaaaaaaa-1111-2222-3333-444444444444',
    name: 'Shared app',
    name_duplicate: true,
  };
  const sameName = {
    ...row,
    config_id: 'bbbbbbbb-1111-2222-3333-444444444444',
    name: 'Shared app',
    name_duplicate: true,
  };
  const unnamed = { ...row, config_id: 'cccccccc-1111-2222-3333-444444444444', name: null };
  axiosMock.onGet(url()).reply(200, { count: 3, next: null, previous: null, results: [duplicate, sameName, unnamed] });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  const results = await screen.findByRole('region', { name: 'App results' });
  expect(screen.queryByText(/Configurations could not be loaded/)).not.toBeInTheDocument();
  expect(within(results).getAllByRole('heading', { name: 'Shared app' })).toHaveLength(2);
  expect(within(results).getByRole('heading', { name: 'Unnamed configuration' })).toBeInTheDocument();
  expect(within(results).getByText('(aaaaaaaa)')).toBeInTheDocument();
  expect(within(results).getByText('(bbbbbbbb)')).toBeInTheDocument();
  expect(within(results).getByText('(cccccccc)')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Grid view' }));
  expect(screen.getByRole('button', { name: 'Grid view' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'App results' })).getAllByRole('heading', { name: 'Shared app' }))
    .toHaveLength(2);
  expect(screen.getByText('(aaaaaaaa)')).toBeInTheDocument();
  expect(screen.getByText('(bbbbbbbb)')).toBeInTheDocument();
  expect(screen.getByText('(cccccccc)')).toBeInTheDocument();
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
  await screen.findByRole('region', { name: 'App results' });
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'shared');
  expect(await screen.findByText('Matching app 19')).toBeInTheDocument();
  await userEvent.click(screen.getAllByRole('button', { name: /Page 2/ })[0]);
  expect(await screen.findByText(/This page is no longer available/)).toBeInTheDocument();
  expect(screen.queryByText(/not available on this site/)).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  expect(screen.queryByText('No LTI apps yet.')).not.toBeInTheDocument();
  expect(screen.queryByText('No apps match your filters.')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Go to first page' }));
  expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('shared');
  const results = await screen.findByRole('region', { name: 'App results' });
  expect(within(results).getAllByRole('heading', { level: 3 })).toHaveLength(20);
  expect(within(results).getByRole('heading', { name: 'Matching app 19' })).toBeInTheDocument();
  expect(screen.queryByText('No apps match your filters.')).not.toBeInTheDocument();
});

it('offers a way out when a direct URL opens an out-of-range page', async () => {
  const requests = () => axiosMock.history.get.filter(request => request.url === url());
  axiosMock.onGet(url()).reply(config => (
    config.params.page === 2 ? [404, { detail: 'Página no encontrada.' }] : [200, page]
  ));
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
    {
      routerProps: { initialEntries: ['/lti/configurations?page=2'] },
    },
  );

  expect(await screen.findByText(/This page is no longer available/)).toBeInTheDocument();
  expect(screen.queryByText('No LTI apps yet.')).not.toBeInTheDocument();
  expect(requests()[0].params).toMatchObject({ page: 2 });

  await userEvent.click(screen.getByRole('button', { name: 'Go to first page' }));
  expect(await screen.findByText('Shared tool')).toBeInTheDocument();
  expect(requests().at(-1)?.params).toMatchObject({ page: 1 });
});

it.each([
  ['HTML', '<html>Not found</html>'],
  ['CMS JSON', { error: 'Resource not found' }],
  ['empty body', undefined],
])('treats a page-2 404 without a DRF detail body as unsupported: %s', async (_label, body) => {
  axiosMock.onGet(url()).reply(404, body);
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
    {
      routerProps: { initialEntries: ['/lti/configurations?page=2'] },
    },
  );

  expect(await screen.findByText(/not available on this site/)).toBeInTheDocument();
  expect(screen.queryByText(/This page is no longer available/)).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Go to first page' })).not.toBeInTheDocument();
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
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('region', { name: 'App results' });

  // The page and the list share one request, so a failed default refresh reports exactly once and keeps the results.
  failDefault = true;
  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: reusableLtiQueryKeys.lists() });
  });
  expect(await screen.findByText(/Configurations could not be loaded/)).toBeInTheDocument();
  expect(screen.getAllByText(/Configurations could not be loaded/)).toHaveLength(1);
  expect(screen.getAllByRole('button', { name: 'Retry' })).toHaveLength(1);
  expect(screen.getByRole('region', { name: 'App results' })).toBeInTheDocument();
  failDefault = false;
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await waitFor(() => expect(screen.queryByText(/Configurations could not be loaded/)).not.toBeInTheDocument());
  expect(screen.getByRole('region', { name: 'App results' })).toBeInTheDocument();
  expect(axiosMock.history.get.filter(request => request.url === url())).toHaveLength(3);

  // A failed filtered refresh keeps the previous rows and the search value, with a single alert.
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'shared');
  await screen.findByText('Filtered shared tool');
  failFiltered = true;
  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: reusableLtiQueryKeys.lists() });
  });
  expect(await screen.findByText(/Configurations could not be loaded/)).toBeInTheDocument();
  expect(screen.getAllByText(/Configurations could not be loaded/)).toHaveLength(1);
  expect(screen.getByText('Filtered shared tool')).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'App results' })).toBeInTheDocument();
  expect(screen.getByDisplayValue('shared')).toBeInTheDocument();
  failFiltered = false;
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await waitFor(() => expect(screen.queryByText(/Configurations could not be loaded/)).not.toBeInTheDocument());
  expect(screen.getByRole('region', { name: 'App results' })).toBeInTheDocument();
  expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('shared');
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
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('region', { name: 'App results' });
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'shared');
  await screen.findByText('Filtered shared tool');
  expect(
    queryClient.getQueryData(reusableLtiQueryKeys.list({ ...DEFAULT_CATALOG_QUERY, search: 'shared' })),
  ).toBeTruthy();

  refuseFiltered = true;
  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: reusableLtiQueryKeys.lists() });
  });

  expect(await screen.findByText('You do not have access to reusable LTI configurations.')).toBeInTheDocument();
  expect(screen.getAllByText('You do not have access to reusable LTI configurations.')).toHaveLength(1);
  expect(screen.queryByText('Filtered shared tool')).not.toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'App results' })).not.toBeInTheDocument();
  expect(screen.getAllByText('You do not have access to reusable LTI configurations.')).toHaveLength(1);
  expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('shared');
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
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('region', { name: 'App results' });
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'shared');
  await screen.findByText('Filtered shared tool');

  // A background refresh only re-requests the list on screen, so the unfiltered refusal is not seen.
  refuseUnfiltered = true;
  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: reusableLtiQueryKeys.lists() });
  });
  expect(unfilteredRequests()).toHaveLength(1);
  expect(screen.getByText('Filtered shared tool')).toBeInTheDocument();
  expect(screen.queryByText('You do not have access to reusable LTI configurations.')).not.toBeInTheDocument();
  expect(await screen.findByRole('region', { name: 'App results' })).toBeInTheDocument();
  expect(screen.getByText('Filtered shared tool')).toBeInTheDocument();
  expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('shared');
  expect(screen.getByRole('status')).toHaveTextContent('Showing 1 of 1');

  // Returning to the unfiltered list reports the refusal once, drops its stale rows, and keeps the controls.
  await userEvent.clear(screen.getByRole('searchbox', { name: 'Search apps' }));
  expect(await screen.findByText('You do not have access to reusable LTI configurations.')).toBeInTheDocument();
  expect(screen.getAllByText('You do not have access to reusable LTI configurations.')).toHaveLength(1);
  expect(unfilteredRequests()).toHaveLength(2);
  expect(screen.queryByRole('region', { name: 'App results' })).not.toBeInTheDocument();
  expect(screen.queryByText('Shared tool')).not.toBeInTheDocument();
  expect(screen.queryByText('Filtered shared tool')).not.toBeInTheDocument();
  expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('');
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
    expect(await screen.findByRole('region', { name: 'App results' })).toBeInTheDocument();
    expect(axiosMock.history.get.filter(request => request.url === url())).toHaveLength(2);
  } finally {
    removeInterceptor();
    resetStudioLoginRedirect();
  }
});

it.each([
  [404, 'not available on this site'],
  [401, 'do not have access'],
  [403, 'do not have access'],
])('shows honest direct-URL copy for %s without catalog results', async (status, copy) => {
  setConfig({ ...getConfig(), ENABLE_REUSABLE_LTI_CONFIGURATIONS: 'true' });
  axiosMock.onGet(url()).reply(status);
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  expect(await screen.findByText(new RegExp(String(copy)))).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'LTI Apps' })).not.toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'App results' })).not.toBeInTheDocument();
  expect(axiosMock.history.get.filter(request => request.url === url())).toHaveLength(1);
});

it('restores filters from the URL and keeps a pending search when another filter changes', async () => {
  jest.useFakeTimers();
  try {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    let currentSearch = '';
    const CaptureUrl = () => {
      currentSearch = useLocation().search;
      return null;
    };
    const requests = () => axiosMock.history.get.filter(request => request.url === url());
    axiosMock.onGet(url()).reply(config => [200, {
      ...page,
      results: [{
        ...row,
        name: config.params.search === 'shared' && config.params.status === 'active'
          ? 'Combined filter app'
          : 'Restored filter app',
      }],
    }]);
    render(
      <AdminWrapper>
        <CatalogPage />
        <CaptureUrl />
      </AdminWrapper>,
      {
        routerProps: {
          initialEntries: ['/lti/configurations?context_type=organization&ordering=updated&tab=keep'],
        },
      },
    );

    const results = await screen.findByRole('region', { name: 'App results' });
    expect(within(results).getByText('Restored filter app')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Filter apps: Org Level/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sort by: Last updated/ })).toBeInTheDocument();
    expect(requests()).toHaveLength(1);
    expect(requests()[0].params).toMatchObject({
      context_type: 'organization',
      ordering: '-updated_at',
      page: 1,
    });

    await user.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'shared');
    await user.click(screen.getByRole('button', { name: 'Filter status: All Status' }));
    await user.click(screen.getByRole('menuitemradio', { name: 'Active' }));
    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    await waitFor(() => {
      expect(requests().at(-1)?.params).toMatchObject({
        search: 'shared',
        status: 'active',
        context_type: 'organization',
        ordering: '-updated_at',
        page: 1,
      });
    });
    expect(await screen.findByText('Combined filter app')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('shared');
    expect(screen.getByRole('button', { name: 'Filter status: Active' })).toBeInTheDocument();
    const params = new URLSearchParams(currentSearch);
    expect(params.get('search')).toBe('shared');
    expect(params.get('status')).toBe('active');
    expect(params.get('context_type')).toBe('organization');
    expect(params.get('ordering')).toBe('updated');
    expect(params.get('tab')).toBe('keep');
  } finally {
    jest.useRealTimers();
  }
});
