import { useState } from 'react';
import {
  Button,
  ModalDialog,
  Stack,
} from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { ModalHeaderActions } from '@src/generic/modal-header-actions';
import {
  CourseCardList,
  CourseListProvider,
  CourseListToolbar,
  useCourseListParams,
} from '@src/studio-home/tabs-section/courses-tab';
import { usePickerCourseList } from './data/apiHooks';
import { CourseRunScopeOption } from './data/types';
import messages from './messages';

const PICKER_LIST_PARAMS = { activeOnly: true };

function CourseRunPickerDialogBody({ selectedValue, onSelect, onClose }: {
  selectedValue?: string;
  onSelect: (run: CourseRunScopeOption) => void;
  onClose: () => void;
}) {
  const intl = useIntl();
  const { params: { currentPage }, updateParams } = useCourseListParams();
  const query = usePickerCourseList();
  const runs = query.data?.courses ?? [];
  const count = query.data?.count ?? 0;
  const numPages = query.data?.numPages ?? 0;
  const isLoaded = Boolean(query.data) && !query.isError;

  const cards = runs.map(run => ({
    id: run.value,
    displayName: run.label,
    org: run.org,
    number: run.course,
    run: run.run,
  }));
  const selectRun = (value: string) => {
    const run = runs.find(item => item.value === value);
    if (run) {
      onSelect(run);
      onClose();
    }
  };

  return (
    <Stack direction="vertical" gap={2} className="pgn__modal-body flex-grow-1 overflow-hidden">
      <CourseListToolbar
        isLoading={query.isFetching}
        length={runs.length}
        total={count}
      />
      <Stack direction="vertical" gap={3} className="overflow-auto flex-grow-1 p-1">
        {query.isPending && !query.data && (
          <p className="text-muted my-3" role="status">
            {intl.formatMessage(messages.loadingScopeOptions)}
          </p>
        )}
        {query.isError && (
          <div className="my-3" role="alert">
            <p className="mb-1 text-danger">{intl.formatMessage(messages.scopeOptionsError)}</p>
            <Button
              size="sm"
              variant="link"
              className="p-0"
              onClick={() => void query.refetch()}
            >
              {intl.formatMessage(messages.retry)}
            </Button>
          </div>
        )}
        {isLoaded && (
          <CourseCardList
            courses={cards}
            numPages={numPages}
            currentPage={currentPage}
            onPageChange={(page) => updateParams({ currentPage: page })}
            paginationLabel={intl.formatMessage(messages.courseRunPagination)}
            selectedId={selectedValue}
            onSelect={selectRun}
            selectionLabel={intl.formatMessage(messages.selectCourseRunDialogTitle)}
          />
        )}
        {isLoaded && runs.length === 0 && (
          <p className="text-muted my-3" role="status">
            {intl.formatMessage(messages.noMatchingCourseRuns)}
          </p>
        )}
      </Stack>
    </Stack>
  );
}

export default function CourseRunPickerDialog({ isOpen, selectedValue, onSelect, onClose }: {
  isOpen: boolean;
  selectedValue?: string;
  onSelect: (run: CourseRunScopeOption) => void;
  onClose: () => void;
}) {
  const intl = useIntl();
  const [isFullscreen, setIsFullscreen] = useState(false);

  const close = () => {
    setIsFullscreen(false);
    onClose();
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={close}
      title={intl.formatMessage(messages.selectCourseRunDialogTitle)}
      size={isFullscreen ? 'fullscreen' : 'lg'}
      hasCloseButton={false}
      isFullscreenScroll={false}
      isOverflowVisible={false}
      className="vh-100"
    >
      <ModalDialog.Header className="d-flex flex-row align-items-center">
        <ModalDialog.Title>{intl.formatMessage(messages.selectCourseRunDialogTitle)}</ModalDialog.Title>
        <ModalHeaderActions
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => setIsFullscreen(previous => !previous)}
          className="ml-auto"
        />
      </ModalDialog.Header>
      <CourseListProvider initialParams={PICKER_LIST_PARAMS}>
        <CourseRunPickerDialogBody
          selectedValue={selectedValue}
          onSelect={onSelect}
          onClose={close}
        />
      </CourseListProvider>
      <ModalDialog.Footer className="justify-content-end">
        <ModalDialog.CloseButton variant="tertiary" onClick={close}>
          {intl.formatMessage(messages.cancel)}
        </ModalDialog.CloseButton>
      </ModalDialog.Footer>
    </ModalDialog>
  );
}
