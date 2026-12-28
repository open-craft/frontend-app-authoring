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

function ConfigName({ row, stretch = false, children }: {
  row: CatalogRow;
  stretch?: boolean;
  children?: ReactNode;
}) {
  const intl = useIntl();
  return (
    <div className={classNames('d-flex', stretch ? 'align-items-start' : 'align-items-center')}>
      <AppIconTile />
      <div
        className={classNames(
          'ml-3 overflow-hidden d-flex flex-column justify-content-center flex-grow-1',
          stretch && 'align-self-stretch',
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

function ContextLabel({ row, placement, truncate = false, className }: {
  row: CatalogRow;
  placement: 'top' | 'bottom';
  truncate?: boolean;
  className?: string;
}) {
  const intl = useIntl();
  const tooltipId = useId();
  const fullLabel = contextLabel(row, intl);
  const label = truncate ? truncateContextLabel(fullLabel) : fullLabel;
  const tooltip = contextTooltip(row, intl);
  return (
    <OverlayTrigger
      placement={placement}
      overlay={<Tooltip id={tooltipId}>{tooltip}</Tooltip>}
    >
      <span
        role="group"
        aria-label={tooltip}
        tabIndex={0}
        className={classNames('d-flex align-items-center', className)}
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

function CreatedDate({ row, compact = false }: { row: CatalogRow; compact?: boolean; }) {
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
          size={compact ? 'xs' : 'md'}
          className={classNames('flex-shrink-0', compact ? 'mr-1' : 'mr-2')}
        />
        <span className={classNames({ small: compact })}>{intl.formatDate(row.createdAt)}</span>
      </span>
    </OverlayTrigger>
  );
}

function ListCard({ row }: { row: CatalogRow; }) {
  return (
    <Card className="h-100">
      <Card.Section>
        <Row className="align-items-lg-center">
          <Col xs={12} lg={8} className="mb-3 mb-lg-0">
            <ConfigName row={row}>
              <AppDescription row={row} className="mt-1 text-truncate" />
            </ConfigName>
          </Col>
          <Col xs={12} lg={2} className="mb-3 mb-lg-0 overflow-hidden">
            <ContextLabel row={row} placement="bottom" truncate />
          </Col>
          <Col className="mb-0" xs={12} lg={2}>
            <CreatedDate row={row} />
          </Col>
        </Row>
      </Card.Section>
    </Card>
  );
}

function GridCard({ row }: { row: CatalogRow; }) {
  return (
    <Card className="h-100">
      <Card.Header title={<ConfigName row={row} stretch />} />
      <Card.Section>
        <AppDescription row={row} className="mb-3" />
      </Card.Section>
      <Card.Footer>
        <ContextLabel row={row} placement="top" className="pgn__card-footer-text vertical overflow-hidden" />
        <CreatedDate row={row} compact />
      </Card.Footer>
    </Card>
  );
}

export default function CatalogResults({ rows, view }: {
  rows: CatalogRow[];
  view: CatalogView;
}) {
  const intl = useIntl();
  const isList = view === 'list';
  const ResultCard = isList ? ListCard : GridCard;
  const columnSizes = isList ? { xs: 12 } : { xs: 12, sm: 6, md: 4, lg: 3 };

  return (
    <section aria-label={intl.formatMessage(messages.resultsHeading)}>
      <CardGrid columnSizes={columnSizes}>
        {rows.map(row => <ResultCard key={row.configId} row={row} />)}
      </CardGrid>
    </section>
  );
}
