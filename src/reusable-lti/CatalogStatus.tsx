import { Alert, Button, Spinner } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CatalogFailure } from './data/types';
import messages from './messages';

export default function CatalogStatus({ failure, isPending, isFetching, retry }: {
  failure?: CatalogFailure;
  isPending: boolean;
  isFetching: boolean;
  retry: () => void;
}) {
  const intl = useIntl();
  if (isPending) {
    return <Spinner animation="border" screenReaderText={intl.formatMessage(messages.loading)} />;
  }
  if (!failure || failure.state === 'validation' || failure.state === 'invalidPage') {
    return null;
  }
  return (
    <Alert variant={failure.state === 'unavailable' ? 'warning' : 'info'}>
      <p>{intl.formatMessage(messages[failure.state])}</p>
      {failure.state === 'unavailable' && (
        <Button variant="outline-primary" disabled={isFetching} onClick={retry}>
          {intl.formatMessage(messages.retry)}
        </Button>
      )}
    </Alert>
  );
}
