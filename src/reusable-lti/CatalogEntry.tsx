import { getConfig } from '@edx/frontend-platform';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Button } from '@openedx/paragon';
import { Link } from 'react-router-dom';
import { catalogFailure, useReusableCatalog } from './data/apiHooks';
import { DEFAULT_CATALOG_QUERY } from './useCatalogNavigation';
import messages from './messages';

export const REUSABLE_LTI_PATH = '/lti/configurations';

function AvailableEntry() {
  const intl = useIntl();
  const availability = useReusableCatalog(DEFAULT_CATALOG_QUERY);
  if (availability.isError) {
    if (catalogFailure(availability.error).state !== 'unavailable') {
      return null;
    }
    return (
      <div>
        <Button disabled variant="outline-primary" size="sm">{intl.formatMessage(messages.entryUnavailable)}</Button>
        <Button
          variant="link"
          disabled={availability.isFetching}
          onClick={() => {
            void availability.refetch();
          }}
        >
          {intl.formatMessage(messages.retry)}
        </Button>
      </div>
    );
  }
  if (!availability.isSuccess) {
    return null;
  }
  return (
    <Button as={Link} to={REUSABLE_LTI_PATH} variant="outline-primary" size="sm">
      {intl.formatMessage(messages.title)}
    </Button>
  );
}

/** Entry in the Studio home action row; hidden unless the flag and catalog availability allow it. */
export default function CatalogEntry() {
  return getConfig().ENABLE_REUSABLE_LTI_CONFIGURATIONS === 'true' ? <AvailableEntry /> : null;
}
