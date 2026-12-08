import { useState } from 'react';
import { Alert, Button, ModalDialog, Spinner } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { catalogFailure, useReusableConfiguration } from './data/apiHooks';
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

const storedValueFields = ['toolKeyMode', 'openToolIn', 'agsMode'] as const;
type StoredValueField = typeof storedValueFields[number];

const isStoredValueField = (field: string): field is StoredValueField =>
  (storedValueFields as readonly string[]).includes(field);

type StoredValueMessage = { id: string; defaultMessage: string; description?: string; };

/**
 * The stored modes this release knows, keyed by value. A Map keeps inherited names such as `constructor`
 * or `toString` out of the lookup, so every unknown value really falls back to the localized label.
 */
const storedValueMessages = new Map<string, StoredValueMessage>([
  ['public_key', messages.public_key],
  ['keyset_url', messages.keyset_url],
  ['iframe', messages.iframe],
  ['modal', messages.modal],
  ['new_window', messages.new_window],
  ['disabled', messages.disabled],
  ['declarative', messages.declarative],
  ['programmatic', messages.programmatic],
]);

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
  /** A stored mode renders through its message; an unrecognized one never shows its wire token. */
  const storedValue = (value: string | null) => {
    if (!value) {
      return display(value);
    }
    return intl.formatMessage(storedValueMessages.get(value) ?? messages.unknownValue);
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
            <dd className="text-break" style={{ whiteSpace: 'pre-wrap' }}>
              {isStoredValueField(field) ? storedValue(detail[field]) : display(detail[field])}
            </dd>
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
  const failure = catalogFailure(detail.error);
  const errorMessage = failure.state === 'unsupported' ? messages.detailMissing
    : failure.state === 'unauthorized' ? messages.unauthorized : messages.detailFailed;
  return (
    <ModalDialog
      isOpen
      size="lg"
      title={intl.formatMessage(messages.details)}
      closeLabel={intl.formatMessage(messages.close)}
      onClose={onClose}
      className="position-fixed right-0 h-100 mh-100 m-0 rounded-0"
      isOverflowVisible={false}
    >
      <ModalDialog.Header>
        <ModalDialog.Title>{intl.formatMessage(messages.details)}</ModalDialog.Title>
      </ModalDialog.Header>
      <ModalDialog.Body>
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
      </ModalDialog.Body>
    </ModalDialog>
  );
}
