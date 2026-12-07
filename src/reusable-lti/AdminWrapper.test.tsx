import { getConfig, setConfig } from '@edx/frontend-platform';
import { initializeMocks, render, screen, userEvent, waitFor } from '@src/testUtils';
import AdminWrapper from './AdminWrapper';
import CatalogEntry from './CatalogEntry';
import { getReusableConfigurationsUrl } from './data/api';

jest.mock('@src/header', () => ({
  __esModule: true,
  default: ({ isHiddenMainMenu }: { isHiddenMainMenu: boolean; }) => (
    <header>{isHiddenMainMenu ? 'Top-level Studio header' : 'Course header'}</header>
  ),
}));
jest.mock('@edx/frontend-component-footer', () => ({ StudioFooterSlot: () => <footer>Studio footer</footer> }));

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
beforeEach(() => {
  ({ axiosMock } = initializeMocks());
  setConfig({ ...getConfig(), ENABLE_REUSABLE_LTI_CONFIGURATIONS: 'true' });
});

it.each([
  [404, 'not available on this site'],
  [401, 'do not have access'],
  [403, 'do not have access'],
])('shows honest direct-URL copy for %s without an entry or catalog', async (status, copy) => {
  axiosMock.onGet(getReusableConfigurationsUrl()).reply(status);
  render(
    <>
      <CatalogEntry />
      <AdminWrapper>
        <p>Catalog content</p>
      </AdminWrapper>
    </>,
  );
  expect(await screen.findByText(new RegExp(String(copy)))).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Reusable LTI configurations' })).not.toBeInTheDocument();
  expect(screen.queryByText('Catalog content')).not.toBeInTheDocument();
  expect(screen.getByText('Top-level Studio header')).toBeInTheDocument();
  expect(screen.getByText('Studio footer')).toBeInTheDocument();
  expect(axiosMock.history.get).toHaveLength(1);
});

it('renders a disabled entry and retry after a transient failure, then shares the recovered catalog', async () => {
  axiosMock.onGet(getReusableConfigurationsUrl()).replyOnce(500)
    .onGet(getReusableConfigurationsUrl()).reply(200, { count: 0, next: null, previous: null, results: [] });
  render(
    <>
      <CatalogEntry />
      <AdminWrapper>
        <p>Catalog content</p>
      </AdminWrapper>
    </>,
  );
  expect(await screen.findByRole('button', { name: /temporarily unavailable/ })).toBeDisabled();
  await userEvent.click(screen.getAllByRole('button', { name: 'Retry' })[0]);
  expect(await screen.findByText('Catalog content')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Reusable LTI configurations' })).toHaveAttribute(
    'href',
    '/lti/configurations',
  );
  await waitFor(() => expect(axiosMock.history.get).toHaveLength(2));
});

it('does not probe the CMS or offer an entry when the rollout flag is off', () => {
  setConfig({ ...getConfig(), ENABLE_REUSABLE_LTI_CONFIGURATIONS: 'false' });
  render(<CatalogEntry />);
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
  expect(axiosMock.history.get).toHaveLength(0);
});
