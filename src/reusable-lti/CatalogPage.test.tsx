import {
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from '@src/testUtils';
import { AdminWrapper, CatalogPage } from '.';
import { getReusableConfigurationUrl, getReusableConfigurationsUrl } from './data/api';
import { detail, empty, page, row } from './data/api.mocks';

jest.mock('@src/header', () => ({ __esModule: true, default: () => <header /> }));
jest.mock('@edx/frontend-component-footer', () => ({ StudioFooterSlot: () => <footer /> }));

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
const url = () => getReusableConfigurationsUrl();
const openDetails = () =>
  userEvent.click(screen.getByRole('button', {
    name: `View details for ${row.name} (${row.config_id})`,
  }));

beforeEach(() => {
  ({ axiosMock } = initializeMocks());
});

it('shares the initial gate/list request and preserves filters across server pagination and view changes', async () => {
  const rows = Array.from({ length: 20 }, (_, index) => ({
    ...row,
    config_id: `config-${index}`,
    can_manage: index === 0,
    ...(index === 2 ? { context: null, version: null } : {}),
  }));
  axiosMock.onGet(url()).reply(config => {
    if (config.params.page === 2) {
      return [200, { count: 21, next: null, previous: 'previous', results: [{ ...row, name: 'Last result' }] }];
    }
    return [200, { count: 21, next: 'next', previous: null, results: rows }];
  });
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
  await userEvent.click(screen.getByRole('button', { name: 'Grid view' }));
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /View details for/ })).toHaveLength(20);
  expect(axiosMock.history.get).toHaveLength(1);
  await userEvent.click(screen.getByRole('button', { name: 'List view' }));
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search by name' }), 'shared');
  await waitFor(() => expect(axiosMock.history.get).toHaveLength(2));
  await userEvent.click(screen.getByRole('button', { name: /Creation context: All contexts/ }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Course' }));
  await waitFor(() => expect(axiosMock.history.get).toHaveLength(3));
  await userEvent.type(screen.getByLabelText('Applicable course key'), 'course-v1:org+course+run');
  await userEvent.tab();
  await waitFor(() => expect(axiosMock.history.get).toHaveLength(4));
  await userEvent.click(screen.getByRole('button', { name: /Sort by: Name A–Z/ }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Recently added' }));
  await waitFor(() => expect(axiosMock.history.get).toHaveLength(5));
  expect(axiosMock.history.get[4].params).toMatchObject({
    search: 'shared',
    context_type: 'course',
    course_key: 'course-v1:org+course+run',
    ordering: '-created_at',
    page: 1,
  });
  await screen.findByRole('table');
  await userEvent.click(screen.getAllByRole('button', { name: /Page 2/ })[0]);
  expect(await screen.findByRole('button', { name: /View details for Last result/ })).toBeInTheDocument();
  expect(axiosMock.history.get[5].params).toMatchObject({
    search: 'shared',
    context_type: 'course',
    course_key: 'course-v1:org+course+run',
    ordering: '-created_at',
    page: 2,
  });
  await userEvent.click(screen.getByRole('button', { name: /Sort by: Recently added/ }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Last updated' }));
  await waitFor(() => expect(axiosMock.history.get).toHaveLength(7));
  expect(axiosMock.history.get[6].params).toMatchObject({ ordering: '-updated_at', page: 1 });
  expect(axiosMock.history.post).toHaveLength(0);
  expect(axiosMock.history.patch).toHaveLength(0);
  expect(screen.queryByRole('button', { name: /Create|Edit|Delete|Archive|View As/ })).not.toBeInTheDocument();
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
  expect(screen.getByLabelText('Applicable course key')).toHaveAttribute('aria-invalid', 'true');
  await userEvent.clear(screen.getByLabelText('Applicable course key'));
  await userEvent.type(screen.getByLabelText('Applicable course key'), 'course-v1:other+course+run');
  await userEvent.tab();
  expect(await screen.findByRole('status')).toHaveTextContent('No apps match your filters.');
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(await screen.findByText('No LTI apps yet.')).toBeInTheDocument();
  expect(screen.getByLabelText('Applicable course key')).toHaveValue('');
  expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  expect(screen.queryByText(/not available on this site/)).not.toBeInTheDocument();
});

it('offers a way out of an out-of-range page instead of claiming an empty catalog', async () => {
  axiosMock.onGet(url()).reply(config =>
    config.params.page === 2
      ? [200, { count: 21, next: null, previous: 'previous', results: [] }]
      : [200, { count: 21, next: 'next', previous: null, results: Array.from({ length: 20 }, () => row) }]
  );
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('table');
  await userEvent.click(screen.getAllByRole('button', { name: /Page 2/ })[0]);
  expect(await screen.findByText('No apps match your filters.')).toBeInTheDocument();
  expect(screen.queryByText('No LTI apps yet.')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  const table = await screen.findByRole('table');
  expect(within(table).getAllByRole('row')).toHaveLength(21);
  expect(screen.queryByText('No apps match your filters.')).not.toBeInTheDocument();
});

it('truncates a long course context in grid view while keeping the full value available', async () => {
  const courseKey = 'course-v1:VeryLongOrganization+VeryLongCourse+VeryLongRunName';
  axiosMock.onGet(url()).reply(200, {
    count: 1,
    next: null,
    previous: null,
    results: [{ ...row, context: { type: 'course', key: courseKey } }],
  });
  render(
    <AdminWrapper>
      <CatalogPage />
    </AdminWrapper>,
  );
  await screen.findByRole('table');
  await userEvent.click(screen.getByRole('button', { name: 'Grid view' }));
  const context = await screen.findByTitle(`Course — ${courseKey}`);
  expect(context).toHaveClass('text-truncate');
  expect(context).toHaveTextContent(courseKey);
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
  expect(within(drawer).queryByRole('button', { name: /Edit|Archive|Deactivate/ })).not.toBeInTheDocument();
  await userEvent.click(within(drawer).getByRole('button', { name: 'Copy configuration ID' }));
  expect(writeText).toHaveBeenCalledWith(row.config_id);
  expect(await within(drawer).findByText('Configuration ID copied.')).toBeInTheDocument();
  writeText.mockRejectedValueOnce(new Error('Clipboard denied'));
  await userEvent.click(within(drawer).getByRole('button', { name: 'Copy configuration ID' }));
  expect(await within(drawer).findByText(/Could not copy the configuration ID/)).toBeInTheDocument();
  await userEvent.click(within(drawer).getByRole('button', { name: 'Close details' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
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

it.each([404, 403, 500, 'HTML'] as const)(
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
      : failure === 403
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
