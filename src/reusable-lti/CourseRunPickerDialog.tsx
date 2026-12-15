import { useMemo, useState } from 'react';
import {
  Card,
  Dropdown,
  Icon,
  IconButton,
  ModalDialog,
  SearchField,
  Stack,
} from '@openedx/paragon';
import {
  Check,
  Close,
  CloseFullscreen,
  OpenInFull,
} from '@openedx/paragon/icons';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CourseRunScopeOption } from './data/types';
import {
  CourseRunFilter,
  CourseRunSort,
  matchesCourseRun,
  matchesCourseRunFilter,
  sortCourseRuns,
} from './scopeOptions';
import messages from './messages';

type ToolbarOption<T extends string> = {
  value: T;
  label: string;
};

function ToolbarDropdown<T extends string>({ id, label, selected, options, onSelect }: {
  id: string;
  label: string;
  selected: T;
  options: ToolbarOption<T>[];
  onSelect: (value: T) => void;
}) {
  const selectedLabel = options.find(option => option.value === selected)?.label ?? options[0].label;
  return (
    <Dropdown>
      <Dropdown.Toggle
        id={id}
        variant="outline-primary"
        size="sm"
        aria-label={`${label}: ${selectedLabel}`}
      >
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
            <span>{option.label}</span>
            {option.value === selected && <Icon src={Check} size="sm" className="ml-2" />}
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  );
}

export default function CourseRunPickerDialog({ isOpen, runs, selectedValue, onSelect, onClose }: {
  isOpen: boolean;
  runs: CourseRunScopeOption[];
  selectedValue?: string;
  onSelect: (run: CourseRunScopeOption) => void;
  onClose: () => void;
}) {
  const intl = useIntl();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CourseRunFilter>('active');
  const [sort, setSort] = useState<CourseRunSort>('az');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const close = () => {
    setSearch('');
    setFilter('active');
    setSort('az');
    setIsFullscreen(false);
    onClose();
  };
  const visibleRuns = useMemo(() =>
    sortCourseRuns(
      runs
        .filter(run => matchesCourseRunFilter(run, filter) && matchesCourseRun(run, search)),
      sort,
    ), [runs, filter, search, sort]);

  const filterOptions: ToolbarOption<CourseRunFilter>[] = [
    { value: 'active', label: intl.formatMessage(messages.activeRuns) },
    { value: 'archived', label: intl.formatMessage(messages.archivedRuns) },
  ];
  const sortOptions: ToolbarOption<CourseRunSort>[] = [
    { value: 'az', label: intl.formatMessage(messages.sortNameAsc) },
    { value: 'za', label: intl.formatMessage(messages.sortNameDesc) },
    { value: 'newest', label: intl.formatMessage(messages.sortNewest) },
    { value: 'oldest', label: intl.formatMessage(messages.sortOldest) },
  ];

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={close}
      title={intl.formatMessage(messages.selectCourseRunDialogTitle)}
      size={isFullscreen ? 'fullscreen' : 'lg'}
      hasCloseButton={false}
      isFullscreenScroll={false}
      isOverflowVisible={false}
    >
      <ModalDialog.Header className="d-flex flex-row align-items-center">
        <ModalDialog.Title>{intl.formatMessage(messages.selectCourseRunDialogTitle)}</ModalDialog.Title>
        <div className="ml-auto d-flex align-items-center">
          <IconButton
            src={isFullscreen ? CloseFullscreen : OpenInFull}
            alt={intl.formatMessage(messages.toggleFullscreen)}
            aria-pressed={isFullscreen}
            onClick={() => setIsFullscreen(previous => !previous)}
          />
          <IconButton
            src={Close}
            alt={intl.formatMessage(messages.closeDialog)}
            onClick={close}
          />
        </div>
      </ModalDialog.Header>
      <ModalDialog.Body>
        <Stack direction="vertical" gap={3}>
          <Stack direction="horizontal" gap={2} className="flex-wrap align-items-center">
            <div className="flex-grow-1">
              <SearchField
                className="w-100"
                label={<span className="sr-only">{intl.formatMessage(messages.searchCourseRuns)}</span>}
                placeholder={intl.formatMessage(messages.searchCourseRuns)}
                value={search}
                onChange={setSearch}
                onSubmit={() => {}}
                onClear={() => setSearch('')}
              />
            </div>
            <ToolbarDropdown<CourseRunFilter>
              id="lti-run-filter"
              label={intl.formatMessage(messages.filterCourseRuns)}
              selected={filter}
              options={filterOptions}
              onSelect={setFilter}
            />
            <ToolbarDropdown<CourseRunSort>
              id="lti-run-sort"
              label={intl.formatMessage(messages.sortCourseRuns)}
              selected={sort}
              options={sortOptions}
              onSelect={setSort}
            />
            <span className="text-muted small ml-auto" aria-live="polite">
              {intl.formatMessage(messages.courseRunCount, { count: visibleRuns.length })}
            </span>
          </Stack>
          <Stack direction="vertical" gap={3}>
            {visibleRuns.map(run => (
              <Card
                key={run.value}
                as="button"
                type="button"
                isClickable
                aria-pressed={run.value === selectedValue}
                className={run.value === selectedValue ? 'w-100 text-left border-primary' : 'w-100 text-left'}
                onClick={() => {
                  onSelect(run);
                  close();
                }}
              >
                <Card.Body>
                  <div className="h4 mb-0">{run.label}</div>
                  <div className="small text-muted">
                    {run.org} / {run.course} / {run.run}
                  </div>
                </Card.Body>
              </Card>
            ))}
            {visibleRuns.length === 0 && (
              <p className="text-muted my-3" role="status">
                {intl.formatMessage(messages.noMatchingCourseRuns)}
              </p>
            )}
          </Stack>
        </Stack>
      </ModalDialog.Body>
      <ModalDialog.Footer className="justify-content-end">
        <ModalDialog.CloseButton variant="tertiary" onClick={close}>
          {intl.formatMessage(messages.cancel)}
        </ModalDialog.CloseButton>
      </ModalDialog.Footer>
    </ModalDialog>
  );
}
