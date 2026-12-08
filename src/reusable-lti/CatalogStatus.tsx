import { Alert, Button, Spinner } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { catalogFailure } from './data/apiHooks';
import messages from './messages';

export default function CatalogStatus({ error, isPending, retry, isFetching }: {
  error?: unknown;
  isPending: boolean;
  retry: () => void;
  isFetching: boolean;
}) {
  const intl = useIntl();
  if (isPending) {
    return <Spinner animation="border" screenReaderText={intl.formatMessage(messages.loading)} />;
  }
  const failure = catalogFailure(error);
  if (failure.state === 'validation' || failure.state === 'invalidPage') { return null; }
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
