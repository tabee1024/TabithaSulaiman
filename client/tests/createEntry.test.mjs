import test from 'node:test';
import assert from 'node:assert/strict';
import { slugFromTitle, entryPayload, createEntry } from '../src/components/admin/createEntryModel.js';
const fields = { title: ' New Community ', slug: 'new-community', displayType: 'leadership' };
const response = (status, data) => ({ status, ok: status >= 200 && status < 300, json: async () => data });
test('generates a schema-compatible slug', () => {
  assert.equal(slugFromTitle('  Café & Design / 2026! '), 'cafe-design-2026');
  assert.equal(slugFromTitle('!'), '');
  assert.ok(slugFromTitle('a'.repeat(200)).length <= 140);
});
test('preserves the existing leadership database value for Community', () => {
  assert.deepEqual(entryPayload(fields), { slug: 'new-community', draft: { title: 'New Community', displayType: 'leadership', featured: false } });
  for (const displayType of ['project', 'case-study', 'experience']) assert.equal(entryPayload({...fields, displayType}).draft.displayType, displayType);
});
test('rejects invalid titles, slugs and categories', () => {
  for (const change of [{title:' '}, {title:'x'.repeat(141)}, {slug:'bad slug'}, {slug:'bad--slug'}, {slug:''}, {displayType:'community'}]) assert.throws(() => entryPayload({...fields, ...change}));
});
test('sends authenticated draft-only request and returns created entry', async () => {
  const project = {_id:'new-id', slug:fields.slug, publicationStatus:'draft'};
  const result = await createEntry(fields, async (url, options) => {
    assert.equal(url, '/api/admin/projects'); assert.equal(options.method, 'POST'); assert.equal(options.credentials, 'include'); assert.equal(options.headers['X-Portfolio-Admin-Request'], '1'); assert.deepEqual(JSON.parse(options.body), entryPayload(fields));
    return response(201, {data:project});
  });
  assert.equal(result, project);
});
test('reports duplicate slugs without retrying or publishing', async () => {
  let calls = 0;
  await assert.rejects(createEntry(fields, async () => { calls++; return response(409, {}); }), /already in use/);
  assert.equal(calls, 1);
});
test('reports validation and malformed success responses', async () => {
  await assert.rejects(createEntry(fields, async () => response(400,{message:'Invalid fields',errors:['Invalid category']})), /Invalid category/);
  await assert.rejects(createEntry(fields, async () => response(201,{})), /Refresh the project list/);
});
