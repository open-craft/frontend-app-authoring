import { FormEvent, useState } from 'react';
import { Button, Form } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { CatalogQuery } from './data/types';
import messages from './messages';

export default function CatalogFilters({ query, onApply, courseKeyError }: {
  query: CatalogQuery;
  onApply: (query: CatalogQuery) => void;
  courseKeyError?: string;
}) {
  const intl = useIntl();
  const [filters, setFilters] = useState(query);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onApply({ ...filters, page: 1 });
  };
  return (
    <Form onSubmit={submit}>
      <div className="row">
        <Form.Group controlId="lti-search" className="col-md-6">
          <Form.Label>{intl.formatMessage(messages.search)}</Form.Label>
          <Form.Control
            value={filters.search ?? ''}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
              setFilters({ ...filters, search: event.target.value })}
          />
        </Form.Group>
        <Form.Group controlId="lti-context" className="col-md-6">
          <Form.Label>{intl.formatMessage(messages.contextType)}</Form.Label>
          <Form.Control
            as="select"
            value={filters.contextType ?? ''}
            onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
              setFilters({
                ...filters,
                contextType: (event.target.value || undefined) as CatalogQuery['contextType'],
              })}
          >
            <option value="">{intl.formatMessage(messages.allContexts)}</option>
            {(['course', 'organization', 'site'] as const).map(type => (
              <option key={type} value={type}>{intl.formatMessage(messages[type])}</option>
            ))}
          </Form.Control>
        </Form.Group>
        <Form.Group controlId="lti-course-key" className="col-md-6" isInvalid={!!courseKeyError}>
          <Form.Label>{intl.formatMessage(messages.courseKey)}</Form.Label>
          <Form.Control
            value={filters.courseKey ?? ''}
            aria-invalid={!!courseKeyError}
            aria-describedby={courseKeyError ? 'lti-course-error' : 'lti-course-help'}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
              setFilters({
                ...filters,
                courseKey: event.target.value || undefined,
              })}
          />
          {courseKeyError
            ? <Form.Control.Feedback id="lti-course-error" type="invalid">{courseKeyError}</Form.Control.Feedback>
            : <Form.Text id="lti-course-help">{intl.formatMessage(messages.courseKeyHelp)}</Form.Text>}
        </Form.Group>
        <Form.Group controlId="lti-ordering" className="col-md-6">
          <Form.Label>{intl.formatMessage(messages.ordering)}</Form.Label>
          <Form.Control
            as="select"
            value={filters.ordering ?? 'name'}
            onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
              setFilters({
                ...filters,
                ordering: event.target.value as CatalogQuery['ordering'],
              })}
          >
            {(['name', 'recent', 'updated'] as const).map(order => (
              <option key={order} value={order}>{intl.formatMessage(messages[order])}</option>
            ))}
          </Form.Control>
        </Form.Group>
      </div>
      <Button type="submit" className="mb-4">{intl.formatMessage(messages.apply)}</Button>
    </Form>
  );
}
