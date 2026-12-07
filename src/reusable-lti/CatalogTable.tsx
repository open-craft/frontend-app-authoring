import { useState } from 'react';
import { Button, ButtonGroup, Card, CardView, DataTable } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CatalogRow } from './data/types';
import { accessLabel, contextLabel, versionLabel } from './ConfigurationMetadata';
import messages from './messages';

export default function CatalogTable({ rows, onSelect }: { rows: CatalogRow[]; onSelect: (id: string) => void; }) {
  const intl = useIntl();
  const [view, setView] = useState<'list' | 'grid'>('list');
  const detailsButton = (row: CatalogRow) => (
    <Button
      variant="link"
      onClick={() => onSelect(row.configId)}
      aria-label={intl.formatMessage(messages.viewDetails, {
        name: row.name,
        id: row.configId,
      })}
    >
      {row.name} <span className="small">({row.configId.slice(0, 8)})</span>
    </Button>
  );
  const columns = [
    {
      Header: intl.formatMessage(messages.name),
      accessor: 'name',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => detailsButton(row.original),
    },
    {
      Header: intl.formatMessage(messages.context),
      accessor: 'context',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => contextLabel(row.original, intl),
    },
    {
      Header: intl.formatMessage(messages.version),
      accessor: 'version',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => versionLabel(row.original, intl),
    },
    {
      Header: intl.formatMessage(messages.createdAt),
      accessor: 'createdAt',
      Cell: ({ value }: { value: string; }) => intl.formatDate(value),
    },
    {
      Header: intl.formatMessage(messages.updatedAt),
      accessor: 'updatedAt',
      Cell: ({ value }: { value: string; }) => intl.formatDate(value),
    },
    {
      Header: intl.formatMessage(messages.access),
      accessor: 'canManage',
      Cell: ({ row }: { row: { original: CatalogRow; }; }) => accessLabel(row.original, intl),
    },
  ];
  return (
    <>
      <ButtonGroup className="mb-3">
        {(['list', 'grid'] as const).map(mode => (
          <Button
            key={mode}
            variant="outline-primary"
            aria-pressed={view === mode}
            onClick={() => setView(mode)}
          >
            {intl.formatMessage(messages[mode])}
          </Button>
        ))}
      </ButtonGroup>
      <DataTable data={rows} columns={columns} itemCount={rows.length}>
        {view === 'list' ?
          <DataTable.Table /> :
          (
            <CardView
              CardComponent={({ original }: { original: CatalogRow; }) => (
                <Card>
                  <Card.Header title={detailsButton(original)} subtitle={contextLabel(original, intl)} />
                  <Card.Section>
                    <dl>
                      <dt>{intl.formatMessage(messages.version)}</dt>
                      <dd>{versionLabel(original, intl)}</dd>
                      <dt>{intl.formatMessage(messages.createdAt)}</dt>
                      <dd>{intl.formatDate(original.createdAt)}</dd>
                      <dt>{intl.formatMessage(messages.updatedAt)}</dt>
                      <dd>{intl.formatDate(original.updatedAt)}</dd>
                      <dt>{intl.formatMessage(messages.access)}</dt>
                      <dd>{accessLabel(original, intl)}</dd>
                    </dl>
                  </Card.Section>
                </Card>
              )}
            />
          )}
      </DataTable>
    </>
  );
}
