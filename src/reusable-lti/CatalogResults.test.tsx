import { initializeMocks, render, screen } from '@src/testUtils';
import CatalogResults from './CatalogResults';
import { CatalogRow } from './data/types';

const baseRow: CatalogRow = {
  configId: '1e770d62-84b7-450a-b9fa-5f7426a190c1',
  name: 'Shared tool',
  version: 'lti_1p3',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  canManage: false,
  deepLinkingEnabled: false,
  agsMode: 'declarative',
  nrpsEnabled: false,
  context: { type: 'course', key: 'course-v1:Org+Course+Run' },
};

beforeEach(() => {
  initializeMocks();
});

it('shows the app icon tile and a generic owner fallback without the raw course key in list view', () => {
  const { container } = render(<CatalogResults rows={[baseRow]} view="list" />);

  expect(screen.getByRole('region', { name: 'App results' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Shared tool' })).toBeInTheDocument();
  expect(screen.getByTitle('Course')).toHaveTextContent('Course');
  expect(screen.queryByText(/course-v1:/)).not.toBeInTheDocument();
  expect(container.querySelectorAll('.pgn__hstack svg')).toHaveLength(1);
});

it('uses the optional context name as the owner label in list and grid views', () => {
  const row: CatalogRow = {
    ...baseRow,
    context: { type: 'course', key: 'course-v1:Org+Course+Run', name: '  Introductory Course  ' },
  };

  const { container, rerender } = render(<CatalogResults rows={[row]} view="list" />);
  expect(screen.getByTitle('Introductory Course')).toHaveTextContent('Introductory Course');
  expect(screen.queryByText('Course')).not.toBeInTheDocument();

  rerender(<CatalogResults rows={[row]} view="grid" />);
  expect(screen.getByTitle('Introductory Course')).toHaveTextContent('Introductory Course');
  expect(container.querySelectorAll('.pgn__hstack svg')).toHaveLength(1);
});

it('shows the app icon tile and owner fallback in grid view', () => {
  const { container } = render(<CatalogResults rows={[baseRow]} view="grid" />);

  expect(screen.getByTitle('Course')).toHaveTextContent('Course');
  expect(screen.queryByText(/course-v1:/)).not.toBeInTheDocument();
  expect(container.querySelectorAll('.pgn__hstack svg')).toHaveLength(1);
});

it('renders list view as responsive cards without data table headers', () => {
  const { container } = render(<CatalogResults rows={[baseRow]} view="list" />);

  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.queryByRole('columnheader')).not.toBeInTheDocument();
  expect(screen.queryByText('Name')).not.toBeInTheDocument();
  expect(screen.queryByText('Context')).not.toBeInTheDocument();
  expect(screen.queryByText('Version and access')).not.toBeInTheDocument();
  expect(screen.queryByText('Dates')).not.toBeInTheDocument();
  expect(container.querySelector('.pgn__card-grid .col-12')).toBeInTheDocument();
  expect(container.querySelector('.col-sm-6')).not.toBeInTheDocument();
  expect(container.querySelector('.pgn__vstack')).toHaveClass('flex-column', 'flex-lg-row');
  expect(screen.getByText('(1e770d62)')).toBeInTheDocument();
  expect(screen.getByText('LTI 1.3')).toBeInTheDocument();
  expect(screen.getByText('Read only')).toBeInTheDocument();
  expect(screen.getByText(/Updated:/)).toBeInTheDocument();
  expect(screen.getByText(/Created:/)).toBeInTheDocument();
});

it('keeps the responsive card grid for grid view', () => {
  const { container } = render(<CatalogResults rows={[baseRow]} view="grid" />);

  const cardItem = container.querySelector('.pgn__card-grid > .row > div');
  expect(cardItem).toHaveClass('col-12', 'col-sm-6', 'col-md-4', 'col-lg-3');
  expect(container.querySelector('.pgn__card-header')).toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});
