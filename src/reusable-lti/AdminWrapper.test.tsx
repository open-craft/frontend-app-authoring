import { getConfig, setConfig } from '@edx/frontend-platform';
import { initializeMocks, render, screen, userEvent, within } from '@src/testUtils';
import AdminWrapper from './AdminWrapper';
import CatalogEntry from './CatalogEntry';
import CatalogPage from './CatalogPage';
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

it('renders the top-level Studio chrome around its children', () => {
  render(
    <AdminWrapper>
      <p>Catalog content</p>
    </AdminWrapper>,
  );
  expect(screen.getByText('Top-level Studio header')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'LTI Apps', level: 1 })).toBeInTheDocument();
  expect(screen.getByText('Catalog content')).toBeInTheDocument();
  expect(screen.getByText('Studio footer')).toBeInTheDocument();
  expect(axiosMock.history.get).toHaveLength(0);
});

it('recovers the entry and the page from one shared transient failure', async () => {
  axiosMock.onGet(getReusableConfigurationsUrl()).replyOnce(500)
    .onGet(getReusableConfigurationsUrl()).reply(200, { count: 0, next: null, previous: null, results: [] });
  render(
    <>
      <CatalogEntry />
      <AdminWrapper>
        <CatalogPage />
      </AdminWrapper>
    </>,
  );
  expect(await screen.findByRole('button', { name: /temporarily unavailable/ })).toBeDisabled();
  expect(await screen.findByText(/Configurations could not be loaded/)).toBeInTheDocument();
  await userEvent.click(within(screen.getByRole('main')).getByRole('button', { name: 'Retry' }));
  expect(await screen.findByRole('link', { name: 'LTI Apps' })).toHaveAttribute('href', '/lti/configurations');
  expect(await screen.findByText('No LTI apps yet.')).toBeInTheDocument();
  expect(axiosMock.history.get).toHaveLength(2);
});

it('does not probe the CMS or offer an entry when the rollout flag is off', () => {
  setConfig({ ...getConfig(), ENABLE_REUSABLE_LTI_CONFIGURATIONS: 'false' });
  render(<CatalogEntry />);
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
  expect(axiosMock.history.get).toHaveLength(0);
});
