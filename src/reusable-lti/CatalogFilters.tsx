import { ComponentType } from 'react';
import { Button, Dropdown, Icon, SearchField, Stack } from '@openedx/paragon';
import { FilterList, GridView, ImportExport, ListView } from '@openedx/paragon/icons';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CatalogPage, CatalogQuery, CatalogView } from './data/types';
import { CatalogFilterControls } from './useCatalogNavigation';
import messages from './messages';

type FilterOption<T extends string> = {
  value: T;
  label: string;
};

function FilterDropdown<T extends string>({ id, label, selected, options, onSelect, icon, size, disabled = false }: {
  id: string;
  label: string;
  selected: string;
  options: readonly FilterOption<T>[];
  onSelect: (value: T) => void;
  icon?: ComponentType;
  size?: 'sm';
  disabled?: boolean;
}) {
  const selectedLabel = options.find(option => option.value === selected)?.label ?? options[0].label;
  return (
    <Dropdown>
      <Dropdown.Toggle
        id={id}
        variant="outline-primary"
        size={size}
        className="d-inline-flex align-items-center"
        aria-label={`${label}: ${selectedLabel}`}
        disabled={disabled}
      >
        {icon && <Icon src={icon} className="mr-2" />}
        {selectedLabel}
      </Dropdown.Toggle>
      <Dropdown.Menu role="menu" aria-label={label}>
        {options.map(option => (
          <Dropdown.Item
            key={option.value}
            role="menuitemradio"
            aria-checked={option.value === selected}
            className={option.value === selected ? 'active' : undefined}
            onClick={() => onSelect(option.value)}
          >
            {option.label}
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  );
}

interface CatalogFiltersProps {
  controls: CatalogFilterControls;
  query: CatalogQuery;
  onChange: (patch: Partial<CatalogQuery>) => void;
  view: CatalogView;
  onViewChange: (view: CatalogView) => void;
  page?: CatalogPage;
}

const CatalogFilters = ({
  controls,
  query,
  onChange,
  view,
  onViewChange,
  page,
}: CatalogFiltersProps) => {
  const intl = useIntl();

  // Figma's level filter maps to the three backed context types; site remains reachable through All Apps.
  const contextOptions = [
    { value: '', label: intl.formatMessage(messages.allApps) },
    { value: 'course', label: intl.formatMessage(messages.courseLevel) },
    { value: 'organization', label: intl.formatMessage(messages.orgLevel) },
  ] as const;
  const statusOptions = [
    { value: '', label: intl.formatMessage(messages.allStatus) },
    { value: 'active', label: intl.formatMessage(messages.activeStatus) },
    { value: 'inactive', label: intl.formatMessage(messages.inactiveStatus) },
  ] as const;
  const sortOptions = [
    { value: 'recent', label: intl.formatMessage(messages.recent) },
    { value: 'name', label: intl.formatMessage(messages.nameAsc) },
    { value: 'updated', label: intl.formatMessage(messages.updated) },
  ] as const;
  const contextLocked = Boolean(query.courseKey);
  const contextValue = contextLocked ? 'course' : (query.contextType ?? '');
  const statusValue = query.status ?? '';
  const sortValue = query.ordering ?? 'recent';
  const shown = page?.results.length ?? 0;

  return (
    <>
      <Stack direction="horizontal" gap={3} className="flex-wrap align-items-center mb-3">
        <Stack direction="horizontal" gap={2} className="flex-wrap align-items-center flex-grow-1">
          <div ref={controls.searchFieldRef}>
            <SearchField
              className="w-100"
              label={<span className="sr-only">{intl.formatMessage(messages.search)}</span>}
              placeholder={intl.formatMessage(messages.searchPlaceholder)}
              value={controls.search}
              onChange={controls.onSearchChange}
              onSubmit={controls.onSearchSubmit}
              onClear={controls.onSearchClear}
            />
          </div>
          <FilterDropdown
            id="lti-context-filter"
            label={intl.formatMessage(messages.filterApps)}
            selected={contextValue}
            options={contextOptions}
            icon={FilterList}
            disabled={contextLocked}
            onSelect={value => onChange({ contextType: value || undefined })}
          />
          <FilterDropdown
            id="lti-status-filter"
            label={intl.formatMessage(messages.filterStatus)}
            selected={statusValue}
            options={statusOptions}
            icon={FilterList}
            onSelect={value => onChange({ status: value || undefined })}
          />
        </Stack>
        <Stack direction="horizontal" gap={2} className="flex-wrap align-items-center justify-content-end ml-auto">
          {!!page?.count && (
            <span className="text-muted small" role="status">
              {intl.formatMessage(messages.showingCount, { shown, count: page.count })}
            </span>
          )}
          <FilterDropdown
            id="lti-sort-filter"
            label={intl.formatMessage(messages.ordering)}
            selected={sortValue}
            options={sortOptions}
            icon={ImportExport}
            size="sm"
            onSelect={value => onChange({ ordering: value })}
          />
          <Button
            variant={view === 'grid' ? 'primary' : 'tertiary'}
            className="rounded-circle p-2"
            aria-label={intl.formatMessage(messages.grid)}
            aria-pressed={view === 'grid'}
            onClick={() => onViewChange('grid')}
          >
            <Icon src={GridView} />
          </Button>
          <Button
            variant={view === 'list' ? 'primary' : 'tertiary'}
            className="rounded-circle p-2"
            aria-label={intl.formatMessage(messages.list)}
            aria-pressed={view === 'list'}
            onClick={() => onViewChange('list')}
          >
            <Icon src={ListView} />
          </Button>
        </Stack>
      </Stack>
    </>
  );
};

export default CatalogFilters;
