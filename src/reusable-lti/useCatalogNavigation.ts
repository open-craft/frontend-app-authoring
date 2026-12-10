import { RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { debounce } from 'lodash';
import { CatalogQuery } from './data/types';

const SEARCH_DEBOUNCE_MS = 400;

type FilterFields = Pick<CatalogQuery, 'search' | 'contextType' | 'courseKey' | 'ordering'>;

type CatalogNavigationState = {
  searchDraft: string;
  courseKeyDraft: string;
  query: CatalogQuery;
  count?: number;
};

export type CatalogFilterControls = {
  search: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (value: string) => void;
  onSearchClear: () => void;
  courseKey: string;
  onCourseKeyChange: (value: string) => void;
  onCourseKeyCommit: () => void;
  searchFieldRef: RefObject<HTMLDivElement>;
};

const INITIAL_STATE: CatalogNavigationState = {
  searchDraft: '',
  courseKeyDraft: '',
  query: {},
};

const withAppliedFilters = (state: CatalogNavigationState, patch: Partial<FilterFields>): CatalogNavigationState => ({
  ...state,
  count: undefined,
  query: { ...state.query, ...patch, page: 1 },
});

const withAppliedSearch = (state: CatalogNavigationState, value: string): CatalogNavigationState => {
  const search = value.trim();
  return search === (state.query.search ?? '')
    ? state
    : withAppliedFilters(state, { search: search || undefined });
};

const withAppliedCourseKey = (state: CatalogNavigationState, value: string): CatalogNavigationState => {
  const courseKey = value.trim();
  return courseKey === (state.query.courseKey ?? '')
    ? state
    : withAppliedFilters(state, { courseKey: courseKey || undefined });
};

const withSelectedPage = (state: CatalogNavigationState, page: number, count?: number): CatalogNavigationState => ({
  ...state,
  count: count ?? state.count,
  query: { ...state.query, page },
});

export const useCatalogNavigation = () => {
  const [state, setState] = useState(INITIAL_STATE);
  const searchFieldRef = useRef<HTMLDivElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);

  const commitSearch = useCallback((value: string) => {
    setState(previous => withAppliedSearch(previous, value));
  }, []);
  const debouncedSearch = useMemo(() => debounce(commitSearch, SEARCH_DEBOUNCE_MS), [commitSearch]);
  useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

  const focusSearch = () => {
    searchFieldRef.current?.querySelector<HTMLInputElement>('input')?.focus();
  };

  const changeSearch = useCallback((value: string) => {
    setState(previous => (previous.searchDraft === value ? previous : { ...previous, searchDraft: value }));
    debouncedSearch(value);
  }, [debouncedSearch]);

  const submitSearch = (value: string) => {
    debouncedSearch.cancel();
    commitSearch(value);
  };

  const clearSearch = () => {
    debouncedSearch.cancel();
    setState(previous => (previous.searchDraft ? { ...previous, searchDraft: '' } : previous));
    commitSearch('');
  };

  const changeCourseKey = (value: string) => {
    setState(previous => (
      previous.courseKeyDraft === value ? previous : { ...previous, courseKeyDraft: value }
    ));
  };

  const commitCourseKey = () => {
    setState(previous => withAppliedCourseKey(previous, previous.courseKeyDraft));
  };

  const changeFilters = (patch: Partial<FilterFields>) => {
    setState(previous => withAppliedFilters(previous, patch));
  };

  /** Text typed but not applied yet by the debounce; the pager on screen still belongs to the previous search. */
  const hasPendingSearch = state.searchDraft.trim() !== (state.query.search ?? '');

  const selectPage = (page: number, count?: number) => {
    resultsHeadingRef.current?.focus();
    if (hasPendingSearch) {
      // The page number and count belong to the old query, so apply the pending search to page one instead.
      debouncedSearch.cancel();
      commitSearch(state.searchDraft);
      return;
    }
    setState(previous => withSelectedPage(previous, page, count));
  };

  const clearFilters = () => {
    debouncedSearch.cancel();
    setState(INITIAL_STATE);
    focusSearch();
  };

  const filters: CatalogFilterControls = {
    search: state.searchDraft,
    onSearchChange: changeSearch,
    onSearchSubmit: submitSearch,
    onSearchClear: clearSearch,
    courseKey: state.courseKeyDraft,
    onCourseKeyChange: changeCourseKey,
    onCourseKeyCommit: commitCourseKey,
    searchFieldRef,
  };

  return {
    query: state.query,
    count: state.count,
    filters,
    resultsHeadingRef,
    changeFilters,
    selectPage,
    clearFilters,
  };
};
