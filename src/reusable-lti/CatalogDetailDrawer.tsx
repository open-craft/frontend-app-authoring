import { useState } from 'react';
import { Alert, Button, Icon, IconButton, Sheet, Spinner } from '@openedx/paragon';
import { Close } from '@openedx/paragon/icons';
import { useIntl } from '@edx/frontend-platform/i18n';
import { isAxiosError } from 'axios';
import { useReusableConfiguration } from './data/apiHooks';
import { ConfigurationDetail, Privacy } from './data/types';
import { accessLabel, contextLabel, versionLabel } from './ConfigurationMetadata';
import messages from './messages';

const detailFields = [
  'description',
  'launchUrl',
  'oidcUrl',
  'redirectUris',
  'toolKeyMode',
  'toolKeyConfigured',
  'clientId',
  'deploymentId',
  'deepLinkingEnabled',
  'deepLinkingLaunchUrl',
  'agsMode',
  'nrpsEnabled',
  'displayName',
  'enableGrading',
  'gradeWeight',
  'acceptGradesAfterDueDate',
  'openToolIn',
  'inlineHeight',
  'modalHeight',
  'modalWidth',
  'launchButtonText',
  'sendExtraParameters',
  'customParameters',
  'hideExternalTool',
] as const satisfies readonly (keyof ConfigurationDetail)[];

const privacyFields = [
  'shareUsername',
  'shareFullName',
  'shareEmail',
  'dataSharingNotice',
  'requireUserConfirmation',
] as const satisfies readonly (keyof Privacy)[];

function DetailContent({ detail }: { detail: ConfigurationDetail; }) {
  const intl = useIntl();
  const [copyStatus, setCopyStatus] = useState<'copied' | 'copyFailed'>();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(detail.configId);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('copyFailed');
    }
  };
  const display = (value: string | string[] | number | boolean | null) => {
    if (typeof value === 'boolean') { return intl.formatMessage(messages[value ? 'yes' : 'no']); }
    if (value === null || value === '' || (Array.isArray(value) && value.length === 0)) {
      return intl.formatMessage(messages.notProvided);
    }
    return Array.isArray(value) ? value.join('\n') : String(value);
  };
  return (
    <>
      <h3>{detail.name}</h3>
      <p>{intl.formatMessage(messages[!detail.context || !detail.version ? 'needsConfiguration' : 'readiness'])}</p>
      <dl>
        <dt>{intl.formatMessage(messages.configurationId)}</dt>
        <dd className="text-break">{detail.configId}</dd>
      </dl>
      <Button
        onClick={() => {
          void copy();
        }}
      >
        {intl.formatMessage(messages.copyId)}
      </Button>
      {copyStatus && <p role="status">{intl.formatMessage(messages[copyStatus])}</p>}
      <dl className="mt-4">
        <dt>{intl.formatMessage(messages.context)}</dt>
        <dd className="text-break">{contextLabel(detail, intl)}</dd>
        <dt>{intl.formatMessage(messages.version)}</dt>
        <dd>{versionLabel(detail, intl)}</dd>
        <dt>{intl.formatMessage(messages.access)}</dt>
        <dd>{accessLabel(detail, intl)}</dd>
        <dt>{intl.formatMessage(messages.createdAt)}</dt>
        <dd>{intl.formatDate(detail.createdAt)}</dd>
        <dt>{intl.formatMessage(messages.updatedAt)}</dt>
        <dd>{intl.formatDate(detail.updatedAt)}</dd>
        {detailFields.map(field => (
          <div key={field}>
            <dt>{intl.formatMessage(messages[field])}</dt>
            <dd className="text-break" style={{ whiteSpace: 'pre-wrap' }}>{display(detail[field])}</dd>
          </div>
        ))}
        {privacyFields.map(field => (
          <div key={field}>
            <dt>{intl.formatMessage(messages[field])}</dt>
            <dd>{display(detail.privacy[field])}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export default function CatalogDetailDrawer({ configId, onClose }: { configId: string; onClose: () => void; }) {
  const intl = useIntl();
  const detail = useReusableConfiguration(configId);
  const status = isAxiosError(detail.error) ? detail.error.response?.status : undefined;
  const errorMessage = status === 404 ?
    messages.detailMissing
    : status === 401 || status === 403
    ? messages.unauthorized
    : messages.detailFailed;
  return (
    <Sheet show position="right" onClose={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="lti-detail-heading" className="p-4">
        <div className="d-flex justify-content-between align-items-start">
          <h2 id="lti-detail-heading" className="mr-3 mb-0 h3 text-nowrap">{intl.formatMessage(messages.details)}</h2>
          <IconButton
            src={Close}
            iconAs={Icon}
            size="inline"
            alt={intl.formatMessage(messages.close)}
            onClick={onClose}
          />
        </div>
        {detail.isPending ?
          <Spinner animation="border" screenReaderText={intl.formatMessage(messages.loading)} />
          : detail.isError ?
          (
            <Alert variant="warning">
              <p>{intl.formatMessage(errorMessage)}</p>
              <Button
                disabled={detail.isFetching}
                onClick={() => {
                  void detail.refetch();
                }}
              >
                {intl.formatMessage(messages.retry)}
              </Button>
            </Alert>
          ) :
          <DetailContent key={configId} detail={detail.data} />}
      </section>
    </Sheet>
  );
}
