import { defineMessages } from '@edx/frontend-platform/i18n';

export default defineMessages({
  title: {
    id: 'reusable-lti.title',
    defaultMessage: "Reusable LTI configurations",
    description: "Title of the top-level Studio Admin catalog.",
  },
  loading: {
    id: 'reusable-lti.loading',
    defaultMessage: "Loading configurations…",
    description: "Status while reusable LTI configurations are loading.",
  },
  unsupported: {
    id: 'reusable-lti.unsupported',
    defaultMessage: "Reusable LTI configurations are not available on this site.",
    description: "Direct URL message when the CMS collection endpoint is unavailable.",
  },
  unauthorized: {
    id: 'reusable-lti.unauthorized',
    defaultMessage: "You do not have access to reusable LTI configurations.",
    description: "Direct URL message when the CMS answers HTTP 401 or 403.",
  },
  unavailable: {
    id: 'reusable-lti.unavailable',
    defaultMessage: "Configurations could not be loaded. Please try again.",
    description: "Retryable catalog error, including a lost Studio session.",
  },
  retry: {
    id: 'reusable-lti.retry',
    defaultMessage: "Retry",
    description: "Button to retry a failed catalog or detail request.",
  },
  entryUnavailable: {
    id: 'reusable-lti.entryUnavailable',
    defaultMessage: "Reusable LTI configurations (temporarily unavailable)",
    description: "Disabled catalog entry while the CMS request has a transient failure.",
  },
});
