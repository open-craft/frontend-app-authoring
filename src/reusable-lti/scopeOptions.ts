import { PickerOrdering } from './data/types';

export type CourseRunFilter = 'active' | 'archived';

export type CourseRunSort = 'az' | 'za' | 'newest' | 'oldest';

export const SEARCH_DEBOUNCE_MS = 300;

export const courseRunSortOrdering: Record<CourseRunSort, PickerOrdering> = {
  az: 'display_name',
  za: '-display_name',
  newest: '-created',
  oldest: 'created',
};
