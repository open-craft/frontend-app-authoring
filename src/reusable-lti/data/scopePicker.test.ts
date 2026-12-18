import { initializeMocks } from '@src/testUtils';
import { MalformedResponseError } from './api';
import { getPickerCourses, getPickerCoursesUrl } from './scopePicker';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

beforeEach(() => {
  ({ axiosMock } = initializeMocks());
});

const course = {
  course_key: 'course-v1:edX+CS101+2026',
  org: 'edX',
  number: 'CS101',
  run: '2026',
  display_name: 'Introduction to Programming',
  is_active: true,
  created: '2026-01-01T09:30:00Z',
};

const response = (overrides: Record<string, unknown> = {}) => ({
  count: 1,
  num_pages: 1,
  current_page: 1,
  start: 0,
  next: null,
  previous: null,
  results: {
    courses: [course],
    visible_orgs: ['edX', 'MITx'],
    ...overrides,
  },
});

it('maps Studio v4 picker courses and sends the picker parameters', async () => {
  axiosMock.onGet(getPickerCoursesUrl()).reply(200, response());

  expect(
    await getPickerCourses({
      org: 'edX',
      search: 'programming',
      status: 'active',
      ordering: 'display_name',
      page: 2,
      pageSize: 20,
    }),
  ).toEqual({
    orgs: ['edX', 'MITx'],
    courses: [{
      value: course.course_key,
      label: 'Introduction to Programming',
      org: 'edX',
      course: 'CS101',
      run: '2026',
      displayName: 'Introduction to Programming',
      isActive: true,
      created: '2026-01-01T09:30:00Z',
    }],
    count: 1,
    numPages: 1,
  });
  expect(axiosMock.history.get[0].params).toEqual({
    picker: true,
    org: 'edX',
    search: 'programming',
    active_only: true,
    ordering: 'display_name',
    page: 2,
    page_size: 20,
  });
});

it.each([
  ['a blank display name', { ...course, display_name: '  ' }],
  ['a raw-key display name fallback', { ...course, display_name: course.course_key }],
])('avoids the raw course key when metadata is unavailable: %s', async (_label, metadata) => {
  axiosMock.onGet(getPickerCoursesUrl()).reply(200, response({ courses: [metadata] }));
  const page = await getPickerCourses();
  expect(page.courses[0]).toMatchObject({
    value: course.course_key,
    label: 'CS101 · 2026',
    displayName: 'CS101 · 2026',
  });
});

it('maps archived filters, exact keys, ordering, and pagination defaults', async () => {
  axiosMock.onGet(getPickerCoursesUrl()).reply(
    200,
    response({
      courses: [{ ...course, is_active: false, created: null }],
    }),
  );
  const page = await getPickerCourses({
    courseKey: course.course_key,
    status: 'archived',
    ordering: '-created',
  });
  expect(page.courses[0]).toMatchObject({ isActive: false, created: null });
  expect(axiosMock.history.get[0].params).toEqual({
    picker: true,
    course_key: course.course_key,
    archived_only: true,
    ordering: '-created',
    page: 1,
  });
});

it.each([
  ['a non-object body', null],
  ['missing count', { ...response(), count: undefined }],
  ['missing num_pages', { ...response(), num_pages: undefined }],
  ['missing results', { ...response(), results: undefined }],
  ['non-array courses', response({ courses: {} })],
  ['missing visible_orgs', response({ visible_orgs: undefined })],
  ['non-array visible_orgs', response({ visible_orgs: {} })],
  ['a blank org', response({ visible_orgs: [' '] })],
  ['a course without course_key', response({ courses: [{ ...course, course_key: undefined }] })],
  ['a course without org', response({ courses: [{ ...course, org: '' }] })],
  ['a course without number', response({ courses: [{ ...course, number: undefined }] })],
  ['a course without run', response({ courses: [{ ...course, run: ' ' }] })],
  ['a course without display_name', response({ courses: [{ ...course, display_name: undefined }] })],
  ['a course with non-string display_name', response({ courses: [{ ...course, display_name: 42 }] })],
  ['a course without is_active', response({ courses: [{ ...course, is_active: undefined }] })],
  ['a course with non-boolean is_active', response({ courses: [{ ...course, is_active: 'true' }] })],
  ['a course with non-string created', response({ courses: [{ ...course, created: 20260101 }] })],
  ['a course with an invalid created date', response({ courses: [{ ...course, created: 'not-a-date' }] })],
])('rejects malformed picker responses: %s', async (_label, body) => {
  axiosMock.onGet(getPickerCoursesUrl()).reply(200, body);
  await expect(getPickerCourses()).rejects.toBeInstanceOf(MalformedResponseError);
});
