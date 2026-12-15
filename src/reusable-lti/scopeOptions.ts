import { CourseRunScopeOption } from './data/types';

export type CourseRunFilter = 'active' | 'archived';
export type CourseRunSort = 'az' | 'za' | 'newest' | 'oldest';

export const matchesCourseRun = (run: CourseRunScopeOption, query: string): boolean => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return true;
  }
  return [run.label, run.org, run.course, run.run, run.value]
    .join(' ')
    .toLowerCase()
    .includes(normalized);
};

export const matchesCourseRunFilter = (run: CourseRunScopeOption, filter: CourseRunFilter): boolean =>
  filter === 'active' ? run.isActive : !run.isActive;

const compareNamesAscending = (left: CourseRunScopeOption, right: CourseRunScopeOption): number =>
  left.label.localeCompare(right.label) || left.value.localeCompare(right.value);

const compareCreation = (left: CourseRunScopeOption, right: CourseRunScopeOption, sort: CourseRunSort): number => {
  if (left.created === null || right.created === null) {
    if (left.created === right.created) {
      return compareNamesAscending(left, right);
    }
    // Undated runs stay last in both directions instead of jumping on a Newest/Oldest switch.
    return left.created === null ? 1 : -1;
  }
  const timestampDifference = Date.parse(left.created) - Date.parse(right.created);
  if (timestampDifference === 0) {
    return compareNamesAscending(left, right);
  }
  return sort === 'newest' ? -timestampDifference : timestampDifference;
};

export const sortCourseRuns = (runs: CourseRunScopeOption[], sort: CourseRunSort): CourseRunScopeOption[] => {
  const sorted = [...runs];
  switch (sort) {
    case 'az':
      return sorted.sort(compareNamesAscending);
    case 'za':
      return sorted.sort((left, right) => (
        right.label.localeCompare(left.label) || right.value.localeCompare(left.value)
      ));
    case 'newest':
    case 'oldest':
      return sorted.sort((left, right) => compareCreation(left, right, sort));
  }
};
