import { ComponentType } from 'react';
import { Dropdown, Icon, IconButton, SearchField } from '@openedx/paragon';
import { FilterList, GridView, ListView } from '@openedx/paragon/icons';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CatalogPage, CatalogQuery, CatalogView } from './data/types';
import { CatalogFilterControls } from './useCatalogNavigation';
import messages from './messages';

type FilterOption = {
  value: string;
  label: string;
};

function FilterDropdown({ id, label, selected, options, onSelect, icon, size }: {
  id: string;
  label: string;
  selected: string;
  options: FilterOption[];
  onSelect: (value: string) => void;
  icon?: ComponentType;
  size?: 'sm';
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
  const contextOptions: FilterOption[] = [
    { value: '', label: intl.formatMessage(messages.allApps) },
    { value: 'course', label: intl.formatMessage(messages.courseLevel) },
    { value: 'organization', label: intl.formatMessage(messages.orgLevel) },
  ];
  const sortOptions: FilterOption[] = [
    { value: 'recent', label: intl.formatMessage(messages.recent) },
    { value: 'name', label: intl.formatMessage(messages.nameAsc) },
    { value: 'updated', label: intl.formatMessage(messages.updated) },
  ];
  const contextValue = query.contextType ?? '';
  const sortValue = query.ordering ?? 'recent';
  const shown = page?.results.length ?? 0;

  return (
    <>
      <div className="d-flex flex-wrap align-items-center mb-3" style={{ gap: '1rem 3rem' }}>
        <div className="d-flex flex-wrap align-items-center flex-grow-1" style={{ gap: '0.5rem' }}>
          <div ref={controls.searchFieldRef} style={{ flex: '0 1 245px', minWidth: '12rem' }}>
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
            onSelect={value => onChange({ contextType: (value || undefined) as CatalogQuery['contextType'] })}
          />
        </div>
        <div className="d-flex flex-wrap align-items-center justify-content-end ml-auto" style={{ gap: '0.5rem' }}>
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
            size="sm"
            onSelect={value => onChange({ ordering: value as CatalogQuery['ordering'] })}
          />
          <IconButton
            src={GridView}
            alt={intl.formatMessage(messages.grid)}
            aria-pressed={view === 'grid'}
            isActive={view === 'grid'}
            onClick={() => onViewChange('grid')}
          />
          <IconButton
            src={ListView}
            alt={intl.formatMessage(messages.list)}
            aria-pressed={view === 'list'}
            isActive={view === 'list'}
            onClick={() => onViewChange('list')}
          />
        </div>
      </div>
    </>
  );
};

export default CatalogFilters;
