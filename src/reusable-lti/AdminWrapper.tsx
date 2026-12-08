import { ReactNode } from 'react';
import { Helmet } from 'react-helmet';
import { Container } from '@openedx/paragon';
import { StudioFooterSlot } from '@edx/frontend-component-footer';
import { useIntl } from '@edx/frontend-platform/i18n';
import Header from '@src/header';
import { catalogFailure, useReusableCatalogAvailability } from './data/apiHooks';
import CatalogGateContext from './CatalogGateContext';
import CatalogStatus from './CatalogStatus';
import messages from './messages';

/** Native top-level chrome: no course context or platform header/nav changes. */
export default function AdminWrapper({ children }: { children: ReactNode; }) {
  const intl = useIntl();
  const availability = useReusableCatalogAvailability();
  // A refresh that fails transiently keeps the catalog the user is looking at: only a first load, or an
  // answer that says this user or site has no catalog, replaces it.
  const keepCatalog = availability.data !== undefined
    && (!availability.isError || catalogFailure(availability.error).state === 'unavailable');
  return (
    <>
      <Helmet>
        <title>{intl.formatMessage(messages.title)}</title>
      </Helmet>
      <Header isHiddenMainMenu />
      <Container as="main" size="xl" className="py-4">
        <h1 className="mb-4">{intl.formatMessage(messages.title)}</h1>
        <CatalogGateContext.Provider value>
          {keepCatalog && children}
        </CatalogGateContext.Provider>
        {(!keepCatalog || availability.isError) && (
          <CatalogStatus
            error={availability.error}
            isPending={availability.isPending}
            isFetching={availability.isFetching}
            retry={() => {
              void availability.refetch();
            }}
          />
        )}
      </Container>
      <StudioFooterSlot />
    </>
  );
}
