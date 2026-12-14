import { defineMessages } from '@edx/frontend-platform/i18n';

export default defineMessages({
  invalidPage: {
    id: 'reusable-lti.invalidPage',
    defaultMessage: 'This page is no longer available. Return to the first page to see matching apps.',
    description: 'Catalog pagination is past the last result.',
  },
  firstPage: {
    id: 'reusable-lti.firstPage',
    defaultMessage: 'Go to first page',
    description: 'Recover from an invalid page without clearing filters.',
  },
  title: {
    id: 'reusable-lti.title',
    defaultMessage: 'LTI Apps',
    description: 'Title of the top-level Studio Admin catalog.',
  },
  loading: {
    id: 'reusable-lti.loading',
    defaultMessage: 'Loading configurations…',
    description: 'Status while reusable LTI configurations are loading.',
  },
  unsupported: {
    id: 'reusable-lti.unsupported',
    defaultMessage: 'Reusable LTI configurations are not available on this site.',
    description: 'Direct URL message when the CMS collection endpoint is unavailable.',
  },
  unauthorized: {
    id: 'reusable-lti.unauthorized',
    defaultMessage: 'You do not have access to reusable LTI configurations.',
    description: 'Direct URL message when the CMS answers HTTP 401 or 403.',
  },
  unavailable: {
    id: 'reusable-lti.unavailable',
    defaultMessage: 'Configurations could not be loaded. Please try again.',
    description: 'Retryable catalog error, including a lost Studio session.',
  },
  retry: {
    id: 'reusable-lti.retry',
    defaultMessage: 'Retry',
    description: 'Button to retry a failed catalog request.',
  },
  entryUnavailable: {
    id: 'reusable-lti.entryUnavailable',
    defaultMessage: 'Reusable LTI configurations (temporarily unavailable)',
    description: 'Disabled catalog entry while the CMS request has a transient failure.',
  },
  search: {
    id: 'reusable-lti.search',
    defaultMessage: 'Search by name',
    description: 'Label for the server-side name-only catalog search.',
  },
  searchPlaceholder: {
    id: 'reusable-lti.searchPlaceholder',
    defaultMessage: 'Search',
    description: 'Placeholder for the name-only catalog search input.',
  },
  contextType: {
    id: 'reusable-lti.contextType',
    defaultMessage: 'Creation context',
    description: 'Label for filtering by configuration creation context.',
  },
  allContexts: {
    id: 'reusable-lti.allContexts',
    defaultMessage: 'All contexts',
    description: 'Unfiltered creation context option.',
  },
  course: {
    id: 'reusable-lti.course',
    defaultMessage: 'Course',
    description: 'A course-scoped reusable configuration.',
  },
  organization: {
    id: 'reusable-lti.organization',
    defaultMessage: 'Organization',
    description: 'An organization-scoped reusable configuration.',
  },
  site: {
    id: 'reusable-lti.site',
    defaultMessage: 'Site',
    description: 'A site-scoped reusable configuration.',
  },
  courseKey: {
    id: 'reusable-lti.courseKey',
    defaultMessage: 'Applicable course key',
    description: 'Filter by course applicability, not ownership.',
  },
  courseKeyHelp: {
    id: 'reusable-lti.courseKeyHelp',
    defaultMessage: 'Includes configurations applicable to this course, not only configurations owned by it.',
    description: 'Help for the course applicability filter.',
  },
  courseKeyPlaceholder: {
    id: 'reusable-lti.courseKeyPlaceholder',
    defaultMessage: 'course-v1:…',
    description: 'Placeholder for the course applicability filter.',
  },
  ordering: {
    id: 'reusable-lti.ordering',
    defaultMessage: 'Sort by',
    description: 'Label for server-side catalog ordering.',
  },
  recent: {
    id: 'reusable-lti.recent',
    defaultMessage: 'Recently added',
    description: 'Sort configurations by newest creation date.',
  },
  name: {
    id: 'reusable-lti.name',
    defaultMessage: 'Name',
    description: 'Configuration name label.',
  },
  unnamedConfiguration: {
    id: 'reusable-lti.unnamedConfiguration',
    defaultMessage: 'Unnamed configuration',
    description: 'Fallback name for a legacy configuration stored without a name; the short ID beside it identifies it.',
  },
  nameAsc: {
    id: 'reusable-lti.nameAsc',
    defaultMessage: 'Name A–Z',
    description: 'Alphabetical catalog sort option.',
  },
  updated: {
    id: 'reusable-lti.updated',
    defaultMessage: 'Last updated',
    description: 'Sort configurations by most recent update.',
  },
  empty: {
    id: 'reusable-lti.empty',
    defaultMessage: 'No apps match your filters.',
    description: 'Empty filtered catalog page, not evidence of an unsupported endpoint.',
  },
  noApps: {
    id: 'reusable-lti.noApps',
    defaultMessage: 'No LTI apps yet.',
    description: 'Empty unfiltered catalog page.',
  },
  clearFilters: {
    id: 'reusable-lti.clearFilters',
    defaultMessage: 'Clear filters',
    description: 'Resets the catalog search and filters after no matches.',
  },
  resultsHeading: {
    id: 'reusable-lti.resultsHeading',
    defaultMessage: 'App results',
    description: 'Heading above the catalog results; it receives focus after paging so the new page is announced.',
  },
  showingCount: {
    id: 'reusable-lti.showingCount',
    defaultMessage: 'Showing {first}–{last} of {count}',
    description: 'Range of apps on the current catalog page and the total matching count.',
  },
  list: {
    id: 'reusable-lti.list',
    defaultMessage: 'List view',
    description: 'Button to display configurations as a table.',
  },
  grid: {
    id: 'reusable-lti.grid',
    defaultMessage: 'Grid view',
    description: 'Button to display configurations as cards.',
  },
  context: {
    id: 'reusable-lti.context',
    defaultMessage: 'Context',
    description: 'Creation scope shown for a reusable configuration.',
  },
  createdAt: {
    id: 'reusable-lti.createdAt',
    defaultMessage: 'Created',
    description: 'Creation timestamp of a reusable configuration.',
  },
  updatedAt: {
    id: 'reusable-lti.updatedAt',
    defaultMessage: 'Updated',
    description: 'Last modification timestamp of a reusable configuration.',
  },
  versionAccess: {
    id: 'reusable-lti.versionAccess',
    defaultMessage: 'Version and access',
    description: 'Compact metadata column combining protocol version and management access.',
  },
  dates: {
    id: 'reusable-lti.dates',
    defaultMessage: 'Dates',
    description: 'Compact metadata column combining created and updated timestamps.',
  },
  canManage: {
    id: 'reusable-lti.canManage',
    defaultMessage: 'Can manage',
    description: 'The API allows management of this row; wizard actions ship separately.',
  },
  readOnly: {
    id: 'reusable-lti.readOnly',
    defaultMessage: 'Read only',
    description: 'The API makes this configuration visible but does not permit management.',
  },
  needsConfiguration: {
    id: 'reusable-lti.needsConfiguration',
    defaultMessage: 'Needs configuration',
    description: 'Configuration has no assigned context or protocol version; no edit action is offered.',
  },
  pagination: {
    id: 'reusable-lti.pagination',
    defaultMessage: 'Configuration pages',
    description: 'Accessible label for catalog pagination navigation.',
  },
});
