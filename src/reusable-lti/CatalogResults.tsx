import { Card, CardGrid, Icon, Stack } from '@openedx/paragon';
import { Extension } from '@openedx/paragon/icons';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CatalogRow, CatalogView } from './data/types';
import {
  accessLabel,
  contextIcon,
  contextLabel,
  nameLabel,
  shortConfigId,
  versionLabel,
} from './ConfigurationMetadata';
import messages from './messages';

function AppIconTile() {
  return (
    <Stack
      direction="horizontal"
      className="align-items-center justify-content-center bg-white border rounded-lg p-2 flex-shrink-0"
    >
      <Icon src={Extension} size="lg" />
    </Stack>
  );
}

function ConfigName({ row }: { row: CatalogRow; }) {
  const intl = useIntl();
  return (
    <div className="d-flex align-items-start">
      <AppIconTile />
      <div className="ml-3 overflow-hidden">
        <h3 className="h4 mb-0">{nameLabel(row, intl)}</h3>
        <div className="small text-muted">({shortConfigId(row)})</div>
      </div>
    </div>
  );
}

function ContextLabel({ row, truncate = false }: { row: CatalogRow; truncate?: boolean; }) {
  const intl = useIntl();
  const label = contextLabel(row, intl);
  return (
    <span className="d-flex align-items-start">
      <Icon src={contextIcon(row)} size="sm" className="mr-2 mt-1 flex-shrink-0" />
      <span className={truncate ? 'text-truncate' : undefined} title={label}>
        {label}
      </span>
    </span>
  );
}

function VersionAndAccess({ row }: { row: CatalogRow; }) {
  const intl = useIntl();
  return (
    <div>
      <div className="small">{versionLabel(row, intl)}</div>
      <div className="small text-muted">{accessLabel(row, intl)}</div>
    </div>
  );
}

function Timestamps({ row }: { row: CatalogRow; }) {
  const intl = useIntl();
  return (
    <div>
      <div className="small">
        {intl.formatMessage(messages.updatedAt)}: {intl.formatDate(row.updatedAt)}
      </div>
      <div className="small text-muted">
        {intl.formatMessage(messages.createdAt)}: {intl.formatDate(row.createdAt)}
      </div>
    </div>
  );
}

function CatalogCard({ row, view }: { row: CatalogRow; view: CatalogView; }) {
  if (view === 'list') {
    return (
      <Card className="h-100">
        <Card.Section>
          <Stack gap={3} className="flex-column flex-lg-row align-items-lg-center">
            <div className="flex-grow-1">
              <ConfigName row={row} />
            </div>
            <div className="flex-grow-1 overflow-hidden">
              <ContextLabel row={row} truncate />
            </div>
            <VersionAndAccess row={row} />
            <Timestamps row={row} />
          </Stack>
        </Card.Section>
      </Card>
    );
  }
  return (
    <Card className="h-100">
      <Card.Header title={<ConfigName row={row} />} subtitle={<ContextLabel row={row} truncate />} />
      <Card.Section>
        <div className="mb-3">
          <VersionAndAccess row={row} />
        </div>
        <Timestamps row={row} />
      </Card.Section>
    </Card>
  );
}

export default function CatalogResults({ rows, view }: {
  rows: CatalogRow[];
  view: CatalogView;
}) {
  const intl = useIntl();
  return (
    <section aria-label={intl.formatMessage(messages.resultsHeading)}>
      <CardGrid columnSizes={view === 'list' ? { xs: 12 } : { xs: 12, sm: 6, md: 4, lg: 3 }}>
        {rows.map(row => <CatalogCard key={row.configId} row={row} view={view} />)}
      </CardGrid>
    </section>
  );
}
