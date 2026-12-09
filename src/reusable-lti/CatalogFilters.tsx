import {
  ChangeEvent,
  ComponentType,
  forwardRef,
  KeyboardEvent,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Dropdown, Form, Icon, IconButton, SearchField } from '@openedx/paragon';
import { FilterList, GridView, ListView } from '@openedx/paragon/icons';
import { debounce } from 'lodash';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CATALOG_PAGE_SIZE } from './data/api';
import { CatalogPage, CatalogQuery, CatalogView } from './data/types';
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

export interface CatalogFiltersHandle {
  resetAndFocusSearch: () => void;
}

interface CatalogFiltersProps {
  query: CatalogQuery;
  onChange: (patch: Partial<CatalogQuery>) => void;
  view: CatalogView;
  onViewChange: (view: CatalogView) => void;
  page?: CatalogPage;
  courseKeyError?: string;
}

const CatalogFilters = forwardRef<CatalogFiltersHandle, CatalogFiltersProps>(function CatalogFilters({
  query,
  onChange,
  view,
  onViewChange,
  page,
  courseKeyError,
}, ref) {
  const intl = useIntl();
  const [searchInput, setSearchInput] = useState(query.search ?? '');
  const [courseKeyInput, setCourseKeyInput] = useState(query.courseKey ?? '');
  const appliedSearch = useRef(query.search ?? '');
  const appliedCourseKey = useRef(query.courseKey ?? '');
  const searchFieldRef = useRef<HTMLDivElement>(null);

  const commitSearch = useCallback((value: string) => {
    const search = value.trim();
    if (search !== appliedSearch.current) {
      appliedSearch.current = search;
      onChange({ search: search || undefined });
    }
  }, [onChange]);

  const applySearch = useMemo(() => debounce(commitSearch, 400), [commitSearch]);
  useEffect(() => () => applySearch.cancel(), [applySearch]);

  const commitCourseKey = useCallback(() => {
    const courseKey = courseKeyInput.trim();
    if (courseKey !== appliedCourseKey.current) {
      appliedCourseKey.current = courseKey;
      onChange({ courseKey: courseKey || undefined });
    }
  }, [courseKeyInput, onChange]);

  const resetAndFocusSearch = useCallback(() => {
    applySearch.cancel();
    appliedSearch.current = '';
    appliedCourseKey.current = '';
    setSearchInput('');
    setCourseKeyInput('');
    searchFieldRef.current?.querySelector<HTMLInputElement>('input')?.focus();
  }, [applySearch]);

  useImperativeHandle(ref, () => ({ resetAndFocusSearch }), [resetAndFocusSearch]);

  const handleSearchChange = useCallback((value: string) => {
    setSearchInput(value);
    applySearch(value);
  }, [applySearch]);

  const handleSearchSubmit = (value: string) => {
    applySearch.cancel();
    commitSearch(value);
  };

  const handleSearchClear = () => {
    applySearch.cancel();
    setSearchInput('');
    if (appliedSearch.current) {
      appliedSearch.current = '';
      onChange({ search: undefined });
    }
  };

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
          <div ref={searchFieldRef} style={{ flex: '0 1 245px', minWidth: '12rem' }}>
            <SearchField
              className="w-100"
              label={<span className="sr-only">{intl.formatMessage(messages.search)}</span>}
              placeholder={intl.formatMessage(messages.searchPlaceholder)}
              value={searchInput}
              onChange={handleSearchChange}
              onSubmit={handleSearchSubmit}
              onClear={handleSearchClear}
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
          value={courseKeyInput}
          placeholder={intl.formatMessage(messages.courseKeyPlaceholder)}
          aria-invalid={!!courseKeyError}
          aria-describedby={courseKeyError ? 'lti-course-error' : 'lti-course-help'}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setCourseKeyInput(event.target.value)}
          onBlur={commitCourseKey}
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commitCourseKey();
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
});

export default CatalogFilters;
