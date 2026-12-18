import { Icon, IconButton, ModalCloseButton, Stack } from '@openedx/paragon';
import { Close, CloseFullscreen, OpenInFull } from '@openedx/paragon/icons';
import { useIntl } from '@edx/frontend-platform/i18n';

import messages from './messages';

interface ModalHeaderActionsProps {
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  closeDisabled?: boolean;
  closeAutoFocus?: boolean;
  className?: string;
}

export const ModalHeaderActions = ({
  isFullscreen,
  onToggleFullscreen,
  closeDisabled = false,
  closeAutoFocus = false,
  className,
}: ModalHeaderActionsProps) => {
  const intl = useIntl();

  return (
    <Stack direction="horizontal" gap={1} className={className}>
      <IconButton
        src={isFullscreen ? CloseFullscreen : OpenInFull}
        iconAs={Icon}
        alt={intl.formatMessage(messages.toggleFullscreen)}
        aria-pressed={isFullscreen}
        onClick={onToggleFullscreen}
      />
      <ModalCloseButton
        as={IconButton}
        iconAs={Icon}
        src={Close}
        alt={intl.formatMessage(messages.closeDialog)}
        disabled={closeDisabled}
        autoFocus={closeAutoFocus}
      />
    </Stack>
  );
};

export default ModalHeaderActions;
