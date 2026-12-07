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
  const intl = useIntl();
  const [query, setQuery] = useState<CatalogQuery>({});
  const [view, setView] = useState<CatalogView>('list');
  const [filtersKey, setFiltersKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string>();
  const catalog = useReusableCatalog(query);
  const failure = catalog.isError ? catalogFailure(catalog.error) : undefined;
  const page = catalog.isError ? undefined : catalog.data;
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
        courseKeyError={failure?.state === 'unavailable' ? failure.courseKeyError : undefined}
      />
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
        (
          <CatalogStatus
            error={catalog.error}
            isPending={catalog.isPending}
            isFetching={catalog.isFetching}
            retry={() => {
              void catalog.refetch();
            }}
          />
        )}
      {selectedId && <CatalogDetailDrawer configId={selectedId} onClose={() => setSelectedId(undefined)} />}
    </>
  );
}
