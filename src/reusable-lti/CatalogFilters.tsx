import { ChangeEvent, KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, ButtonGroup, Dropdown, Form, Icon, SearchField } from '@openedx/paragon';
import { Check, GridView, ListView } from '@openedx/paragon/icons';
import { debounce } from 'lodash';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CATALOG_PAGE_SIZE } from './data/api';
import { CatalogPage, CatalogQuery, CatalogView } from './data/types';
import messages from './messages';

type FilterOption = {
  value: string;
  label: string;
};

function FilterDropdown({ id, label, selected, options, onSelect }: {
  id: string;
  label: string;
  selected: string;
  options: FilterOption[];
  onSelect: (value: string) => void;
}) {
  const selectedLabel = options.find(option => option.value === selected)?.label ?? options[0].label;
  return (
    <Dropdown className="mr-3 mb-2">
      <Dropdown.Toggle
        id={id}
        variant="outline-primary"
        aria-label={`${label}: ${selectedLabel}`}
      >
        {selectedLabel}
      </Dropdown.Toggle>
      <Dropdown.Menu>
        {options.map(option => (
          <Dropdown.Item key={option.value} role="menuitem" onClick={() => onSelect(option.value)}>
            <span className="d-flex align-items-center justify-content-between">
              {option.label}
              {option.value === selected && <Icon src={Check} size="sm" className="ml-2" />}
            </span>
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  );
}

export default function CatalogFilters({ query, onChange, view, onViewChange, page, courseKeyError }: {
  query: CatalogQuery;
  onChange: (patch: Partial<CatalogQuery>) => void;
  view: CatalogView;
  onViewChange: (view: CatalogView) => void;
  page?: CatalogPage;
  courseKeyError?: string;
}) {
  const intl = useIntl();
  const [searchInput, setSearchInput] = useState(query.search ?? '');
  const [courseKeyInput, setCourseKeyInput] = useState(query.courseKey ?? '');
  const appliedSearch = useRef(query.search ?? '');
  const appliedCourseKey = useRef(query.courseKey ?? '');

  useEffect(() => {
    appliedSearch.current = query.search ?? '';
  }, [query.search]);

  useEffect(() => {
    appliedCourseKey.current = query.courseKey ?? '';
  }, [query.courseKey]);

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

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    applySearch(value);
  };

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
      <div className="d-flex flex-wrap align-items-center mb-3">
        <div className="mr-3 mb-2" style={{ flex: '0 1 245px', minWidth: '200px' }}>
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
          onSelect={value => onChange({ contextType: (value || undefined) as CatalogQuery['contextType'] })}
        />
        {!!page?.count && (
          <span className="text-muted mr-3 mb-2" role="status">
            {intl.formatMessage(messages.showingCount, { first, last, count: page.count })}
          </span>
        )}
        <FilterDropdown
          id="lti-sort-filter"
          label={intl.formatMessage(messages.ordering)}
          selected={sortValue}
          options={sortOptions}
          onSelect={value => onChange({ ordering: value as CatalogQuery['ordering'] })}
        />
        <ButtonGroup className="ml-auto mb-2">
          <Button
            variant={view === 'list' ? 'primary' : 'outline-primary'}
            aria-pressed={view === 'list'}
            aria-label={intl.formatMessage(messages.list)}
            onClick={() => onViewChange('list')}
          >
            <Icon src={ListView} />
          </Button>
          <Button
            variant={view === 'grid' ? 'primary' : 'outline-primary'}
            aria-pressed={view === 'grid'}
            aria-label={intl.formatMessage(messages.grid)}
            onClick={() => onViewChange('grid')}
          >
            <Icon src={GridView} />
          </Button>
        </ButtonGroup>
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
          ? <Form.Control.Feedback id="lti-course-error" type="invalid">{courseKeyError}</Form.Control.Feedback>
          : <Form.Text id="lti-course-help" className="small">{intl.formatMessage(messages.courseKeyHelp)}</Form.Text>}
      </Form.Group>
    </>
  );
}
