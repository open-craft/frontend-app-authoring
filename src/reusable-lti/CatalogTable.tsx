import { Button, Card, CardView, DataTable, Icon } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CatalogRow, CatalogView } from './data/types';
import { accessLabel, contextIcon, contextLabel, versionLabel } from './ConfigurationMetadata';
import messages from './messages';

export default function CatalogTable({ rows, view, onSelect }: {
  rows: CatalogRow[];
  view: CatalogView;
  onSelect: (id: string) => void;
}) {
  const intl = useIntl();
  const contextCell = (row: CatalogRow, truncate = false) => {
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
  };
  const viewDetailsButton = (row: CatalogRow) => (
    <Button
      variant="link"
      size="sm"
      className="p-0"
      onClick={() => onSelect(row.configId)}
      aria-label={intl.formatMessage(messages.viewDetails, {
        name: row.name,
        id: row.configId,
      })}
    >
      {intl.formatMessage(messages.viewDetailsAction)}
    </Button>
  );
  const columns = [
    {
      Header: intl.formatMessage(messages.name),
      accessor: 'name',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => (
        <div>
          <div className="h4 mb-0">{row.original.name}</div>
          <div className="small text-muted">({row.original.configId.slice(0, 8)})</div>
        </div>
      ),
    },
    {
      Header: intl.formatMessage(messages.context),
      accessor: 'context',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => contextCell(row.original),
    },
    {
      Header: intl.formatMessage(messages.versionAccess),
      accessor: 'version',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => (
        <div>
          <div className="small">{versionLabel(row.original, intl)}</div>
          <div className="small text-muted">{accessLabel(row.original, intl)}</div>
        </div>
      ),
    },
    {
      Header: intl.formatMessage(messages.dates),
      accessor: 'updatedAt',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => (
        <div>
          <div className="small">
            {intl.formatMessage(messages.updatedAt)}: {intl.formatDate(row.original.updatedAt)}
          </div>
          <div className="small text-muted">
            {intl.formatMessage(messages.createdAt)}: {intl.formatDate(row.original.createdAt)}
          </div>
        </div>
      ),
    },
    {
      Header: intl.formatMessage(messages.actions),
      accessor: 'configId',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => viewDetailsButton(row.original),
    },
  ];
  return (
    <DataTable data={rows} columns={columns} itemCount={rows.length}>
      {view === 'list' ?
        <DataTable.Table /> :
        (
          <CardView
            columnSizes={{ xs: 12, sm: 6, md: 4, lg: 3 }}
            CardComponent={({ original }: { original: CatalogRow; }) => (
              <Card className="h-100">
                <Card.Header
                  title={<span className="h4">{original.name}</span>}
                  subtitle={contextCell(original, true)}
                />
                <Card.Section>
                  <div className="small mb-1">{versionLabel(original, intl)}</div>
                  <div className="small text-muted mb-3">{accessLabel(original, intl)}</div>
                  <div className="small">
                    {intl.formatMessage(messages.updatedAt)}: {intl.formatDate(original.updatedAt)}
                  </div>
                  <div className="small text-muted">
                    {intl.formatMessage(messages.createdAt)}: {intl.formatDate(original.createdAt)}
                  </div>
                </Card.Section>
                <Card.Footer>
                  {viewDetailsButton(original)}
                </Card.Footer>
              </Card>
            )}
          />
        )}
    </DataTable>
  );
}
