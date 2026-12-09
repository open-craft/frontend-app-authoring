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
  public_key: {
    id: 'reusable-lti.public_key',
    defaultMessage: 'Public key',
    description: 'Tool key supplied as a public key.',
  },
  keyset_url: {
    id: 'reusable-lti.keyset_url',
    defaultMessage: 'Key set URL',
    description: 'Tool keys supplied by a key set URL.',
  },
  iframe: {
    id: 'reusable-lti.iframe',
    defaultMessage: 'Inline frame',
    description: 'Tool opens embedded in the course.',
  },
  modal: {
    id: 'reusable-lti.modal',
    defaultMessage: 'Modal window',
    description: 'Tool opens in a modal window.',
  },
  new_window: {
    id: 'reusable-lti.new_window',
    defaultMessage: 'New window',
    description: 'Tool opens in a new browser window.',
  },
  disabled: {
    id: 'reusable-lti.disabled',
    defaultMessage: 'Disabled',
    description: 'Assignment and Grade Services disabled.',
  },
  declarative: {
    id: 'reusable-lti.declarative',
    defaultMessage: 'Declarative',
    description: 'Declarative Assignment and Grade Services mode.',
  },
  programmatic: {
    id: 'reusable-lti.programmatic',
    defaultMessage: 'Programmatic',
    description: 'Programmatic Assignment and Grade Services mode.',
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
    description: 'Button to retry a failed catalog or detail request.',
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
  configurationId: {
    id: 'reusable-lti.configurationId',
    defaultMessage: 'Configuration ID',
    description: 'The reusable configuration UUID, not the client or deployment ID.',
  },
  context: {
    id: 'reusable-lti.context',
    defaultMessage: 'Context',
    description: 'Creation scope shown for a reusable configuration.',
  },
  version: {
    id: 'reusable-lti.version',
    defaultMessage: 'LTI version',
    description: 'LTI protocol version label.',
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
  access: {
    id: 'reusable-lti.access',
    defaultMessage: 'Access',
    description: 'Per-row management authority returned by the CMS.',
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
  actions: {
    id: 'reusable-lti.actions',
    defaultMessage: 'Actions',
    description: 'Column containing the explicit read-only View details action.',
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
  viewDetails: {
    id: 'reusable-lti.viewDetails',
    defaultMessage: 'View details for {name} ({id})',
    description: 'Accessible button name disambiguating duplicate configuration names by UUID.',
  },
  viewDetailsAction: {
    id: 'reusable-lti.viewDetailsAction',
    defaultMessage: 'View details',
    description: 'Visible label for opening the read-only configuration detail drawer.',
  },
  details: {
    id: 'reusable-lti.details',
    defaultMessage: 'Configuration details',
    description: 'Heading for the read-only reusable configuration drawer.',
  },
  close: {
    id: 'reusable-lti.close',
    defaultMessage: 'Close details',
    description: 'Button closing the configuration drawer.',
  },
  readiness: {
    id: 'reusable-lti.readiness',
    defaultMessage: 'Saved · Not yet available for launches',
    description: 'Exact readiness label for the authoring-only release; no runtime integration yet.',
  },
  copyId: {
    id: 'reusable-lti.copyId',
    defaultMessage: 'Copy configuration ID',
    description: 'Copies only the reusable configuration UUID.',
  },
  copied: {
    id: 'reusable-lti.copied',
    defaultMessage: 'Configuration ID copied.',
    description: 'Success status after copying the configuration UUID.',
  },
  copyFailed: {
    id: 'reusable-lti.copyFailed',
    defaultMessage: 'Could not copy the configuration ID. Select and copy the ID manually.',
    description: 'Clipboard failure message, including unavailable browser clipboard access.',
  },
  detailMissing: {
    id: 'reusable-lti.detailMissing',
    defaultMessage: 'This configuration is no longer available to you.',
    description: 'A detail 404 is a missing or invisible row, not site unavailability.',
  },
  detailFailed: {
    id: 'reusable-lti.detailFailed',
    defaultMessage: 'Configuration details could not be loaded. Please try again.',
    description: 'Retryable error in the detail drawer.',
  },
  notProvided: {
    id: 'reusable-lti.notProvided',
    defaultMessage: 'Not provided',
    description: 'A missing, blank or empty API value; never invent a default.',
  },
  unknownValue: {
    id: 'reusable-lti.unknownValue',
    defaultMessage: 'Not recognized',
    description: 'A stored setting value this release does not know; the raw protocol token is never shown.',
  },
  yes: {
    id: 'reusable-lti.yes',
    defaultMessage: 'Yes',
    description: 'A true stored configuration setting.',
  },
  no: {
    id: 'reusable-lti.no',
    defaultMessage: 'No',
    description: 'A false stored configuration setting.',
  },
  pagination: {
    id: 'reusable-lti.pagination',
    defaultMessage: 'Configuration pages',
    description: 'Accessible label for catalog pagination navigation.',
  },
  description: {
    id: 'reusable-lti.description',
    defaultMessage: 'Description',
    description: 'Description of the reusable configuration.',
  },
  launchUrl: {
    id: 'reusable-lti.launchUrl',
    defaultMessage: 'Tool launch URL',
    description: 'Tool-owned launch URL, not a platform setup endpoint.',
  },
  oidcUrl: {
    id: 'reusable-lti.oidcUrl',
    defaultMessage: 'Tool OIDC login URL',
    description: 'Tool-owned login initiation URL, not a platform setup endpoint.',
  },
  redirectUris: {
    id: 'reusable-lti.redirectUris',
    defaultMessage: 'Tool redirect URIs',
    description: 'Stored tool redirect URIs.',
  },
  toolKeyMode: {
    id: 'reusable-lti.toolKeyMode',
    defaultMessage: 'Tool key mode',
    description: 'Method used to supply the tool public key.',
  },
  toolKeyConfigured: {
    id: 'reusable-lti.toolKeyConfigured',
    defaultMessage: 'Tool key configured',
    description: 'Stored key presence, not validity or launch readiness.',
  },
  clientId: {
    id: 'reusable-lti.clientId',
    defaultMessage: 'Client ID',
    description: 'Read-only LTI 1.3 client identity, not the configuration UUID.',
  },
  deploymentId: {
    id: 'reusable-lti.deploymentId',
    defaultMessage: 'Deployment ID',
    description: 'Read-only LTI 1.3 deployment identity, not the configuration UUID.',
  },
  deepLinkingEnabled: {
    id: 'reusable-lti.deepLinkingEnabled',
    defaultMessage: 'Deep Linking enabled',
    description: 'Stored LTI Advantage service setting.',
  },
  deepLinkingLaunchUrl: {
    id: 'reusable-lti.deepLinkingLaunchUrl',
    defaultMessage: 'Tool Deep Linking launch URL',
    description: 'Tool-owned URL for content selection.',
  },
  agsMode: {
    id: 'reusable-lti.agsMode',
    defaultMessage: 'Assignment and Grade Services mode',
    description: 'Stored LTI Advantage grade service mode.',
  },
  nrpsEnabled: {
    id: 'reusable-lti.nrpsEnabled',
    defaultMessage: 'Names and Role Provisioning enabled',
    description: 'Stored LTI Advantage roster service setting.',
  },
  displayName: {
    id: 'reusable-lti.displayName',
    defaultMessage: 'Placement display name',
    description: 'Stored default placement display name.',
  },
  enableGrading: {
    id: 'reusable-lti.enableGrading',
    defaultMessage: 'Grading enabled',
    description: 'Stored grading default.',
  },
  gradeWeight: {
    id: 'reusable-lti.gradeWeight',
    defaultMessage: 'Grade weight',
    description: 'Stored placement grade weight.',
  },
  acceptGradesAfterDueDate: {
    id: 'reusable-lti.acceptGradesAfterDueDate',
    defaultMessage: 'Accept grades after due date',
    description: 'Stored placement grading default.',
  },
  openToolIn: {
    id: 'reusable-lti.openToolIn',
    defaultMessage: 'Open tool in',
    description: 'Stored launch presentation default.',
  },
  inlineHeight: {
    id: 'reusable-lti.inlineHeight',
    defaultMessage: 'Inline height (pixels)',
    description: 'Stored inline iframe height.',
  },
  modalHeight: {
    id: 'reusable-lti.modalHeight',
    defaultMessage: 'Modal height (%)',
    description: 'Stored modal height percentage.',
  },
  modalWidth: {
    id: 'reusable-lti.modalWidth',
    defaultMessage: 'Modal width (%)',
    description: 'Stored modal width percentage.',
  },
  launchButtonText: {
    id: 'reusable-lti.launchButtonText',
    defaultMessage: 'Launch button text',
    description: 'Stored placement button text; blank means not provided.',
  },
  sendExtraParameters: {
    id: 'reusable-lti.sendExtraParameters',
    defaultMessage: 'Send extra parameters',
    description: 'Stored extra-parameter setting.',
  },
  customParameters: {
    id: 'reusable-lti.customParameters',
    defaultMessage: 'Custom parameters',
    description: 'Stored key=value parameter strings; preserve their case and content.',
  },
  hideExternalTool: {
    id: 'reusable-lti.hideExternalTool',
    defaultMessage: 'Hide external tool',
    description: 'Stored placement visibility default; not a configuration lifecycle state.',
  },
  shareUsername: {
    id: 'reusable-lti.shareUsername',
    defaultMessage: 'Share username',
    description: 'Stored privacy setting.',
  },
  shareFullName: {
    id: 'reusable-lti.shareFullName',
    defaultMessage: 'Share full name',
    description: 'Stored privacy setting.',
  },
  shareEmail: {
    id: 'reusable-lti.shareEmail',
    defaultMessage: 'Share email',
    description: 'Stored privacy setting.',
  },
  dataSharingNotice: {
    id: 'reusable-lti.dataSharingNotice',
    defaultMessage: 'Data sharing notice',
    description: 'Stored privacy notice text.',
  },
  requireUserConfirmation: {
    id: 'reusable-lti.requireUserConfirmation',
    defaultMessage: 'Require user confirmation',
    description: 'Stored privacy confirmation setting.',
  },
});
