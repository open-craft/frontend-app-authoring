import { ReactNode, useEffect, useRef, useState } from 'react';
import { Breadcrumb, Button, Dropdown, Menu, SearchField } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { usePickerCourses } from './data/apiHooks';
import { CatalogScope, CourseRunScopeOption } from './data/types';
import CourseRunPickerDialog from './CourseRunPickerDialog';
import messages from './messages';

const SEARCH_DEBOUNCE_MS = 300;

function ScopeOptionsStatus({ isPending, isError, onRetry }: {
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  const intl = useIntl();
  if (isPending) {
    return <Dropdown.Item disabled>{intl.formatMessage(messages.loadingScopeOptions)}</Dropdown.Item>;
  }
  if (!isError) {
    return null;
  }
  return (
    <div className="px-2 py-1 small">
      <p className="mb-1 text-danger">{intl.formatMessage(messages.scopeOptionsError)}</p>
      <Button size="sm" variant="link" className="p-0" onClick={onRetry}>
        {intl.formatMessage(messages.retry)}
      </Button>
    </div>
  );
}

function OrganizationScopePicker({ orgs, selected, isPending, isError, onRetry, onChange }: {
  orgs: string[];
  selected?: string;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  onChange: (org: string | null) => void;
}) {
  const intl = useIntl();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isLoaded = !isPending && !isError;

  const choose = (org: string | null) => {
    triggerRef.current?.focus();
    onChange(org);
  };

  if (isLoaded && orgs.length <= 1) {
    return (
      <span className="d-inline-block text-primary">
        {orgs[0] ?? intl.formatMessage(messages.allOrganizations)}
      </span>
    );
  }

  return (
    <Dropdown>
      <Dropdown.Toggle
        ref={triggerRef}
        id="lti-organization-scope-picker"
        variant="link"
        className="p-0 align-baseline text-primary-700 mr-2"
        aria-label={intl.formatMessage(messages.organizationScope)}
      >
        {selected ?? intl.formatMessage(messages.allOrganizations)}
      </Dropdown.Toggle>
      <Dropdown.Menu className="p-2">
        <Menu
          role="menu"
          aria-label={intl.formatMessage(messages.organizationScope)}
          className="bg-transparent shadow-none p-0"
        >
          <ScopeOptionsStatus isPending={isPending} isError={isError} onRetry={onRetry} />
          {isLoaded && (
            <>
              <Dropdown.Item
                role="menuitemradio"
                aria-checked={!selected}
                className={!selected ? 'active' : undefined}
                onClick={() => choose(null)}
              >
                {intl.formatMessage(messages.allOrganizations)}
              </Dropdown.Item>
              {orgs.map(org => (
                <Dropdown.Item
                  key={org}
                  role="menuitemradio"
                  aria-checked={selected === org}
                  className={selected === org ? 'active' : undefined}
                  onClick={() => choose(org)}
                >
                  {org}
                </Dropdown.Item>
              ))}
            </>
          )}
        </Menu>
      </Dropdown.Menu>
    </Dropdown>
  );
}

function CourseRunScopePicker(
  { orgs, selectedOrg, selectedRun, onSelectRun, onSelectAll, onBrowseAll }: {
    orgs: string[];
    selectedOrg?: string;
    selectedRun?: CourseRunScopeOption;
    onSelectRun: (run: CourseRunScopeOption) => void;
    onSelectAll: () => void;
    onBrowseAll: () => void;
  },
) {
  const intl = useIntl();
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const query = usePickerCourses(
    { org: selectedOrg, search: appliedSearch || undefined, ordering: 'display_name' },
    { enabled: isOpen },
  );
  const runs = query.data?.courses ?? [];
  const isLoaded = Boolean(query.data) && !query.isError;

  useEffect(() => {
    const timeout = setTimeout(() => setAppliedSearch(search.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [search]);

  if (isLoaded && !appliedSearch && orgs.length <= 1 && (query.data?.count ?? 0) <= 1) {
    return (
      <span
        className="d-inline-block text-primary"
        aria-current={selectedRun ? 'page' : undefined}
      >
        {runs[0]?.label ?? intl.formatMessage(messages.noCourseRuns)}
      </span>
    );
  }

  const focusTrigger = () => triggerRef.current?.focus();
  const handleToggle = (isNowOpen: boolean) => {
    setIsOpen(isNowOpen);
    if (isNowOpen) {
      setSearch('');
      setAppliedSearch('');
    }
  };

  return (
    <Dropdown onToggle={handleToggle}>
      <Dropdown.Toggle
        ref={triggerRef}
        id="lti-course-run-scope-picker"
        variant="link"
        className="p-0 align-baseline text-primary-700"
        aria-label={intl.formatMessage(messages.courseRunScope)}
        aria-current={selectedRun ? 'page' : undefined}
      >
        {selectedRun?.label ?? intl.formatMessage(messages.allCourseRuns)}
      </Dropdown.Toggle>
      <Dropdown.Menu className="p-2">
        <div className="mb-2">
          <SearchField
            className="w-100"
            label={<span className="sr-only">{intl.formatMessage(messages.searchCourseRuns)}</span>}
            placeholder={intl.formatMessage(messages.searchCourseRuns)}
            value={search}
            onChange={setSearch}
            onSubmit={() => setAppliedSearch(search.trim())}
            onClear={() => setSearch('')}
          />
        </div>
        <Menu
          role="menu"
          aria-label={intl.formatMessage(messages.courseRunScope)}
          className="bg-transparent shadow-none p-0"
        >
          <ScopeOptionsStatus
            isPending={query.isPending && !query.data}
            isError={query.isError}
            onRetry={() => void query.refetch()}
          />
          {isLoaded && (
            <>
              {!search.trim() && (
                <Dropdown.Item
                  role="menuitemradio"
                  aria-checked={!selectedRun}
                  className={!selectedRun ? 'active' : undefined}
                  onClick={() => {
                    focusTrigger();
                    onSelectAll();
                  }}
                >
                  {intl.formatMessage(messages.allCourseRuns)}
                </Dropdown.Item>
              )}
              {runs.map(run => (
                <Dropdown.Item
                  key={run.value}
                  role="menuitemradio"
                  aria-checked={selectedRun?.value === run.value}
                  className={selectedRun?.value === run.value ? 'active' : undefined}
                  onClick={() => {
                    setIsOpen(false);
                    focusTrigger();
                    onSelectRun(run);
                  }}
                >
                  {run.label}
                </Dropdown.Item>
              ))}
              {runs.length === 0 && (
                <div className="px-3 py-1 small text-muted" role="status">
                  {intl.formatMessage(messages.noMatchingCourseRuns)}
                </div>
              )}
            </>
          )}
        </Menu>
        <Dropdown.Divider />
        <Dropdown.Item role="menuitem" onClick={onBrowseAll}>
          {intl.formatMessage(messages.browseAllCourseRuns)}
        </Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
  );
}

type ScopeBreadcrumbItemProps = {
  className?: string;
  children?: ReactNode;
  content?: ReactNode;
};

function ScopeBreadcrumbItem({ className, children, content }: ScopeBreadcrumbItemProps) {
  return <div className={className}>{content ?? children}</div>;
}

export default function CatalogScopeBreadcrumb({
  scope,
  onChangeScope,
  orgs,
  orgsPending,
  orgsError,
  onRetryOrgs,
}: {
  scope: CatalogScope;
  onChangeScope: (scope: CatalogScope) => void;
  orgs: string[];
  orgsPending: boolean;
  orgsError: boolean;
  onRetryOrgs: () => void;
}) {
  const intl = useIntl();
  const [isBrowseOpen, setIsBrowseOpen] = useState(false);
  const selectedOrg = scope.kind === 'learning-site' ? undefined : scope.organization.value;
  const selectedRun = scope.kind === 'course-run' ? scope.courseRun : undefined;
  const learningSiteLabel = intl.formatMessage(messages.learningSite);

  const selectRun = (run: CourseRunScopeOption) => {
    onChangeScope({
      kind: 'course-run',
      organization: { value: run.org, label: run.org },
      courseRun: run,
    });
  };
  const selectOrganization = (org: string | null) => {
    onChangeScope(
      org
        ? { kind: 'organization', organization: { value: org, label: org } }
        : { kind: 'learning-site' },
    );
  };
  const selectAllCourseRuns = () => {
    onChangeScope(
      scope.kind === 'learning-site'
        ? { kind: 'learning-site' }
        : { kind: 'organization', organization: scope.organization },
    );
  };

  const breadcrumbLinks = [
    {
      // Breadcrumb keys its items by label; stable labels keep the pickers mounted so focus returns to their triggers.
      label: 'learning-site',
      content: (
        <Button
          variant="link"
          className="p-0 align-baseline text-primary-700 mr-2"
          aria-current={scope.kind === 'learning-site' ? 'page' : undefined}
          onClick={() => onChangeScope({ kind: 'learning-site' })}
        >
          {learningSiteLabel}
        </Button>
      ),
    },
    {
      label: 'organization',
      content: (
        <OrganizationScopePicker
          orgs={orgs}
          selected={selectedOrg}
          isPending={orgsPending}
          isError={orgsError}
          onRetry={onRetryOrgs}
          onChange={selectOrganization}
        />
      ),
    },
    {
      label: 'course-run',
      content: (
        <CourseRunScopePicker
          orgs={orgs}
          selectedOrg={selectedOrg}
          selectedRun={selectedRun}
          onSelectRun={selectRun}
          onSelectAll={selectAllCourseRuns}
          onBrowseAll={() => setIsBrowseOpen(true)}
        />
      ),
    },
  ];

  return (
    <>
      <Breadcrumb
        ariaLabel={intl.formatMessage(messages.scopeBreadcrumbLabel)}
        links={breadcrumbLinks}
        linkAs={ScopeBreadcrumbItem}
        className="mb-3"
      />
      <CourseRunPickerDialog
        isOpen={isBrowseOpen}
        selectedValue={selectedRun?.value}
        onSelect={selectRun}
        onClose={() => setIsBrowseOpen(false)}
      />
    </>
  );
}
