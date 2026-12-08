import { useCallback, useContext, useState } from 'react';
import { hashKey } from '@tanstack/react-query';
import { Button, Pagination } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CATALOG_PAGE_SIZE } from './data/api';
import { catalogFailure, reusableLtiQueryKeys, useReusableCatalog } from './data/apiHooks';
import { CatalogQuery, CatalogView } from './data/types';
import CatalogFilters from './CatalogFilters';
import CatalogTable from './CatalogTable';
import CatalogDetailDrawer from './CatalogDetailDrawer';
import CatalogGateContext from './CatalogGateContext';
import CatalogStatus from './CatalogStatus';
import messages from './messages';

const gateQuery = hashKey(reusableLtiQueryKeys.list());

export default function CatalogPage() {
  const intl = useIntl();
  const [query, setQuery] = useState<CatalogQuery>({});
  const [view, setView] = useState<CatalogView>('list');
  const [filtersKey, setFiltersKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string>();
  const catalog = useReusableCatalog(query);
  const failure = catalog.isError ? catalogFailure(catalog.error, query) : undefined;
  const page = !failure || failure.state === 'unavailable' ? catalog.data : undefined;
  // The gate above renders the status of the default query; repeating it here would show two alerts,
  // each with its own Retry, for one failed request.
  const sharesGateQuery = hashKey(reusableLtiQueryKeys.list(query)) === gateQuery;
  const gateRendersStatus = useContext(CatalogGateContext) && sharesGateQuery;
  const hasActiveFilters = Boolean(query.search || query.contextType || query.courseKey);
  // A page past the end is an empty result the user must navigate out of, not an empty catalog.
  const isFilteredEmpty = hasActiveFilters || Boolean(page?.count);

  const updateQuery = useCallback((patch: Partial<CatalogQuery>) => {
    setQuery(previous => ({ ...previous, ...patch, page: 1 }));
  }, []);

  const clearFilters = () => {
    setQuery({});
    setFiltersKey(key => key + 1);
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
      {page && catalog.isError && !gateRendersStatus && (
        <CatalogStatus error={catalog.error} isPending={false} isFetching={catalog.isFetching}
          retry={() => { void catalog.refetch(); }} />
      )}
      {page ?
        (
          page.results.length ?
            (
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
            ) :
            (
              <div className="text-center my-5" role="status">
                <p className="h4">{intl.formatMessage(isFilteredEmpty ? messages.empty : messages.noApps)}</p>
                {isFilteredEmpty && (
                  <Button variant="primary" onClick={clearFilters}>
                    {intl.formatMessage(messages.clearFilters)}
                  </Button>
                )}
              </div>
            )
        ) :
        (failure?.state !== 'validation' && failure?.state !== 'invalidPage' && (
          <CatalogStatus
            error={catalog.error}
            isPending={catalog.isPending}
            isFetching={catalog.isFetching}
            retry={() => {
              void catalog.refetch();
            }}
          />
        ))}
      {selectedId && <CatalogDetailDrawer configId={selectedId} onClose={() => setSelectedId(undefined)} />}
    </>
  );
}
