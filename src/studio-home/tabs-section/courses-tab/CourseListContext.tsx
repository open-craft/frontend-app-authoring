import { useCourseListParams, useCourseListUrlQuery } from '@src/generic/course-list';
import { useStudioHomeCoursesV2 } from '@src/studio-home/data/apiHooks';

export {
  COURSE_LIST_ORDERS,
  CourseListProvider,
  courseListParamsDefault,
  useCourseListParams,
  useCourseListUrlQuery,
} from '@src/generic/course-list';
export type { CourseListParams } from '@src/generic/course-list';

/**
 * Load the page of courses that the current `CourseListProvider` parameters
 * (and the organization in the page URL) ask for. While a new page loads, the
 * previous one stays as `data`.
 */
export const useCourseList = () => {
  const { params } = useCourseListParams();
  const urlQuery = useCourseListUrlQuery();
  return useStudioHomeCoursesV2(
    {
      page: params.currentPage,
      pageSize: params.pageSize,
      search: params.search,
      order: params.order,
      archivedOnly: params.archivedOnly,
      activeOnly: params.activeOnly,
    },
    {
      urlQuery,
      keepPreviousData: true,
    },
  );
};
