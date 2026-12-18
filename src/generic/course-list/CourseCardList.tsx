import { ReactElement } from 'react';
import { Form, Pagination } from '@openedx/paragon';

import { CardItem } from '@src/generic/card-item';

interface CourseCard {
  id: string;
  displayName: string;
  org: string;
  number: string;
  run: string;
  url?: string;
  lmsLink?: string | null;
  rerunLink?: string | null;
  subtitleBeforeWidget?: ReactElement | null;
}

interface CourseCardListProps {
  courses: CourseCard[];
  numPages?: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  paginationLabel?: string;
  selectedId?: string;
  onSelect?: (id: string) => void;
  selectionLabel?: string;
  showRerunLink?: boolean;
}

export const CourseCardList = ({
  courses,
  numPages = 0,
  currentPage,
  onPageChange,
  paginationLabel = 'pagination navigation',
  selectedId,
  onSelect,
  selectionLabel,
  showRerunLink = false,
}: CourseCardListProps) => {
  const cards = courses.map(course => (
    <CardItem
      key={course.id}
      courseKey={course.id}
      itemId={course.id}
      displayName={course.displayName}
      org={course.org}
      number={course.number}
      run={course.run}
      url={course.url ?? ''}
      lmsLink={course.lmsLink}
      rerunLink={course.rerunLink}
      subtitleBeforeWidget={course.subtitleBeforeWidget}
      onClick={onSelect ? () => onSelect(course.id) : undefined}
      selectMode={onSelect ? 'single' : undefined}
      selectPosition={onSelect ? 'card' : undefined}
      isSelected={Boolean(onSelect) && selectedId === course.id}
      showRerunLink={showRerunLink}
    />
  ));

  return (
    <>
      {onSelect ?
        (
          <Form.RadioSet
            name="select-courses"
            value={selectedId}
            onChange={(event) => onSelect(event.target.value)}
            aria-label={selectionLabel}
          >
            {cards}
          </Form.RadioSet>
        ) :
        cards}
      {numPages > 1 && (
        <Pagination
          className="d-flex justify-content-center w-100"
          paginationLabel={paginationLabel}
          pageCount={numPages}
          currentPage={currentPage}
          onPageSelect={onPageChange}
        />
      )}
    </>
  );
};
