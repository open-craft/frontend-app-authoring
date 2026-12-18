import { useState } from 'react';
import { Button, Pagination } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CATALOG_PAGE_SIZE } from './data/api';
import { catalogFailure, useReusableCatalog } from './data/apiHooks';
import { CatalogView } from './data/types';
import CatalogFilters from './CatalogFilters';
import CatalogScopeBreadcrumb from './CatalogScopeBreadcrumb';
import CatalogResults from './CatalogResults';
import CatalogStatus from './CatalogStatus';
import { useCatalogNavigation } from './useCatalogNavigation';
import messages from './messages';

export default function CatalogPage() {
  const intl = useIntl();
  const navigation = useCatalogNavigation();
  const [view, setView] = useState<CatalogView>('list');
  // A latch: the controls appear with the first page and then stay mounted, which is what preserves
  // the search, filters and page through a refresh, including a refused one.
  const [hasLoadedCatalog, setHasLoadedCatalog] = useState(false);
  // The only catalog request follows the query on screen, so a background refresh of a list the
  // user has navigated away from can neither answer for this view nor unmount it.
  const catalog = useReusableCatalog(navigation.query, navigation.scopeReady);
  const failure = catalog.isError ? catalogFailure(catalog.error, navigation.query) : undefined;
  const retry = () => {
    void catalog.refetch();
  };
  if (catalog.data && !hasLoadedCatalog) {
    setHasLoadedCatalog(true);
  }
  const header = (
    <>
      <CatalogScopeBreadcrumb
        scope={navigation.scope}
        onChangeScope={navigation.changeScope}
        orgs={navigation.orgs}
        orgsPending={navigation.orgsPending}
        orgsError={navigation.orgsError}
        onRetryOrgs={navigation.retryScope}
      />
      {navigation.scopeError && (
        <div role="alert" className="my-3">
          <p className="mb-1 text-danger">{intl.formatMessage(messages.scopeOptionsError)}</p>
          <Button size="sm" variant="link" className="p-0" onClick={navigation.retryScope}>
            {intl.formatMessage(messages.retry)}
          </Button>
        </div>
      )}
      <h1 className="mb-4">{intl.formatMessage(messages.title)}</h1>
    </>
  );
  const invalidPageNotice = failure?.state === 'invalidPage' ?
    (
      <div role="status" className="my-4">
        <p>{intl.formatMessage(messages.invalidPage)}</p>
        <Button onClick={() => navigation.selectPage(1)}>{intl.formatMessage(messages.firstPage)}</Button>
      </div>
    ) :
    null;
  // Before the first page there is nothing to control, so a slow or denied direct visit shows the
  // status alone instead of an empty toolbar.
  if (!hasLoadedCatalog) {
    return (
      <>
        {header}
        {invalidPageNotice}
        <CatalogStatus
          failure={failure}
          isPending={!navigation.scopeError && catalog.isPending}
          isFetching={catalog.isFetching}
          retry={retry}
        />
      </>
    );
  }

  // A retryable failure keeps showing the results already loaded; a refusal or rejected query hides them.
  const resultsShown = !failure || failure.state === 'unavailable';
  const page = resultsShown ? catalog.data : undefined;
  const hasActiveFilters = Boolean(navigation.query.search || navigation.query.contextType || navigation.query.status);
  const isFilteredEmpty = hasActiveFilters || Boolean(page?.count);
  const isScopedEmpty = !isFilteredEmpty && navigation.scope.kind !== 'learning-site';
  const emptyMessage = isFilteredEmpty ? messages.empty : isScopedEmpty ? messages.scopedEmpty : messages.noApps;
  const pageCount = Math.ceil((page?.count ?? navigation.count ?? 0) / CATALOG_PAGE_SIZE);
  const showPager = pageCount > 1 && resultsShown;

  const selectPage = (number: number) => {
    navigation.selectPage(number, page?.count);
  };

  return (
    <>
      {header}
      <CatalogFilters
        controls={navigation.filters}
        query={navigation.query}
        onChange={navigation.changeFilters}
        view={view}
        onViewChange={setView}
        page={page}
      />
      <h2 ref={navigation.resultsHeadingRef} tabIndex={-1} className="sr-only">
        {intl.formatMessage(messages.resultsHeading)}
      </h2>
      {invalidPageNotice}
      <CatalogStatus
        failure={failure}
        isPending={catalog.isPending}
        isFetching={catalog.isFetching}
        retry={retry}
      />
      {page && page.results.length > 0 && <CatalogResults rows={page.results} view={view} />}
      {showPager && (
        <Pagination
          className="d-flex justify-content-center"
          pageCount={pageCount}
          currentPage={navigation.query.page ?? 1}
          onPageSelect={selectPage}
          paginationLabel={intl.formatMessage(messages.pagination)}
        />
      )}
      {page && !page.results.length && (
        <div className="text-center my-5" role="status">
          <p className="h4">{intl.formatMessage(emptyMessage)}</p>
          {isFilteredEmpty && (
            <Button variant="primary" onClick={navigation.clearFilters}>
              {intl.formatMessage(messages.clearFilters)}
            </Button>
          )}
        </div>
      )}
    </>
  );
}
