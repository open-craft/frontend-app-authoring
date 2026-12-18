import { ReactNode } from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';

import CoursesFilters from './courses-filters';
import messages from './messages';

export const CourseListToolbar = ({ isLoading, length, total, extraFilter }: {
  isLoading: boolean;
  length?: number;
  total?: number;
  extraFilter?: ReactNode;
}) => {
  const intl = useIntl();
  return (
    <div className="d-flex flex-row flex-wrap align-items-center justify-content-between my-4">
      <CoursesFilters isLoading={isLoading} extraFilter={extraFilter} />
      <p data-testid="pagination-info" className="my-0">
        {intl.formatMessage(messages.coursesPaginationInfo, { length, total })}
      </p>
    </div>
  );
};
