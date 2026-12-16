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
    defaultMessage: 'Search apps',
    description: 'Accessible label for the server-side name-only catalog search.',
  },
  searchPlaceholder: {
    id: 'reusable-lti.searchPlaceholder',
    defaultMessage: 'Search apps',
    description: 'Placeholder for the name-only catalog search input.',
  },
  filterApps: {
    id: 'reusable-lti.filterApps',
    defaultMessage: 'Filter apps',
    description: 'Accessible label for the app level filter.',
  },
  allApps: {
    id: 'reusable-lti.allApps',
    defaultMessage: 'All Apps',
    description: 'Unfiltered app level option; includes site-scoped apps.',
  },
  filterStatus: {
    id: 'reusable-lti.filterStatus',
    defaultMessage: 'Filter status',
    description: 'Accessible label for the app lifecycle status filter.',
  },
  allStatus: {
    id: 'reusable-lti.allStatus',
    defaultMessage: 'All Status',
    description: 'Unfiltered app lifecycle status option.',
  },
  activeStatus: {
    id: 'reusable-lti.activeStatus',
    defaultMessage: 'Active',
    description: 'App lifecycle status option for active configurations.',
  },
  inactiveStatus: {
    id: 'reusable-lti.inactiveStatus',
    defaultMessage: 'Inactive',
    description: 'App lifecycle status option for inactive configurations.',
  },
  courseLevel: {
    id: 'reusable-lti.courseLevel',
    defaultMessage: 'Course Level',
    description: 'Filter apps created at course level.',
  },
  orgLevel: {
    id: 'reusable-lti.orgLevel',
    defaultMessage: 'Org Level',
    description: 'Filter apps created at organization level.',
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
  ordering: {
    id: 'reusable-lti.ordering',
    defaultMessage: 'Sort by',
    description: 'Label for server-side catalog ordering.',
  },
  recent: {
    id: 'reusable-lti.recent',
    defaultMessage: 'Recently Added',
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
    defaultMessage: 'Showing {shown} of {count}',
    description: 'Apps visible on the current catalog page and the total matching count.',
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
  contextTooltipCourse: {
    id: 'reusable-lti.contextTooltipCourse',
    defaultMessage: 'Configured for course: {name}',
    description: 'Tooltip for a course-scoped app; names the course it is configured for.',
  },
  contextTooltipOrganization: {
    id: 'reusable-lti.contextTooltipOrganization',
    defaultMessage: 'Configured for {name}',
    description: 'Tooltip for an organization-scoped app; names the organization it is configured for.',
  },
  contextTooltipSite: {
    id: 'reusable-lti.contextTooltipSite',
    defaultMessage: 'Configured for the whole site: {name}',
    description: 'Tooltip for a site-scoped app; names the site it is configured for.',
  },
  createdAt: {
    id: 'reusable-lti.createdAt',
    defaultMessage: 'Created on',
    description: 'Accessible label and tooltip for a configuration creation date shown without a visible label.',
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
  scopeBreadcrumbLabel: {
    id: 'reusable-lti.scopeBreadcrumbLabel',
    defaultMessage: 'App scope',
    description: 'Accessible label for the breadcrumb that selects the catalog scope.',
  },
  learningSite: {
    id: 'reusable-lti.learningSite',
    defaultMessage: 'Learning Site',
    description: 'Root catalog scope showing every app accessible on the learning site.',
  },
  organizationScope: {
    id: 'reusable-lti.organizationScope',
    defaultMessage: 'Organization',
    description: 'Accessible label for the organization scope breadcrumb picker.',
  },
  courseRunScope: {
    id: 'reusable-lti.courseRunScope',
    defaultMessage: 'Course run',
    description: 'Accessible label for the course run scope breadcrumb picker.',
  },
  allOrganizations: {
    id: 'reusable-lti.allOrganizations',
    defaultMessage: 'All Orgs',
    description: 'Breadcrumb option showing apps and course runs for every accessible organization.',
  },
  allCourseRuns: {
    id: 'reusable-lti.allCourseRuns',
    defaultMessage: 'All Course Runs',
    description: 'Breadcrumb option clearing the selected course run while keeping the organization scope.',
  },
  browseAllCourseRuns: {
    id: 'reusable-lti.browseAllCourseRuns',
    defaultMessage: 'Browse all course runs…',
    description: 'Course run menu item that opens the searchable Select Course Run dialog.',
  },
  selectCourseRunDialogTitle: {
    id: 'reusable-lti.selectCourseRunDialogTitle',
    defaultMessage: 'Select Course Run',
    description: 'Title of the dialog used to browse and select a course run scope.',
  },
  searchCourseRuns: {
    id: 'reusable-lti.searchCourseRuns',
    defaultMessage: 'Search course runs',
    description: 'Search field label inside the course run menu and picker dialog.',
  },
  noOrganizations: {
    id: 'reusable-lti.noOrganizations',
    defaultMessage: 'No organizations available.',
    description: 'Empty state in the organization scope picker.',
  },
  noCourseRuns: {
    id: 'reusable-lti.noCourseRuns',
    defaultMessage: 'No course runs',
    description: 'Empty or singleton course run breadcrumb label when no runs are accessible.',
  },
  noMatchingCourseRuns: {
    id: 'reusable-lti.noMatchingCourseRuns',
    defaultMessage: 'No matching course runs',
    description: 'Empty state after searching or filtering the course run menu or dialog.',
  },
  courseRunCount: {
    id: 'reusable-lti.courseRunCount',
    defaultMessage: '{count, plural, one {# course run} other {# course runs}}',
    description: 'Number of matching course runs shown in the Select Course Run dialog.',
  },
  toggleFullscreen: {
    id: 'reusable-lti.toggleFullscreen',
    defaultMessage: 'Toggle Fullscreen',
    description: 'Accessible label for the dialog fullscreen toggle.',
  },
  closeDialog: {
    id: 'reusable-lti.closeDialog',
    defaultMessage: 'Close',
    description: 'Accessible label for closing the Select Course Run dialog.',
  },
  cancel: {
    id: 'reusable-lti.cancel',
    defaultMessage: 'Cancel',
    description: 'Button that closes the Select Course Run dialog without selecting a run.',
  },
  filterCourseRuns: {
    id: 'reusable-lti.filterCourseRuns',
    defaultMessage: 'Filter course runs',
    description: 'Accessible label for the course run active/archived filter.',
  },
  sortCourseRuns: {
    id: 'reusable-lti.sortCourseRuns',
    defaultMessage: 'Sort course runs',
    description: 'Accessible label for the course run sort menu.',
  },
  activeRuns: {
    id: 'reusable-lti.activeRuns',
    defaultMessage: 'Active',
    description: 'Course run filter option for runs that have not ended.',
  },
  archivedRuns: {
    id: 'reusable-lti.archivedRuns',
    defaultMessage: 'Archived',
    description: 'Course run filter option for ended course runs.',
  },
  sortNameAsc: {
    id: 'reusable-lti.sortNameAsc',
    defaultMessage: 'Name A-Z',
    description: 'Course run sort option by name ascending.',
  },
  sortNameDesc: {
    id: 'reusable-lti.sortNameDesc',
    defaultMessage: 'Name Z-A',
    description: 'Course run sort option by name descending.',
  },
  sortNewest: {
    id: 'reusable-lti.sortNewest',
    defaultMessage: 'Newest',
    description: 'Course run sort option by most recent creation date.',
  },
  sortOldest: {
    id: 'reusable-lti.sortOldest',
    defaultMessage: 'Oldest',
    description: 'Course run sort option by oldest creation date.',
  },
  loadingScopeOptions: {
    id: 'reusable-lti.loadingScopeOptions',
    defaultMessage: 'Loading options…',
    description: 'Status inside a scope picker while options load.',
  },
  scopeOptionsError: {
    id: 'reusable-lti.scopeOptionsError',
    defaultMessage: 'Options could not be loaded.',
    description: 'Error inside a scope picker when the picker request fails.',
  },
  pagination: {
    id: 'reusable-lti.pagination',
    defaultMessage: 'Configuration pages',
    description: 'Accessible label for catalog pagination navigation.',
  },
});
