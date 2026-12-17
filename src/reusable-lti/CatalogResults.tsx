import { type ReactNode, useId } from 'react';
import classNames from 'classnames';
import { Badge, Card, CardGrid, Col, Icon, OverlayTrigger, Row, Stack, Tooltip } from '@openedx/paragon';
import { EditCalendar, Extension } from '@openedx/paragon/icons';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CatalogRow, CatalogView } from './data/types';
import {
  contextIcon,
  contextLabel,
  contextTooltip,
  nameLabel,
  shortConfigId,
  shouldShowConfigId,
} from './ConfigurationMetadata';
import messages from './messages';

function AppIconTile() {
  return (
    <Stack
      direction="horizontal"
      className="align-items-center justify-content-center align-self-start bg-white border rounded-lg p-2 flex-shrink-0"
    >
      <Icon src={Extension} size="lg" />
    </Stack>
  );
}

function ConfigName({ row, view, children }: { row: CatalogRow; view: CatalogView; children?: ReactNode; }) {
  const intl = useIntl();
  return (
    <div className={classNames('d-flex', view === 'list' ? 'align-items-center' : 'align-items-start')}>
      <AppIconTile />
      <div
        className={classNames(
          'ml-3 overflow-hidden d-flex flex-column justify-content-center flex-grow-1',
          view === 'grid' && 'align-self-stretch',
        )}
      >
        <h3 className="h4 mb-0 text-break">{nameLabel(row, intl)}</h3>
        {shouldShowConfigId(row) && <div className="small text-muted">({shortConfigId(row)})</div>}
        {children}
      </div>
    </div>
  );
}

function AppDescription({ row, className }: { row: CatalogRow; className?: string; }) {
  const description = row.description?.trim();
  if (!description) {
    return null;
  }
  return <p className={classNames('small mb-0 text-wrap', className)}>{description}</p>;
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
        className={classNames(
          'd-flex align-items-center',
          view === 'grid' && 'pgn__card-footer-text vertical overflow-hidden',
        )}
      >
        <Icon
          src={contextIcon(row)}
          size="sm"
          className="mr-2 flex-shrink-0"
        />
        <span className="text-truncate">{label}</span>
      </span>
    </OverlayTrigger>
  );
}

function CreatedDate({ row, view }: { row: CatalogRow; view: CatalogView; }) {
  const intl = useIntl();
  const tooltipId = useId();
  if (!row.isActive) {
    return <Badge variant="warning">{intl.formatMessage(messages.inactiveStatus)}</Badge>;
  }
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
            <Col xs={12} lg={8} className="mb-3 mb-lg-0">
              <ConfigName row={row} view="list">
                <AppDescription row={row} className="mt-1 text-truncate" />
              </ConfigName>
            </Col>
            <Col xs={12} lg={2} className="mb-3 mb-lg-0 overflow-hidden">
              <ContextLabel row={row} view="list" />
            </Col>
            <Col className="mb-0" xs={12} lg={2}>
              <CreatedDate row={row} view="list" />
            </Col>
          </Row>
        </Card.Section>
      </Card>
    );
  }
  return (
    <Card className="h-100">
      <Card.Header title={<ConfigName row={row} view="grid" />} />
      <Card.Section>
        <AppDescription row={row} className="mb-3" />
      </Card.Section>
      <Card.Footer>
        <ContextLabel row={row} view="grid" />
        <CreatedDate row={row} view="grid" />
      </Card.Footer>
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
