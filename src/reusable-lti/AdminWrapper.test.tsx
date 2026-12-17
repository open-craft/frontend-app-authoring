import { initializeMocks, render, screen } from '@src/testUtils';
import AdminWrapper from './AdminWrapper';

jest.mock('@src/header', () => ({
  __esModule: true,
  default: ({ isHiddenMainMenu }: { isHiddenMainMenu?: boolean; }) => (
    <header>{isHiddenMainMenu ? 'Top-level Studio header' : 'Course header'}</header>
  ),
}));
jest.mock('@edx/frontend-component-footer', () => ({ StudioFooterSlot: () => <footer>Studio footer</footer> }));

beforeEach(() => {
  initializeMocks();
});

it('renders the top-level Studio chrome', () => {
  render(
    <AdminWrapper>
      <p>Catalog content</p>
    </AdminWrapper>,
  );

  expect(screen.getByText('Top-level Studio header')).toBeInTheDocument();
  expect(screen.getByText('Catalog content')).toBeInTheDocument();
  expect(screen.getByText('Studio footer')).toBeInTheDocument();
});
