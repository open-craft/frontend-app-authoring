import { ChangeEvent, ComponentType, KeyboardEvent } from 'react';
import { Dropdown, Form, Icon, IconButton, SearchField } from '@openedx/paragon';
import { FilterList, GridView, ListView } from '@openedx/paragon/icons';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CATALOG_PAGE_SIZE } from './data/api';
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
  courseKeyError?: string;
}

const CatalogFilters = ({
  controls,
  query,
  onChange,
  view,
  onViewChange,
  page,
  courseKeyError,
}: CatalogFiltersProps) => {
  const intl = useIntl();

  const contextOptions: FilterOption[] = [
    { value: '', label: intl.formatMessage(messages.allContexts) },
    { value: 'course', label: intl.formatMessage(messages.course) },
    { value: 'organization', label: intl.formatMessage(messages.organization) },
    { value: 'site', label: intl.formatMessage(messages.site) },
  ];
  const sortOptions: FilterOption[] = [
    { value: 'name', label: intl.formatMessage(messages.nameAsc) },
    { value: 'recent', label: intl.formatMessage(messages.recent) },
    { value: 'updated', label: intl.formatMessage(messages.updated) },
  ];
  const contextValue = query.contextType ?? '';
  const sortValue = query.ordering ?? 'name';
  const shown = page?.results.length ?? 0;
  const first = shown ? ((query.page ?? 1) - 1) * CATALOG_PAGE_SIZE + 1 : 0;
  const last = shown ? first + shown - 1 : 0;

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
            label={intl.formatMessage(messages.contextType)}
            selected={contextValue}
            options={contextOptions}
            icon={FilterList}
            onSelect={value => onChange({ contextType: (value || undefined) as CatalogQuery['contextType'] })}
          />
        </div>
        <div className="d-flex flex-wrap align-items-center justify-content-end ml-auto" style={{ gap: '0.5rem' }}>
          {!!page?.count && (
            <span className="text-muted small" role="status">
              {intl.formatMessage(messages.showingCount, { first, last, count: page.count })}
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
      <Form.Group
        controlId="lti-course-key"
        className="mb-3"
        isInvalid={!!courseKeyError}
        style={{ maxWidth: '24rem' }}
      >
        <Form.Label className="small">{intl.formatMessage(messages.courseKey)}</Form.Label>
        <Form.Control
          value={controls.courseKey}
          placeholder={intl.formatMessage(messages.courseKeyPlaceholder)}
          aria-invalid={!!courseKeyError}
          aria-describedby={courseKeyError ? 'lti-course-error' : 'lti-course-help'}
          onChange={(event: ChangeEvent<HTMLInputElement>) => controls.onCourseKeyChange(event.target.value)}
          onBlur={controls.onCourseKeyCommit}
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              controls.onCourseKeyCommit();
            }
          }}
        />
        {courseKeyError
          ? (
            <Form.Control.Feedback id="lti-course-error" type="invalid" role="alert">
              {courseKeyError}
            </Form.Control.Feedback>
          )
          : <Form.Text id="lti-course-help" className="small">{intl.formatMessage(messages.courseKeyHelp)}</Form.Text>}
      </Form.Group>
    </>
  );
};

export default CatalogFilters;
