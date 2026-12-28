import { initializeMocks, render, screen, userEvent, waitFor, within } from '@src/testUtils';
import { useLocation } from 'react-router-dom';
import { AdminWrapper, CatalogPage } from '.';
import { getReusableConfigurationsUrl } from './data/api';
import { getPickerCoursesUrl } from './data/scopePicker';
import { row } from './data/api.mocks';

jest.mock('@src/header', () => ({ __esModule: true, default: () => <header /> }));
jest.mock('@edx/frontend-component-footer', () => ({ StudioFooterSlot: () => <footer /> }));

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
let queryClient: ReturnType<typeof initializeMocks>['queryClient'];
const url = () => getReusableConfigurationsUrl();
const pickerUrl = () => getPickerCoursesUrl();

interface RunFixture {
  course_key: string;
  org: string;
  number: string;
  run: string;
  display_name: string;
  is_active: boolean;
  created: string | null;
}

const edxRun: RunFixture = {
  course_key: 'course-v1:edX+CS101+2026',
  org: 'edX',
  number: 'CS101',
  run: '2026',
  display_name: 'Introduction to Programming',
  is_active: true,
  created: '2026-01-01T09:30:00Z',
};
const edxMathRun: RunFixture = {
  course_key: 'course-v1:edX+MATH101+2026',
  org: 'edX',
  number: 'MATH101',
  run: '2026',
  display_name: 'Calculus I',
  is_active: true,
  created: '2026-02-01T09:30:00Z',
};
const mitRun: RunFixture = {
  course_key: 'course-v1:MITx+BIO101+2026',
  org: 'MITx',
  number: 'BIO101',
  run: '2026',
  display_name: 'Biology Foundations',
  is_active: true,
  created: '2026-03-01T09:30:00Z',
};

type PickerParams = {
  course_key?: string;
  org?: string;
  search?: string;
  active_only?: boolean;
  archived_only?: boolean;
  ordering?: string;
  page?: number;
  page_size?: number;
};

const pickerReply = (
  config: { params?: unknown; },
  { orgs, runs }: { orgs: string[]; runs: RunFixture[]; },
): [number, unknown] => {
  const params = (config.params ?? {}) as PickerParams;
  let filtered = [...runs];
  if (params.course_key) {
    filtered = filtered.filter(run => run.course_key === params.course_key);
  }
  if (params.org) {
    filtered = filtered.filter(run => run.org.toLowerCase() === String(params.org).toLowerCase());
  }
  if (params.search) {
    const search = String(params.search).toLowerCase();
    filtered = filtered.filter(run =>
      [run.display_name, run.org, run.number, run.run, run.course_key]
        .join(' ')
        .toLowerCase()
        .includes(search)
    );
  }
  if (params.active_only) {
    filtered = filtered.filter(run => run.is_active);
  }
  if (params.archived_only) {
    filtered = filtered.filter(run => !run.is_active);
  }
  if (params.ordering === 'display_name' || params.ordering === '-display_name') {
    filtered.sort((left, right) => left.display_name.localeCompare(right.display_name));
    if (params.ordering === '-display_name') {
      filtered.reverse();
    }
  }
  if (params.ordering === 'created' || params.ordering === '-created') {
    const direction = params.ordering === 'created' ? 1 : -1;
    filtered.sort((left, right) => {
      if (left.created === null && right.created === null) {
        return 0;
      }
      if (left.created === null) {
        return 1;
      }
      if (right.created === null) {
        return -1;
      }
      return (Date.parse(left.created) - Date.parse(right.created)) * direction;
    });
  }
  const page = Number(params.page ?? 1);
  const pageSize = Number(params.page_size ?? 10);
  const start = (page - 1) * pageSize;
  const courses = filtered.slice(start, start + pageSize);
  return [200, {
    count: filtered.length,
    num_pages: Math.ceil(filtered.length / pageSize),
    current_page: page,
    start,
    next: null,
    previous: null,
    results: { courses, visible_orgs: orgs },
  }];
};

const mockPicker = (orgs: string[], runs: RunFixture[]) => {
  axiosMock.onGet(pickerUrl()).reply(config => pickerReply(config, { orgs, runs }));
};

beforeEach(() => {
  ({ axiosMock, queryClient } = initializeMocks());
});

it('scopes the catalog from the breadcrumb and restores parent scopes from cached queries', async () => {
  mockPicker(['edX', 'MITx'], [edxRun, edxMathRun, mitRun]);
  axiosMock.onGet(url()).reply(200, { count: 21, next: 'next', previous: null, results: [row] });
  let currentSearch = '';
  const CaptureUrl = () => {
    currentSearch = useLocation().search;
    return null;
  };
  render(
    <AdminWrapper>
      <CatalogPage />
      <CaptureUrl />
    </AdminWrapper>,
  );
  await screen.findByRole('region', { name: 'App results' });
  const catalogRequests = () => axiosMock.history.get.filter(request => request.url === url());
  const scopeRequests = () => axiosMock.history.get.filter(request => request.url === pickerUrl());
  const urlParams = () => new URLSearchParams(currentSearch);
  const lastCatalogParams = () => catalogRequests().at(-1)?.params;
  const scopeNav = screen.getByRole('navigation', { name: 'App scope' });
  expect(screen.getAllByRole('heading', { name: 'LTI Apps', level: 1 })).toHaveLength(1);
  expect(scopeRequests()).toHaveLength(1);
  expect(scopeRequests()[0].params).toEqual({ picker: true, ordering: 'display_name', page: 1 });

  await userEvent.click(screen.getByRole('button', { name: 'Grid view' }));
  await userEvent.click(screen.getByRole('button', { name: /Sort by: Recently Added/ }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Name A–Z' }));
  await waitFor(() => expect(catalogRequests()).toHaveLength(2));
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'shared');
  await waitFor(() => expect(catalogRequests()).toHaveLength(3));
  await userEvent.click(screen.getByRole('button', { name: /Filter apps: All Apps/ }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Org Level' }));
  await waitFor(() => expect(catalogRequests()).toHaveLength(4));
  await userEvent.click(screen.getAllByRole('button', { name: /Page 2/ })[0]);
  await waitFor(() => expect(catalogRequests()).toHaveLength(5));
  expect(lastCatalogParams()).toMatchObject({ search: 'shared', context_type: 'organization', page: 2 });

  await userEvent.click(within(scopeNav).getByRole('button', { name: 'Organization' }));
  expect(await screen.findByRole('menuitemradio', { name: 'edX' })).toBeInTheDocument();
  expect(screen.getByRole('menuitemradio', { name: 'All Orgs' })).toHaveAttribute('aria-checked', 'true');
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'edX' }));
  await waitFor(() => expect(catalogRequests()).toHaveLength(6));
  expect(lastCatalogParams()).toMatchObject({
    org: 'edX',
    search: 'shared',
    context_type: 'organization',
    page: 1,
  });
  expect(lastCatalogParams()).not.toHaveProperty('ordering');
  expect(screen.getByRole('button', { name: 'Grid view' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('shared');
  expect(screen.getByRole('button', { name: /Sort by: Name A–Z/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Filter apps: Org Level/ })).toBeInTheDocument();
  expect(within(scopeNav).getByRole('button', { name: 'Organization' })).toHaveTextContent('edX');
  expect(within(scopeNav).getByRole('button', { name: 'Course run' })).toHaveTextContent('All Course Runs');
  expect(urlParams().get('org')).toBe('edX');
  expect(urlParams().get('course_key')).toBeNull();
  expect(urlParams().get('search')).toBe('shared');
  expect(urlParams().get('ordering')).toBe('name');

  await userEvent.click(within(scopeNav).getByRole('button', { name: 'Course run' }));
  expect(await screen.findByRole('menuitemradio', { name: 'Introduction to Programming' })).toBeInTheDocument();
  expect(screen.queryByRole('menuitemradio', { name: 'Biology Foundations' })).not.toBeInTheDocument();
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search course runs' }), 'Programming');
  await waitFor(() => expect(screen.queryByRole('menuitemradio', { name: 'Calculus I' })).not.toBeInTheDocument());
  await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Introduction to Programming' }));
  await waitFor(() => expect(catalogRequests()).toHaveLength(7));
  expect(lastCatalogParams()).toMatchObject({
    org: 'edX',
    course_key: 'course-v1:edX+CS101+2026',
    context_type: 'course',
    search: 'shared',
    page: 1,
  });
  expect(screen.getByRole('button', { name: /Filter apps: Course Level/ })).toBeDisabled();
  expect(urlParams().get('org')).toBe('edX');
  expect(urlParams().get('course_key')).toBe('course-v1:edX+CS101+2026');
  expect(urlParams().get('search')).toBe('shared');
  const statusButton = screen.getByRole('button', { name: 'Filter status: All Status' });
  expect(statusButton).toBeEnabled();
  await userEvent.click(statusButton);
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Active' }));
  await waitFor(() => expect(catalogRequests()).toHaveLength(8));
  expect(lastCatalogParams()).toMatchObject({
    org: 'edX',
    course_key: 'course-v1:edX+CS101+2026',
    context_type: 'course',
    search: 'shared',
    status: 'active',
    page: 1,
  });
  await userEvent.click(screen.getByRole('button', { name: 'Filter status: Active' }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'All Status' }));
  // The unfiltered course-run query was already cached, so returning to All Status reuses it.
  expect(catalogRequests()).toHaveLength(8);
  expect(screen.getByRole('button', { name: 'Grid view' })).toHaveAttribute('aria-pressed', 'true');
  expect(within(scopeNav).getByRole('button', { name: 'Course run' })).toHaveTextContent('Introduction to Programming');

  await userEvent.click(within(scopeNav).getByRole('button', { name: 'Organization' }));
  await userEvent.click(await screen.findByRole('menuitemradio', { name: 'edX' }));
  // The organization query was already cached, so restoring the parent scope reuses it.
  expect(catalogRequests()).toHaveLength(8);
  expect(screen.getByRole('button', { name: /Filter apps: Org Level/ })).toBeEnabled();
  expect(within(scopeNav).getByRole('button', { name: 'Course run' })).toHaveTextContent('All Course Runs');
  expect(urlParams().get('org')).toBe('edX');
  expect(urlParams().get('course_key')).toBeNull();

  await userEvent.click(within(scopeNav).getByRole('button', { name: 'Learning Site' }));
  expect(catalogRequests()).toHaveLength(8);
  expect(within(scopeNav).getByRole('button', { name: 'Organization' })).toHaveTextContent('All Orgs');
  expect(within(scopeNav).getByRole('button', { name: 'Course run' })).toHaveTextContent('All Course Runs');
  expect(screen.getByRole('button', { name: /Filter apps: Org Level/ })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Filter status: All Status' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Grid view' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('shared');
  expect(screen.getByRole('button', { name: /Sort by: Name A–Z/ })).toBeInTheDocument();
  expect(urlParams().get('org')).toBeNull();
  expect(urlParams().get('course_key')).toBeNull();
  expect(urlParams().get('search')).toBe('shared');
  expect(urlParams().get('ordering')).toBe('name');
});

it('restores a validated scope from a direct URL and ignores invalid scope params', async () => {
  mockPicker(['edX', 'MITx'], [edxRun, mitRun]);
  axiosMock.onGet(url()).reply(200, { count: 1, next: null, previous: null, results: [row] });
  const catalogRequests = () => axiosMock.history.get.filter(request => request.url === url());
  const view = render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
    {
      routerProps: {
        initialEntries: [
          `/lti/configurations?org=edX&course_key=${encodeURIComponent(edxRun.course_key)}&search=shared&tab=keep`,
        ],
      },
    },
  );

  await screen.findByRole('region', { name: 'App results' });
  let scopeNav = screen.getByRole('navigation', { name: 'App scope' });
  expect(within(scopeNav).getByRole('button', { name: 'Organization' })).toHaveTextContent('edX');
  expect(within(scopeNav).getByRole('button', { name: 'Course run' })).toHaveTextContent('Introduction to Programming');
  expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('shared');
  expect(catalogRequests()).toHaveLength(1);
  expect(catalogRequests()[0].params).toMatchObject({
    org: 'edX',
    course_key: edxRun.course_key,
    context_type: 'course',
    search: 'shared',
    page: 1,
  });
  view.unmount();

  queryClient.clear();
  axiosMock.resetHandlers();
  mockPicker(['edX', 'MITx'], [edxRun, mitRun]);
  axiosMock.onGet(url()).reply(200, { count: 1, next: null, previous: null, results: [row] });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
    {
      routerProps: {
        initialEntries: ['/lti/configurations?org=bogus&course_key=bogus'],
      },
    },
  );

  await screen.findByRole('region', { name: 'App results' });
  scopeNav = screen.getByRole('navigation', { name: 'App scope' });
  expect(within(scopeNav).getByRole('button', { name: 'Organization' })).toHaveTextContent('All Orgs');
  expect(within(scopeNav).getByRole('button', { name: 'Course run' })).toHaveTextContent('All Course Runs');
  expect(catalogRequests().at(-1)?.params.org).toBeUndefined();
  expect(catalogRequests().at(-1)?.params.course_key).toBeUndefined();
});

it('does not broaden a direct course scope when the scope lookup fails', async () => {
  axiosMock.onGet(pickerUrl()).replyOnce(500).onGet(pickerUrl()).reply(config =>
    pickerReply(config, {
      orgs: ['edX', 'MITx'],
      runs: [edxRun],
    })
  );
  axiosMock.onGet(url()).reply(200, { count: 1, next: null, previous: null, results: [row] });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
    {
      routerProps: {
        initialEntries: [`/lti/configurations?course_key=${encodeURIComponent(edxRun.course_key)}`],
      },
    },
  );

  expect(await screen.findByText('Options could not be loaded.')).toBeInTheDocument();
  expect(axiosMock.history.get.filter(request => request.url === url())).toHaveLength(0);
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByRole('region', { name: 'App results' })).toBeInTheDocument();
  expect(axiosMock.history.get.filter(request => request.url === url())).toHaveLength(1);
  expect(axiosMock.history.get.filter(request => request.url === url())[0].params).toMatchObject({
    org: 'edX',
    course_key: edxRun.course_key,
  });
});

it('browses all course runs in a searchable fullscreen-toggle dialog and selects one', async () => {
  mockPicker(['edX', 'MITx'], [edxRun, edxMathRun, mitRun]);
  axiosMock.onGet(url()).reply(200, { count: 1, next: null, previous: null, results: [row] });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('region', { name: 'App results' });
  const scopeNav = screen.getByRole('navigation', { name: 'App scope' });
  await userEvent.click(within(scopeNav).getByRole('button', { name: 'Course run' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Browse all course runs…' }));

  const dialog = await screen.findByRole('dialog', { name: 'Select Course Run' });
  expect(await within(dialog).findByRole('radio', { name: /Introduction to Programming/ })).toBeInTheDocument();
  expect(within(dialog).getByRole('radio', { name: /Biology Foundations/ })).toBeInTheDocument();
  expect(await within(dialog).findByText('Showing 3 of 3')).toBeInTheDocument();

  await userEvent.type(within(dialog).getByRole('searchbox', { name: 'search' }), 'MITx');
  await waitFor(() =>
    expect(
      within(dialog).queryByRole('radio', { name: /Introduction to Programming/ }),
    ).not.toBeInTheDocument()
  );
  expect(within(dialog).getByRole('radio', { name: /Biology Foundations/ })).toBeInTheDocument();
  expect(await within(dialog).findByText('Showing 1 of 1')).toBeInTheDocument();

  await userEvent.click(within(dialog).getByRole('button', { name: 'Toggle Fullscreen' }));
  expect(within(dialog).getByRole('button', { name: 'Toggle Fullscreen' })).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog', { name: 'Select Course Run' })).not.toBeInTheDocument();

  await userEvent.click(within(scopeNav).getByRole('button', { name: 'Course run' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Browse all course runs…' }));
  const reopened = await screen.findByRole('dialog', { name: 'Select Course Run' });
  expect(within(reopened).getByRole('button', { name: 'Toggle Fullscreen' })).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(within(reopened).getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog', { name: 'Select Course Run' })).not.toBeInTheDocument();

  await userEvent.click(within(scopeNav).getByRole('button', { name: 'Course run' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Browse all course runs…' }));
  const picker = await screen.findByRole('dialog', { name: 'Select Course Run' });
  await userEvent.type(within(picker).getByRole('searchbox', { name: 'search' }), 'Biology');
  await userEvent.click(await within(picker).findByRole('radio', { name: /Biology Foundations/ }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Select Course Run' })).not.toBeInTheDocument());
  const catalogRequests = axiosMock.history.get.filter(request => request.url === url());
  expect(catalogRequests.at(-1)?.params).toMatchObject({
    org: 'MITx',
    course_key: 'course-v1:MITx+BIO101+2026',
    context_type: 'course',
    page: 1,
  });
  expect(within(scopeNav).getByRole('button', { name: 'Organization' })).toHaveTextContent('MITx');
  expect(within(scopeNav).getByRole('button', { name: 'Course run' })).toHaveTextContent('Biology Foundations');
});

it('renders single-option scopes as plain text and keeps permission-trimmed options', async () => {
  mockPicker(['edX'], [edxRun]);
  axiosMock.onGet(url()).reply(200, { count: 1, next: null, previous: null, results: [row] });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('region', { name: 'App results' });
  const scopeNav = screen.getByRole('navigation', { name: 'App scope' });
  expect(await within(scopeNav).findByText('edX')).toBeInTheDocument();
  expect(await within(scopeNav).findByText('Introduction to Programming')).toBeInTheDocument();
  expect(within(scopeNav).queryByRole('button', { name: 'Organization' })).not.toBeInTheDocument();
  expect(within(scopeNav).queryByRole('button', { name: 'Course run' })).not.toBeInTheDocument();
  expect(within(scopeNav).getByRole('button', { name: 'Learning Site' })).toBeInTheDocument();
});

it('retries loading scope options after the picker request fails', async () => {
  axiosMock.onGet(pickerUrl()).replyOnce(500).onGet(pickerUrl()).reply(config =>
    pickerReply(config, {
      orgs: ['edX', 'MITx'],
      runs: [edxRun],
    })
  );
  axiosMock.onGet(url()).reply(200, { count: 1, next: null, previous: null, results: [row] });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('region', { name: 'App results' });
  const scopeNav = screen.getByRole('navigation', { name: 'App scope' });
  await userEvent.click(within(scopeNav).getByRole('button', { name: 'Organization' }));
  expect(await screen.findByText('Options could not be loaded.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByRole('menuitemradio', { name: 'edX' })).toBeInTheDocument();
});

it('filters by active or archived runs and sorts by name or creation date with undated runs last', async () => {
  const alpha = {
    ...edxRun,
    course_key: 'course-v1:edX+ALPHA+2026',
    number: 'ALPHA',
    display_name: 'Alpha Course',
    is_active: true,
    created: null,
  };
  const beta = {
    ...edxRun,
    course_key: 'course-v1:edX+BETA+2026',
    number: 'BETA',
    display_name: 'Beta Course',
    is_active: true,
    created: '2026-02-01T10:00:00Z',
  };
  const gamma = {
    ...edxRun,
    course_key: 'course-v1:edX+GAMMA+2026',
    number: 'GAMMA',
    display_name: 'Gamma Course',
    is_active: true,
    created: '2026-01-01T10:00:00Z',
  };
  const archived = {
    ...edxRun,
    course_key: 'course-v1:edX+OLD+2025',
    number: 'OLD',
    display_name: 'Archived Course',
    is_active: false,
    created: '2025-12-01T10:00:00Z',
  };
  mockPicker(['edX', 'MITx'], [alpha, beta, gamma, archived]);
  axiosMock.onGet(url()).reply(200, { count: 1, next: null, previous: null, results: [row] });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('region', { name: 'App results' });
  const scopeNav = screen.getByRole('navigation', { name: 'App scope' });
  await userEvent.click(within(scopeNav).getByRole('button', { name: 'Course run' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Browse all course runs…' }));
  const dialog = await screen.findByRole('dialog', { name: 'Select Course Run' });
  const cardTitles = () =>
    within(dialog)
      .getAllByRole('radio', { name: /Course$/ })
      .map(radio => radio.getAttribute('aria-label'));

  const typeMenu = () => within(dialog).getByTestId('dropdown-toggle-course-type-menu');
  const orderMenu = () => within(dialog).getByTestId('dropdown-toggle-courses-order-menu');
  expect(typeMenu()).toHaveTextContent('Active');
  expect(orderMenu()).toHaveTextContent('Name A-Z');
  await waitFor(() => expect(cardTitles()).toEqual(['Alpha Course', 'Beta Course', 'Gamma Course']));
  expect(await within(dialog).findByText('Showing 3 of 3')).toBeInTheDocument();

  await userEvent.click(typeMenu());
  await userEvent.click(within(dialog).getByTestId('item-menu-archived-courses'));
  await waitFor(() => expect(cardTitles()).toEqual(['Archived Course']));
  expect(await within(dialog).findByText('Showing 1 of 1')).toBeInTheDocument();
  expect(typeMenu()).toHaveTextContent('Archived');
  await userEvent.click(typeMenu());
  await userEvent.click(within(dialog).getByTestId('item-menu-active-courses'));
  await waitFor(() => expect(cardTitles()).toEqual(['Alpha Course', 'Beta Course', 'Gamma Course']));

  await userEvent.click(orderMenu());
  await userEvent.click(within(dialog).getByTestId('item-menu-newest-courses'));
  await waitFor(() => expect(cardTitles()).toEqual(['Beta Course', 'Gamma Course', 'Alpha Course']));
  expect(orderMenu()).toHaveTextContent('Newest');
  await userEvent.click(orderMenu());
  await userEvent.click(within(dialog).getByTestId('item-menu-oldest-courses'));
  await waitFor(() => expect(cardTitles()).toEqual(['Gamma Course', 'Beta Course', 'Alpha Course']));
  expect(orderMenu()).toHaveTextContent('Oldest');
  await userEvent.click(orderMenu());
  await userEvent.click(within(dialog).getByTestId('item-menu-za-courses'));
  await waitFor(() => expect(cardTitles()).toEqual(['Gamma Course', 'Beta Course', 'Alpha Course']));
  expect(orderMenu()).toHaveTextContent('Name Z-A');
  await userEvent.click(orderMenu());
  await userEvent.click(within(dialog).getByTestId('item-menu-az-courses'));
  await waitFor(() => expect(cardTitles()).toEqual(['Alpha Course', 'Beta Course', 'Gamma Course']));
});

it('keeps exactly one LTI Apps title while loading and on error', async () => {
  let releaseCatalog = () => {};
  const catalogGate = new Promise<void>(resolve => {
    releaseCatalog = resolve;
  });
  mockPicker(['edX', 'MITx'], [edxRun]);
  axiosMock.onGet(url()).replyOnce(async () => {
    await catalogGate;
    return [200, { count: 1, next: null, previous: null, results: [row] }];
  });
  const loadingView = render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('navigation', { name: 'App scope' });
  expect(screen.getAllByRole('heading', { name: 'LTI Apps', level: 1 })).toHaveLength(1);
  releaseCatalog();
  await screen.findByRole('region', { name: 'App results' });
  expect(screen.getAllByRole('heading', { name: 'LTI Apps', level: 1 })).toHaveLength(1);
  loadingView.unmount();

  queryClient.clear();
  axiosMock.resetHandlers();
  mockPicker(['edX', 'MITx'], [edxRun]);
  axiosMock.onGet(url()).reply(403);
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  expect(await screen.findByText('You do not have access to reusable LTI configurations.')).toBeInTheDocument();
  expect(screen.getAllByRole('heading', { name: 'LTI Apps', level: 1 })).toHaveLength(1);
});

it('returns focus to the scope trigger after selecting and clearing org or course run', async () => {
  mockPicker(['edX', 'MITx'], [edxRun, edxMathRun, mitRun]);
  axiosMock.onGet(url()).reply(200, { count: 3, next: null, previous: null, results: [row] });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('region', { name: 'App results' });
  const scopeNav = screen.getByRole('navigation', { name: 'App scope' });
  const orgTrigger = within(scopeNav).getByRole('button', { name: 'Organization' });
  const runTrigger = within(scopeNav).getByRole('button', { name: 'Course run' });
  const chooseWithKeyboard = async (trigger: HTMLElement, name: string) => {
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    const item = await screen.findByRole('menuitemradio', { name });
    item.focus();
    await userEvent.keyboard('{Enter}');
  };

  await userEvent.click(orgTrigger);
  await userEvent.click(await screen.findByRole('menuitemradio', { name: 'edX' }));
  await waitFor(() => expect(orgTrigger).toHaveTextContent('edX'));
  expect(orgTrigger).toHaveFocus();

  await userEvent.click(runTrigger);
  await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Introduction to Programming' }));
  await waitFor(() => expect(runTrigger).toHaveTextContent('Introduction to Programming'));
  expect(runTrigger).toHaveFocus();

  await userEvent.click(runTrigger);
  await userEvent.click(await screen.findByRole('menuitemradio', { name: 'All Course Runs' }));
  await waitFor(() => expect(runTrigger).toHaveTextContent('All Course Runs'));
  expect(runTrigger).toHaveFocus();

  await chooseWithKeyboard(orgTrigger, 'All Orgs');
  await waitFor(() => expect(orgTrigger).toHaveTextContent('All Orgs'));
  expect(orgTrigger).toHaveFocus();

  await chooseWithKeyboard(orgTrigger, 'MITx');
  await waitFor(() => expect(orgTrigger).toHaveTextContent('MITx'));
  expect(orgTrigger).toHaveFocus();

  await chooseWithKeyboard(runTrigger, 'Biology Foundations');
  await waitFor(() => expect(runTrigger).toHaveTextContent('Biology Foundations'));
  expect(runTrigger).toHaveFocus();

  await chooseWithKeyboard(runTrigger, 'All Course Runs');
  await waitFor(() => expect(runTrigger).toHaveTextContent('All Course Runs'));
  expect(runTrigger).toHaveFocus();
});

it('keeps Escape and modal focus behavior when closing the scope pickers', async () => {
  mockPicker(['edX', 'MITx'], [edxRun, edxMathRun, mitRun]);
  axiosMock.onGet(url()).reply(200, { count: 3, next: null, previous: null, results: [row] });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('region', { name: 'App results' });
  const scopeNav = screen.getByRole('navigation', { name: 'App scope' });
  const runTrigger = within(scopeNav).getByRole('button', { name: 'Course run' });

  await userEvent.click(runTrigger);
  await screen.findByRole('menuitemradio', { name: 'Introduction to Programming' });
  expect(runTrigger).toHaveAttribute('aria-expanded', 'true');
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(runTrigger).toHaveAttribute('aria-expanded', 'false'));
  expect(runTrigger).toHaveFocus();

  await userEvent.click(runTrigger);
  const browse = await screen.findByRole('menuitem', { name: 'Browse all course runs…' });
  await userEvent.click(browse);
  const dialog = await screen.findByRole('dialog', { name: 'Select Course Run' });
  expect(dialog.contains(document.activeElement)).toBe(true);
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Select Course Run' })).not.toBeInTheDocument());
  await waitFor(() => expect(browse).toHaveFocus());
});
