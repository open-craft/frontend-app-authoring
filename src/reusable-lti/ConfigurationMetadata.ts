import { IntlShape } from '@edx/frontend-platform/i18n';
import { CatalogRow } from './data/types';
import messages from './messages';

export const contextLabel = (row: CatalogRow, intl: IntlShape): string =>
  row.context
    ? [intl.formatMessage(messages[row.context.type]), row.context.key].filter(Boolean).join(' — ')
    : intl.formatMessage(messages.needsConfiguration);

export const versionLabel = (row: CatalogRow, intl: IntlShape): string =>
  row.version ? (row.version === 'lti_1p1' ? 'LTI 1.1' : 'LTI 1.3') : intl.formatMessage(messages.needsConfiguration);

export const accessLabel = (row: CatalogRow, intl: IntlShape): string =>
  intl.formatMessage(
    messages[!row.context || !row.version ? 'needsConfiguration' : row.canManage ? 'canManage' : 'readOnly'],
  );
