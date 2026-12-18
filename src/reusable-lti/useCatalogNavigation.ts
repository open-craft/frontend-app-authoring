import { RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { debounce } from 'lodash';
import { useStateWithUrlSearchParam } from '@src/hooks';
import { reusableLtiQueryKeys, usePickerCourses } from './data/apiHooks';
import { CatalogQuery, CatalogScope, CourseRunScopeOption } from './data/types';

const SEARCH_DEBOUNCE_MS = 400;

type FilterFields = Pick<CatalogQuery, 'search' | 'contextType' | 'status' | 'ordering'>;
type ContextFilter = NonNullable<CatalogQuery['contextType']> | '';
type StatusFilter = NonNullable<CatalogQuery['status']> | '';
type OrderingFilter = NonNullable<CatalogQuery['ordering']>;

export type CatalogFilterControls = {
  search: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (value: string) => void;
  onSearchClear: () => void;
  searchFieldRef: RefObject<HTMLDivElement>;
};

/** The list frame opens on Recently Added; availability probes share this query so the catalog is fetched once. */
export const DEFAULT_CATALOG_QUERY: CatalogQuery = { ordering: 'recent' };

const INITIAL_SCOPE: CatalogScope = { kind: 'learning-site' };

const scopeQuery = (scope: CatalogScope): Pick<CatalogQuery, 'org' | 'courseKey'> => {
  switch (scope.kind) {
    case 'organization':
      return { org: scope.organization.value, courseKey: undefined };
    case 'course-run':
      return { org: scope.organization.value, courseKey: scope.courseRun.value };
    case 'learning-site':
      return { org: undefined, courseKey: undefined };
  }
};

const parseContextFilter = (value: string | null): ContextFilter | undefined => (
  value === 'course' || value === 'organization' ? value : undefined
);

const parseStatusFilter = (value: string | null): StatusFilter | undefined => (
  value === 'active' || value === 'inactive' ? value : undefined
);

const parseOrderingFilter = (value: string | null): OrderingFilter | undefined => (
  value === 'recent' || value === 'name' || value === 'updated' ? value : undefined
);

const resolveScope = (
  org: string,
  orgs: string[],
  run: CourseRunScopeOption | undefined,
): CatalogScope => {
  const sameOrg = (left: string, right: string) => left.toLowerCase() === right.toLowerCase();
  const selectedOrg = org ? orgs.find(candidate => sameOrg(candidate, org)) : undefined;
  if (run && (!org || !selectedOrg || sameOrg(selectedOrg, run.org))) {
    return {
      kind: 'course-run',
      organization: { value: run.org, label: run.org },
      courseRun: run,
    };
  }
  if (selectedOrg) {
    return { kind: 'organization', organization: { value: selectedOrg, label: selectedOrg } };
  }
  return INITIAL_SCOPE;
};

export const useCatalogNavigation = () => {
  const [page, setPage] = useStateWithUrlSearchParam<number | undefined>(
    undefined,
    'page',
    value => {
      const parsed = Number(value);
      return Number.isInteger(parsed) && parsed > 1 ? parsed : undefined;
    },
    value => (value !== undefined && value > 1 ? String(value) : undefined),
  );
  const [count, setCount] = useState<number | undefined>(undefined);
  const searchFieldRef = useRef<HTMLDivElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const queryClient = useQueryClient();

  const [org, setOrg] = useStateWithUrlSearchParam<string>(
    '',
    'org',
    value => value?.trim() || undefined,
    value => value?.trim() || undefined,
  );
  const [courseKey, setCourseKey] = useStateWithUrlSearchParam<string>(
    '',
    'course_key',
    value => value?.trim() || undefined,
    value => value?.trim() || undefined,
  );
  const hasCourseKey = Boolean(courseKey);
  const scopeQueryResult = usePickerCourses(hasCourseKey ? { courseKey } : { ordering: 'display_name' });
  const orgs = scopeQueryResult.data?.orgs ?? [];
  const lookupRun = hasCourseKey
    ? scopeQueryResult.data?.courses.find(candidate => candidate.value === courseKey)
    : undefined;
  const scope = resolveScope(org, orgs, lookupRun);
  const needsScopeLookup = Boolean(org || courseKey);
  const scopeReady = !needsScopeLookup || scopeQueryResult.isSuccess;
  const scopeError = needsScopeLookup && scopeQueryResult.isError;
  const retryScope = () => {
    void scopeQueryResult.refetch();
  };

  const [search, setSearch] = useStateWithUrlSearchParam<string>(
    '',
    'search',
    value => value?.trim() || undefined,
    value => value?.trim() || undefined,
  );
  const [contextType, setContextType] = useStateWithUrlSearchParam<ContextFilter>(
    '',
    'context_type',
    parseContextFilter,
    value => value || undefined,
  );
  const [status, setStatus] = useStateWithUrlSearchParam<StatusFilter>(
    '',
    'status',
    parseStatusFilter,
    value => value || undefined,
  );
  const [ordering, setOrdering] = useStateWithUrlSearchParam<OrderingFilter>(
    'recent',
    'ordering',
    parseOrderingFilter,
    value => value,
  );

  const [searchDraft, setSearchDraft] = useState(search);
  const lastAppliedSearch = useRef(search);
  // URL setters change identity when any search param changes, so keep the debounced commit
  // stable and read the latest applied search and setter instead of rescheduling the timer.
  const searchRef = useRef(search);
  searchRef.current = search;
  const setSearchRef = useRef(setSearch);
  setSearchRef.current = setSearch;

  const commitSearch = useCallback((value: string) => {
    const nextSearch = value.trim();
    if (nextSearch === searchRef.current) {
      return;
    }
    setCount(undefined);
    setPage(1);
    setSearchRef.current(nextSearch);
  }, []);

  const debouncedSearch = useMemo(() => debounce(commitSearch, SEARCH_DEBOUNCE_MS), [commitSearch]);
  useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

  // Keep the visible draft in step with URL changes (direct links, back/forward) without
  // discarding text that is still waiting in the debounce for its own commit.
  useEffect(() => {
    if (lastAppliedSearch.current === search) {
      return;
    }
    lastAppliedSearch.current = search;
    debouncedSearch.cancel();
    setSearchDraft(current => (current.trim() === search ? current : search));
  }, [search, debouncedSearch]);

  const focusSearch = () => {
    searchFieldRef.current?.querySelector<HTMLInputElement>('input')?.focus();
  };

  const changeSearch = useCallback((value: string) => {
    setSearchDraft(value);
    debouncedSearch(value);
  }, [debouncedSearch]);

  const submitSearch = (value: string) => {
    debouncedSearch.cancel();
    commitSearch(value);
  };

  const clearSearch = () => {
    debouncedSearch.cancel();
    setSearchDraft('');
    commitSearch('');
  };

  const changeFilters = (patch: Partial<FilterFields>) => {
    setCount(undefined);
    setPage(1);
    if ('search' in patch) {
      const nextSearch = (patch.search ?? '').trim();
      setSearchDraft(nextSearch);
      setSearch(nextSearch);
    }
    if ('contextType' in patch) {
      setContextType(patch.contextType ?? '');
    }
    if ('status' in patch) {
      setStatus(patch.status ?? '');
    }
    if ('ordering' in patch) {
      setOrdering(patch.ordering ?? 'recent');
    }
  };

  /** Text typed but not applied yet by the debounce; the pager on screen still belongs to the previous search. */
  const hasPendingSearch = searchDraft.trim() !== search;

  const selectPage = (nextPage: number, nextCount?: number) => {
    resultsHeadingRef.current?.focus();
    if (hasPendingSearch) {
      // The page number and count belong to the old query, so apply the pending search to page one instead.
      debouncedSearch.cancel();
      commitSearch(searchDraft);
      return;
    }
    setCount(previous => nextCount ?? previous);
    setPage(nextPage);
  };

  const clearFilters = () => {
    debouncedSearch.cancel();
    setSearchDraft('');
    setSearch('');
    setContextType('');
    setStatus('');
    setOrdering('recent');
    setPage(undefined);
    setCount(undefined);
    focusSearch();
  };

  const changeScope = (nextScope: CatalogScope) => {
    setCount(undefined);
    setPage(1);
    if (nextScope.kind === 'learning-site') {
      setCourseKey('');
      setOrg('');
    } else if (nextScope.kind === 'organization') {
      setCourseKey('');
      setOrg(nextScope.organization.value);
    } else {
      queryClient.setQueryData(
        reusableLtiQueryKeys.pickerCourses({ courseKey: nextScope.courseRun.value }),
        {
          orgs,
          courses: [nextScope.courseRun],
          count: 1,
          numPages: 1,
        },
      );
      setOrg(nextScope.courseRun.org);
      setCourseKey(nextScope.courseRun.value);
    }
  };

  const filters: CatalogFilterControls = {
    search: searchDraft,
    onSearchChange: changeSearch,
    onSearchSubmit: submitSearch,
    onSearchClear: clearSearch,
    searchFieldRef,
  };

  const query: CatalogQuery = {
    ordering,
    ...(search ? { search } : {}),
    ...(contextType ? { contextType } : {}),
    ...(status ? { status } : {}),
    ...(page !== undefined ? { page } : {}),
    ...scopeQuery(scope),
  };

  return {
    query,
    scope,
    scopeReady,
    scopeError,
    retryScope,
    orgs,
    orgsPending: scopeQueryResult.isPending,
    orgsError: scopeQueryResult.isError,
    count,
    filters,
    resultsHeadingRef,
    changeFilters,
    changeScope,
    selectPage,
    clearFilters,
  };
};
