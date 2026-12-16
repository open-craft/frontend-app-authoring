import { IntlShape } from '@edx/frontend-platform/i18n';
import { Business, InfoOutline, Language, School } from '@openedx/paragon/icons';
import { CatalogRow } from './data/types';
import messages from './messages';

export const shortConfigId = (row: CatalogRow): string => row.configId.slice(0, 8);

export const nameLabel = (row: CatalogRow, intl: IntlShape): string => {
  const name = row.name ?? '';
  return name.trim() ? name : intl.formatMessage(messages.unnamedConfiguration);
};

export const contextIcon = (row: CatalogRow) => {
  if (!row.context) {
    return InfoOutline;
  }
  return { course: School, organization: Business, site: Language }[row.context.type];
};

const contextName = (row: CatalogRow): string | null => {
  if (typeof row.context?.name !== 'string') {
    return null;
  }
  const name = row.context.name.trim();
  return name || null;
};

export const contextLabel = (row: CatalogRow, intl: IntlShape): string => {
  if (!row.context) {
    return intl.formatMessage(messages.needsConfiguration);
  }
  return contextName(row) ?? intl.formatMessage(messages[row.context.type]);
};

export const contextTooltip = (row: CatalogRow, intl: IntlShape): string => {
  if (!row.context) {
    return intl.formatMessage(messages.needsConfiguration);
  }
  if (row.context.type === 'course') {
    return intl.formatMessage(messages.contextTooltipCourse, {
      name: contextName(row) ?? intl.formatMessage(messages.course),
    });
  }
  if (row.context.type === 'organization') {
    return intl.formatMessage(messages.contextTooltipOrganization, {
      name: contextName(row) ?? intl.formatMessage(messages.organization),
    });
  }
  return intl.formatMessage(messages.contextTooltipSite, {
    name: contextName(row) ?? intl.formatMessage(messages.learningSite),
  });
};

export const versionLabel = (row: CatalogRow, intl: IntlShape): string =>
  row.version ? (row.version === 'lti_1p1' ? 'LTI 1.1' : 'LTI 1.3') : intl.formatMessage(messages.needsConfiguration);

export const accessLabel = (row: CatalogRow, intl: IntlShape): string =>
  intl.formatMessage(
    messages[!row.context || !row.version ? 'needsConfiguration' : row.canManage ? 'canManage' : 'readOnly'],
  );
