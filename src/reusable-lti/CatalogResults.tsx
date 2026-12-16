import { useId } from 'react';
import { Card, CardGrid, Col, Icon, OverlayTrigger, Row, Stack, Tooltip } from '@openedx/paragon';
import { EditCalendar, Extension } from '@openedx/paragon/icons';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CatalogRow, CatalogView } from './data/types';
import {
  accessLabel,
  contextIcon,
  contextLabel,
  contextTooltip,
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

const LIST_CONTEXT_LABEL_MAX_CHARS = 20;

function truncateContextLabel(label: string): string {
  const graphemes = Array.from(
    new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(label),
    ({ segment }) => segment,
  );
  if (graphemes.length <= LIST_CONTEXT_LABEL_MAX_CHARS) {
    return label;
  }
  return `${graphemes.slice(0, LIST_CONTEXT_LABEL_MAX_CHARS).join('')}…`;
}

function ContextLabel({ row, view }: { row: CatalogRow; view: CatalogView; }) {
  const intl = useIntl();
  const tooltipId = useId();
  const fullLabel = contextLabel(row, intl);
  const label = view === 'list' ? truncateContextLabel(fullLabel) : fullLabel;
  const tooltip = contextTooltip(row, intl);
  const isList = view === 'list';
  return (
    <OverlayTrigger
      placement={isList ? 'bottom' : 'top'}
      overlay={<Tooltip id={tooltipId}>{tooltip}</Tooltip>}
    >
      <span
        role="group"
        aria-label={tooltip}
        tabIndex={0}
        className={isList ? 'd-flex align-items-center' : 'd-flex align-items-start'}
      >
        <Icon
          src={contextIcon(row)}
          size="sm"
          className={isList ? 'mr-2 flex-shrink-0' : 'mr-2 mt-1 flex-shrink-0'}
        />
        <span className="text-truncate">{label}</span>
      </span>
    </OverlayTrigger>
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

function CreatedDate({ row, view }: { row: CatalogRow; view: CatalogView; }) {
  const intl = useIntl();
  const tooltipId = useId();
  const label = intl.formatMessage(messages.createdAt);
  return (
    <OverlayTrigger
      placement="top"
      overlay={<Tooltip id={tooltipId}>{label}</Tooltip>}
    >
      <span role="group" aria-label={label} tabIndex={0} className="d-flex align-items-center text-nowrap">
        <Icon
          src={EditCalendar}
          size={view === 'list' ? 'md' : 'xs'}
          className={view === 'list' ? 'mr-2 flex-shrink-0' : 'mr-1 flex-shrink-0'}
        />
        <span className={view === 'grid' ? 'small' : undefined}>{intl.formatDate(row.createdAt)}</span>
      </span>
    </OverlayTrigger>
  );
}

function CatalogCard({ row, view }: { row: CatalogRow; view: CatalogView; }) {
  if (view === 'list') {
    return (
      <Card className="h-100">
        <Card.Section>
          <Row className="align-items-lg-center">
            <Col xs={12} lg={5} className="mb-3 mb-lg-0">
              <ConfigName row={row} />
            </Col>
            <Col xs={12} lg={3} className="mb-3 mb-lg-0 overflow-hidden">
              <ContextLabel row={row} view="list" />
            </Col>
            <Col xs={12} lg={2} className="mb-3 mb-lg-0">
              <VersionAndAccess row={row} />
            </Col>
            <Col xs={12} lg={2}>
              <CreatedDate row={row} view="list" />
            </Col>
          </Row>
        </Card.Section>
      </Card>
    );
  }
  return (
    <Card className="h-100">
      <Card.Header title={<ConfigName row={row} />} subtitle={<ContextLabel row={row} view="grid" />} />
      <Card.Section>
        <div className="mb-3">
          <VersionAndAccess row={row} />
        </div>
        <CreatedDate row={row} view="grid" />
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
