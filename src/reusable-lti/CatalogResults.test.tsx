import { initializeMocks, render, screen, userEvent } from '@src/testUtils';
import CatalogResults from './CatalogResults';
import { CatalogRow } from './data/types';

const baseRow: CatalogRow = {
  configId: '1e770d62-84b7-450a-b9fa-5f7426a190c1',
  name: 'Shared tool',
  nameDuplicate: false,
  isActive: true,
  description: 'Shared tool description',
  version: 'lti_1p3',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-02-02T00:00:00Z',
  canManage: false,
  deepLinkingEnabled: false,
  agsMode: 'declarative',
  nrpsEnabled: false,
  context: { type: 'course', key: 'course-v1:Org+Course+Run' },
};

beforeEach(() => {
  initializeMocks();
});

it.each(['list', 'grid'] as const)('skips static card metadata when tabbing in %s view', async view => {
  render(
    <>
      <button type="button">Before results</button>
      <CatalogResults rows={[baseRow]} view={view} />
      <button type="button">After results</button>
    </>,
  );

  screen.getByRole('button', { name: 'Before results' }).focus();
  await userEvent.tab();
  expect(screen.getByRole('button', { name: 'After results' })).toHaveFocus();
});

it('shows the owner fallback in list and grid views and the site label in grid view', () => {
  const longName = 'A long LTI app name that wraps across multiple lines in the grid card header';
  const longNameRow: CatalogRow = { ...baseRow, name: longName };
  const siteRow: CatalogRow = { ...longNameRow, description: '', context: { type: 'site' } };
  const { rerender } = render(<CatalogResults rows={[baseRow]} view="list" />);

  expect(screen.getByRole('region', { name: 'App results' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Shared tool' })).toBeInTheDocument();
  expect(screen.getByText('Shared tool description')).toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Configured for course: Course' })).toHaveTextContent('Course');
  expect(screen.queryByText(/course-v1:/)).not.toBeInTheDocument();

  rerender(<CatalogResults rows={[longNameRow]} view="grid" />);

  expect(screen.getByRole('heading', { name: longName })).toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Configured for course: Course' })).toHaveTextContent('Course');
  expect(screen.getByText('Shared tool description')).toBeInTheDocument();
  expect(screen.queryByText(/course-v1:/)).not.toBeInTheDocument();

  rerender(<CatalogResults rows={[siteRow]} view="grid" />);
  expect(screen.getByRole('group', { name: 'Configured for the whole site: Learning Site' }))
    .toHaveTextContent('Site');
  expect(screen.queryByText('Shared tool description')).not.toBeInTheDocument();
});

it('uses the optional context name as the owner label in list and grid views', async () => {
  const shortRow: CatalogRow = {
    ...baseRow,
    description: '   ',
    context: { type: 'course', key: 'course-v1:Org+Course+Run', name: '  Introductory Courses  ' },
  };
  const longRow: CatalogRow = {
    ...baseRow,
    configId: '2e770d62-84b7-450a-b9fa-5f7426a190c2',
    context: { type: 'course', key: 'course-v1:Org+Course+Run', name: '  Chemistry Fundamentals  ' },
  };

  const { rerender } = render(<CatalogResults rows={[shortRow, longRow]} view="list" />);
  const shortOwner = screen.getByRole('group', { name: 'Configured for course: Introductory Courses' });
  expect(shortOwner).toHaveTextContent('Introductory Courses');
  const longOwner = screen.getByRole('group', { name: 'Configured for course: Chemistry Fundamentals' });
  expect(longOwner).toHaveTextContent('Chemistry Fundamenta…');
  expect(screen.getAllByText('Shared tool description')).toHaveLength(1);
  expect(screen.queryByText('Course')).not.toBeInTheDocument();

  await userEvent.hover(longOwner);
  expect(await screen.findByRole('tooltip')).toHaveTextContent('Configured for course: Chemistry Fundamentals');

  rerender(<CatalogResults rows={[longRow]} view="grid" />);
  const gridOwner = screen.getByRole('group', { name: 'Configured for course: Chemistry Fundamentals' });
  expect(gridOwner).toHaveTextContent('Chemistry Fundamentals');
});

it('shows created dates and hides non-duplicate IDs and legacy fields in list and grid views', () => {
  const { rerender } = render(<CatalogResults rows={[baseRow]} view="list" />);

  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.queryByRole('columnheader')).not.toBeInTheDocument();
  expect(screen.queryByText('Name')).not.toBeInTheDocument();
  expect(screen.queryByText('Context')).not.toBeInTheDocument();
  expect(screen.queryByText('Version and access')).not.toBeInTheDocument();
  expect(screen.queryByText('Dates')).not.toBeInTheDocument();
  expect(screen.queryByText('(1e770d62)')).not.toBeInTheDocument();
  expect(screen.queryByText(/LTI 1\./)).not.toBeInTheDocument();
  expect(screen.queryByText(/Read only|Can manage/)).not.toBeInTheDocument();
  const createdDate = screen.getByRole('group', { name: 'Created on' });
  expect(createdDate).toHaveTextContent('1/1/2026');
  expect(screen.queryByText(/Created:/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Updated:/)).not.toBeInTheDocument();
  expect(screen.queryByText(/2\/2\/2026/)).not.toBeInTheDocument();

  rerender(<CatalogResults rows={[baseRow]} view="grid" />);

  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.queryByText(/LTI 1\./)).not.toBeInTheDocument();
  expect(screen.queryByText(/Read only|Can manage/)).not.toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Created on' })).toHaveTextContent('1/1/2026');
  expect(screen.queryByText(/Updated:/)).not.toBeInTheDocument();
});

it('shows the short ID for every duplicate-named configuration in list and grid views', () => {
  const duplicateRows: CatalogRow[] = [
    { ...baseRow, configId: '1e770d62-84b7-450a-b9fa-5f7426a190c1', name: 'Shared tool', nameDuplicate: true },
    { ...baseRow, configId: '2e770d62-84b7-450a-b9fa-5f7426a190c1', name: 'Shared tool', nameDuplicate: true },
  ];
  const { rerender } = render(<CatalogResults rows={duplicateRows} view="list" />);

  expect(screen.getByText('(1e770d62)')).toBeInTheDocument();
  expect(screen.getByText('(2e770d62)')).toBeInTheDocument();

  rerender(<CatalogResults rows={duplicateRows} view="grid" />);
  expect(screen.getByText('(1e770d62)')).toBeInTheDocument();
  expect(screen.getByText('(2e770d62)')).toBeInTheDocument();
});

it('keeps the short ID for missing or blank names even when the name is not duplicated', () => {
  const { rerender } = render(
    <CatalogResults rows={[{ ...baseRow, name: null, nameDuplicate: false }]} view="list" />,
  );

  expect(screen.getByRole('heading', { name: 'Unnamed configuration' })).toBeInTheDocument();
  expect(screen.getByText('(1e770d62)')).toBeInTheDocument();

  rerender(
    <CatalogResults rows={[{ ...baseRow, name: '   ', nameDuplicate: false }]} view="grid" />,
  );
  expect(screen.getByRole('heading', { name: 'Unnamed configuration' })).toBeInTheDocument();
  expect(screen.getByText('(1e770d62)')).toBeInTheDocument();
});

it('shows one Inactive label instead of the created date for inactive apps in list and grid views', () => {
  const inactiveRow: CatalogRow = {
    ...baseRow,
    configId: '2e770d62-84b7-450a-b9fa-5f7426a190c2',
    name: 'Inactive tool',
    isActive: false,
  };
  const { rerender } = render(<CatalogResults rows={[baseRow, inactiveRow]} view="list" />);

  expect(screen.getAllByText('Inactive')).toHaveLength(1);
  const createdDate = screen.getByRole('group', { name: 'Created on' });
  expect(createdDate).toHaveTextContent('1/1/2026');

  rerender(<CatalogResults rows={[baseRow, inactiveRow]} view="grid" />);

  expect(screen.getAllByText('Inactive')).toHaveLength(1);
  expect(screen.getByRole('group', { name: 'Created on' })).toHaveTextContent('1/1/2026');
});
