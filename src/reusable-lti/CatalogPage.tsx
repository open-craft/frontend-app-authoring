import { useCallback, useState } from 'react';
import { Button, Pagination } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CATALOG_PAGE_SIZE } from './data/api';
import { catalogFailure, useReusableCatalog } from './data/apiHooks';
import { CatalogQuery, CatalogView } from './data/types';
import CatalogFilters from './CatalogFilters';
import CatalogTable from './CatalogTable';
import CatalogDetailDrawer from './CatalogDetailDrawer';
import CatalogStatus from './CatalogStatus';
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
  const [query, setQuery] = useState<CatalogQuery>({});
  const [view, setView] = useState<CatalogView>('list');
  const [filtersKey, setFiltersKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string>();
  const catalog = useReusableCatalog(query);
  const failure = catalog.isError ? catalogFailure(catalog.error, query) : undefined;
  const page = !failure || failure.state === 'unavailable' ? catalog.data : undefined;
  const hasActiveFilters = Boolean(query.search || query.contextType || query.courseKey);
  const isFilteredEmpty = hasActiveFilters || Boolean(page?.count);

  const updateQuery = useCallback((patch: Partial<CatalogQuery>) => {
    setQuery(previous => ({ ...previous, ...patch, page: 1 }));
  }, []);

  const clearFilters = () => {
    setQuery({});
    setFiltersKey(key => key + 1);
  };

  const retry = () => {
    void catalog.refetch();
  };

  return (
    <>
      <CatalogFilters
        key={filtersKey}
        query={query}
        onChange={updateQuery}
        view={view}
        onViewChange={setView}
        page={page}
        courseKeyError={failure?.state === 'validation' ? failure.courseKeyError : undefined}
      />
      {failure?.state === 'invalidPage' && (
        <div role="status" className="my-4">
          <p>{intl.formatMessage(messages.invalidPage)}</p>
          <Button onClick={() => setQuery(previous => ({ ...previous, page: 1 }))}>
            {intl.formatMessage(messages.firstPage)}
          </Button>
        </div>
      )}
      <CatalogStatus
        failure={failure}
        isPending={catalog.isPending}
        isFetching={catalog.isFetching}
        retry={retry}
      />
      {page && page.results.length > 0 && (
        <>
          <CatalogTable rows={page.results} view={view} onSelect={setSelectedId} />
          {page.count > CATALOG_PAGE_SIZE && (
            <Pagination
              pageCount={Math.ceil(page.count / CATALOG_PAGE_SIZE)}
              currentPage={query.page ?? 1}
              onPageSelect={(number: number) => setQuery({ ...query, page: number })}
              paginationLabel={intl.formatMessage(messages.pagination)}
            />
          )}
        </>
      )}
      {page && !page.results.length && (
        <div className="text-center my-5" role="status">
          <p className="h4">{intl.formatMessage(isFilteredEmpty ? messages.empty : messages.noApps)}</p>
          {isFilteredEmpty && (
            <Button variant="primary" onClick={clearFilters}>
              {intl.formatMessage(messages.clearFilters)}
            </Button>
          )}
        </div>
      )}
      {selectedId && <CatalogDetailDrawer configId={selectedId} onClose={() => setSelectedId(undefined)} />}
    </>
  );
}
