import { initializeMocks } from '@src/testUtils';
import { MalformedResponseError } from './api';
import { getReusableLtiScopes, getReusableLtiScopesUrl } from './scopePicker';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

beforeEach(() => {
  ({ axiosMock } = initializeMocks());
});

const run = {
  course_key: 'course-v1:edX+CS101+2026',
  org: 'edX',
  course: 'CS101',
  run: '2026',
  display_name: 'Introduction to Programming',
  is_active: true,
  created: '2026-01-01T09:30:00Z',
};

it('maps the delivered orgs and runs metadata contract, including optional org narrowing', async () => {
  const url = getReusableLtiScopesUrl();
  axiosMock.onGet(url).replyOnce(200, { orgs: ['edX', 'MITx'], runs: [run] })
    .onGet(url).replyOnce(200, { orgs: ['edX', 'MITx'], runs: [run] });

  expect(await getReusableLtiScopes()).toEqual({
    orgs: ['edX', 'MITx'],
    runs: [{
      value: run.course_key,
      label: 'Introduction to Programming',
      org: 'edX',
      course: 'CS101',
      run: '2026',
      displayName: 'Introduction to Programming',
      isActive: true,
      created: '2026-01-01T09:30:00Z',
    }],
  });
  expect(axiosMock.history.get[0].params).toBeUndefined();

  expect(await getReusableLtiScopes('edX')).toMatchObject({ orgs: ['edX', 'MITx'] });
  expect(axiosMock.history.get[1].params).toMatchObject({ org: 'edX' });
});

it.each([
  ['a blank display name', { ...run, display_name: '  ' }],
  ['a raw-key display name fallback', { ...run, display_name: run.course_key }],
])('avoids the raw course key when metadata is unavailable: %s', async (_label, metadata) => {
  axiosMock.onGet(getReusableLtiScopesUrl()).reply(200, { orgs: ['edX'], runs: [metadata] });
  const scopes = await getReusableLtiScopes();
  expect(scopes.runs[0]).toMatchObject({
    value: run.course_key,
    label: 'CS101 · 2026',
    displayName: 'CS101 · 2026',
  });
});

it('accepts an archived run with no creation date', async () => {
  axiosMock.onGet(getReusableLtiScopesUrl()).reply(200, {
    orgs: ['edX'],
    runs: [{ ...run, is_active: false, created: null }],
  });
  expect((await getReusableLtiScopes()).runs[0]).toMatchObject({ isActive: false, created: null });
});

it.each([
  ['a non-object body', null],
  ['missing orgs', { runs: [] }],
  ['missing runs', { orgs: [] }],
  ['non-array orgs', { orgs: {}, runs: [] }],
  ['a blank org', { orgs: [' '], runs: [] }],
  ['non-array runs', { orgs: [], runs: {} }],
  ['a run without course_key', { orgs: [], runs: [{ ...run, course_key: undefined }] }],
  ['a run without org', { orgs: [], runs: [{ ...run, org: '' }] }],
  ['a run without course', { orgs: [], runs: [{ ...run, course: undefined }] }],
  ['a run without run', { orgs: [], runs: [{ ...run, run: ' ' }] }],
  ['a run without display_name', { orgs: [], runs: [{ ...run, display_name: undefined }] }],
  ['a run with non-string display_name', { orgs: [], runs: [{ ...run, display_name: 42 }] }],
  ['a run without is_active', { orgs: [], runs: [{ ...run, is_active: undefined }] }],
  ['a run with non-boolean is_active', { orgs: [], runs: [{ ...run, is_active: 'true' }] }],
  ['a run with non-string created', { orgs: [], runs: [{ ...run, created: 20260101 }] }],
  ['a run with an invalid created date', { orgs: [], runs: [{ ...run, created: 'not-a-date' }] }],
])('rejects malformed scope responses: %s', async (_label, body) => {
  axiosMock.onGet(getReusableLtiScopesUrl()).reply(200, body);
  await expect(getReusableLtiScopes()).rejects.toBeInstanceOf(MalformedResponseError);
});
