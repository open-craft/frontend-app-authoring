import { useMemo } from 'react';
import { Button, Card, CardView, DataTable, Icon } from '@openedx/paragon';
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

function ConfigName({ row }: { row: CatalogRow; }) {
  const intl = useIntl();
  return (
    <div>
      <div className="h4 mb-0">{nameLabel(row, intl)}</div>
      <div className="small text-muted">({shortConfigId(row)})</div>
    </div>
  );
}

function ContextLabel({ row, truncate = false }: { row: CatalogRow; truncate?: boolean; }) {
  const intl = useIntl();
  const label = contextLabel(row, intl);
  return (
    <span className="d-flex align-items-start">
      <Icon src={contextIcon(row)} size="sm" className="mr-2 mt-1 flex-shrink-0" />
      <span
        className={truncate ? 'text-truncate' : undefined}
        style={truncate ? { minWidth: 0 } : undefined}
        title={label}
      >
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
    <>
      <div className="small">
        {intl.formatMessage(messages.updatedAt)}: {intl.formatDate(row.updatedAt)}
      </div>
      <div className="small text-muted">
        {intl.formatMessage(messages.createdAt)}: {intl.formatDate(row.createdAt)}
      </div>
    </>
  );
}

function DetailsButton({ row, onSelect }: { row: CatalogRow; onSelect: (configId: string) => void; }) {
  const intl = useIntl();
  return (
    <Button
      variant="link"
      size="sm"
      className="p-0"
      onClick={() => onSelect(row.configId)}
      aria-label={intl.formatMessage(messages.viewDetails, {
        name: nameLabel(row, intl),
        id: row.configId,
      })}
    >
      {intl.formatMessage(messages.viewDetailsAction)}
    </Button>
  );
}

export default function CatalogTable({ rows, view, onSelect }: {
  rows: CatalogRow[];
  view: CatalogView;
  onSelect: (configId: string) => void;
}) {
  const intl = useIntl();
  const columns = useMemo(() => [
    {
      Header: intl.formatMessage(messages.name),
      accessor: 'name',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => <ConfigName row={row.original} />,
    },
    {
      Header: intl.formatMessage(messages.context),
      accessor: 'context',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => <ContextLabel row={row.original} />,
    },
    {
      Header: intl.formatMessage(messages.versionAccess),
      accessor: 'version',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => <VersionAndAccess row={row.original} />,
    },
    {
      Header: intl.formatMessage(messages.dates),
      accessor: 'updatedAt',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => <Timestamps row={row.original} />,
    },
    {
      Header: intl.formatMessage(messages.actions),
      accessor: 'configId',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => <DetailsButton row={row.original} onSelect={onSelect} />,
    },
  ], [intl, onSelect]);
  const CardComponent = useMemo(() =>
    function CatalogCard({ original }: { original: CatalogRow; }) {
      return (
        <Card className="h-100">
          <Card.Header title={<ConfigName row={original} />} subtitle={<ContextLabel row={original} truncate />} />
          <Card.Section>
            <div className="mb-3">
              <VersionAndAccess row={original} />
            </div>
            <Timestamps row={original} />
          </Card.Section>
          <Card.Footer>
            <DetailsButton row={original} onSelect={onSelect} />
          </Card.Footer>
        </Card>
      );
    }, [onSelect]);
  return (
    <DataTable data={rows} columns={columns} itemCount={rows.length}>
      {view === 'list' ?
        <DataTable.Table /> :
        <CardView columnSizes={{ xs: 12, sm: 6, md: 4, lg: 3 }} CardComponent={CardComponent} />}
    </DataTable>
  );
}
