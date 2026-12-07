import { useState } from 'react';
import { Pagination } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { useReusableCatalog } from './data/apiHooks';
import { CatalogQuery } from './data/types';
import CatalogFilters from './CatalogFilters';
import CatalogTable from './CatalogTable';
import CatalogDetailDrawer from './CatalogDetailDrawer';
import CatalogStatus from './CatalogStatus';
import messages from './messages';

export default function CatalogPage() {
  const intl = useIntl();
  const [query, setQuery] = useState<CatalogQuery>({});
  const [selectedId, setSelectedId] = useState<string>();
  const catalog = useReusableCatalog(query);
  const page = catalog.data?.state === 'available' ? catalog.data.page : undefined;
  return (
    <>
      <CatalogFilters
        query={query}
        onApply={setQuery}
        courseKeyError={catalog.data?.state === 'unavailable' ? catalog.data.courseKeyError : undefined}
      />
      {page ?
        (
          <>
            <p role="status">{intl.formatMessage(messages.count, { count: page.count })}</p>
            {page.results.length
              ? <CatalogTable rows={page.results} onSelect={setSelectedId} />
              : <p>{intl.formatMessage(messages.empty)}</p>}
            {page.count > 20 && (
              <Pagination
                pageCount={Math.ceil(page.count / 20)}
                currentPage={query.page ?? 1}
                onPageSelect={(number: number) => setQuery({ ...query, page: number })}
                paginationLabel={intl.formatMessage(messages.pagination)}
              />
            )}
          </>
        ) :
        (
          <CatalogStatus
            result={catalog.data}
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
