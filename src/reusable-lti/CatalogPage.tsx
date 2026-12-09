import { useState } from 'react';
import { Button, Pagination } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CATALOG_PAGE_SIZE } from './data/api';
import { catalogFailure, useReusableCatalog } from './data/apiHooks';
import { CatalogView } from './data/types';
import CatalogFilters from './CatalogFilters';
import CatalogTable from './CatalogTable';
import CatalogDetailDrawer from './CatalogDetailDrawer';
import CatalogStatus from './CatalogStatus';
import { useCatalogNavigation } from './useCatalogNavigation';
import messages from './messages';

export default function CatalogPage() {
  const catalog = useReusableCatalog();
  const failure = catalog.isError ? catalogFailure(catalog.error) : undefined;
  const retry = () => {
    void catalog.refetch();
  };
  const refused = failure?.state === 'unauthorized' || failure?.state === 'unsupported';
  if (catalog.data && !refused) {
    return <CatalogBrowser />;
  }
  return (
    <CatalogStatus
      failure={failure}
      isPending={catalog.isPending}
      isFetching={catalog.isFetching}
      retry={retry}
    />
  );
}

function CatalogBrowser() {
  const intl = useIntl();
  const navigation = useCatalogNavigation();
  const [view, setView] = useState<CatalogView>('list');
  const [selectedId, setSelectedId] = useState<string>();
  const catalog = useReusableCatalog(navigation.query);
  const failure = catalog.isError ? catalogFailure(catalog.error, navigation.query) : undefined;
  // A retryable failure keeps showing the results already loaded.
  const resultsShown = !failure || failure.state === 'unavailable';
  const page = resultsShown ? catalog.data : undefined;
  const hasActiveFilters = Boolean(
    navigation.query.search || navigation.query.contextType || navigation.query.courseKey,
  );
  const isFilteredEmpty = hasActiveFilters || Boolean(page?.count);
  const pageCount = Math.ceil((page?.count ?? navigation.count ?? 0) / CATALOG_PAGE_SIZE);
  const showPager = pageCount > 1 && resultsShown;

  const selectPage = (number: number) => {
    navigation.selectPage(number, page?.count);
  };

  const retry = () => {
    void catalog.refetch();
  };

  return (
    <>
      <CatalogFilters
        controls={navigation.filters}
        query={navigation.query}
        onChange={navigation.changeFilters}
        view={view}
        onViewChange={setView}
        page={page}
        courseKeyError={failure?.state === 'validation' ? failure.courseKeyError : undefined}
      />
      <h2 ref={navigation.resultsHeadingRef} tabIndex={-1} className="h4 mb-3">
        {intl.formatMessage(messages.resultsHeading)}
      </h2>
      {failure?.state === 'invalidPage' && (
        <div role="status" className="my-4">
          <p>{intl.formatMessage(messages.invalidPage)}</p>
          <Button onClick={() => selectPage(1)}>{intl.formatMessage(messages.firstPage)}</Button>
        </div>
      )}
      <CatalogStatus
        failure={failure}
        isPending={catalog.isPending}
        isFetching={catalog.isFetching}
        retry={retry}
      />
      {page && page.results.length > 0 && <CatalogTable rows={page.results} view={view} onSelect={setSelectedId} />}
      {showPager && (
        <Pagination
          pageCount={pageCount}
          currentPage={navigation.query.page ?? 1}
          onPageSelect={selectPage}
          paginationLabel={intl.formatMessage(messages.pagination)}
        />
      )}
      {page && !page.results.length && (
        <div className="text-center my-5" role="status">
          <p className="h4">{intl.formatMessage(isFilteredEmpty ? messages.empty : messages.noApps)}</p>
          {isFilteredEmpty && (
            <Button variant="primary" onClick={navigation.clearFilters}>
              {intl.formatMessage(messages.clearFilters)}
            </Button>
          )}
        </div>
      )}
      {selectedId && <CatalogDetailDrawer configId={selectedId} onClose={() => setSelectedId(undefined)} />}
    </>
  );
}
