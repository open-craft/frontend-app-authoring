import { getConfig } from '@edx/frontend-platform';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Button } from '@openedx/paragon';
import { Link } from 'react-router-dom';
import { catalogFailure, useReusableCatalogAvailability } from './data/apiHooks';
import messages from './messages';

export const REUSABLE_LTI_PATH = '/lti/configurations';

function AvailableEntry() {
  const intl = useIntl();
  const availability = useReusableCatalogAvailability();
  if (availability.isError) {
    if (catalogFailure(availability.error).state !== 'unavailable') {
      return null;
    }
    return (
      <div>
        <Button disabled>{intl.formatMessage(messages.entryUnavailable)}</Button>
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
  return <Link to={REUSABLE_LTI_PATH}>{intl.formatMessage(messages.title)}</Link>;
}

/** For an approved host entry slot; intentionally not mounted into Studio navigation here. */
export default function CatalogEntry() {
  return getConfig().ENABLE_REUSABLE_LTI_CONFIGURATIONS === 'true' ? <AvailableEntry /> : null;
}
