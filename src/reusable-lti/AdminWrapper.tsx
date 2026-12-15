import { ReactNode } from 'react';
import { Helmet } from 'react-helmet';
import { Container } from '@openedx/paragon';
import { StudioFooterSlot } from '@edx/frontend-component-footer';
import { useIntl } from '@edx/frontend-platform/i18n';
import Header from '@src/header';
import messages from './messages';

export default function AdminWrapper({ children }: { children: ReactNode; }) {
  const intl = useIntl();
  return (
    <>
      <Helmet>
        <title>{intl.formatMessage(messages.title)}</title>
      </Helmet>
      <Header isHiddenMainMenu />
      <Container as="main" size="xl" className="py-4">
        {children}
      </Container>
      <StudioFooterSlot />
    </>
  );
}
