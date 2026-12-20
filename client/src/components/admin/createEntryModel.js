export const ENTRY_TYPES = [
  { value: 'project', label: 'Project' },
  { value: 'case-study', label: 'Case Study' },
  { value: 'experience', label: 'Experience' },
  { value: 'leadership', label: 'Community' },
];

export function slugFromTitle(title) {
  return String(title ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 140).replace(/-+$/, '');
}

export function entryPayload({ title, slug, displayType }) {
  const cleanTitle = String(title ?? '').trim();
  const cleanSlug = String(slug ?? '').trim().toLowerCase();
  if (!cleanTitle || cleanTitle.length > 140) throw new Error('Enter a title of 1–140 characters.');
  if (cleanSlug.length > 140 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
    throw new Error('Use a slug of 1–140 lowercase letters, numbers and single hyphens.');
  }
  if (!ENTRY_TYPES.some(type => type.value === displayType)) throw new Error('Choose a valid entry category.');
  return { slug: cleanSlug, draft: { title: cleanTitle, displayType, featured: false } };
}

export async function createEntry(fields, request = fetch) {
  const payload = entryPayload(fields);
  const response = await request('/api/admin/projects', {
    method: 'POST', credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'X-Portfolio-Admin-Request': '1' },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 409) throw new Error('That slug is already in use, including archived entries. Choose another slug.');
    throw new Error([result.message || `Unable to create entry (HTTP ${response.status}).`, ...(Array.isArray(result.errors) ? result.errors : [])].join(' '));
  }
  if (!result.data?._id) throw new Error('The server did not return the new entry. Refresh the project list before retrying.');
  return result.data;
}
