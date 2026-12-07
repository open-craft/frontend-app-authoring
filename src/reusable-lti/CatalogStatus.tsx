import { Alert, Button, Spinner } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CatalogResult } from './data/types';
import messages from './messages';

export default function CatalogStatus({ result, retry, isFetching }: {
  result?: CatalogResult;
  retry: () => void;
  isFetching: boolean;
}) {
  const intl = useIntl();
  if (!result) {
    return <Spinner animation="border" screenReaderText={intl.formatMessage(messages.loading)} />;
  }
  if (result.state === 'available') { return null; }
  return (
    <Alert variant={result.state === 'unavailable' ? 'warning' : 'info'}>
      <p>{intl.formatMessage(messages[result.state])}</p>
      {result.state === 'unavailable' && (
        <Button variant="outline-primary" disabled={isFetching} onClick={retry}>
          {intl.formatMessage(messages.retry)}
        </Button>
      )}
    </Alert>
  );
}
