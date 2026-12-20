const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const validSlug = value => typeof value === 'string' && value.length <= 140 && SLUG.test(value);
const clean = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';

// Only call with records from the public visibility query. Drafts are never read.
// Store the edge once; expose both directions. A description belongs to the
// declaring entry, so do not repeat directional wording on a reverse link.
export function buildPublishedAssociations(records) {
    const visible = new Map();
    for (const record of records || []) {
        if (validSlug(record?.slug) && record.published &&
            typeof record.published === 'object' && !Array.isArray(record.published) &&
            record.isArchived !== true &&
            (record.publicationStatus === undefined || record.publicationStatus === 'published')) {
            visible.set(record.slug, record.published);
        }
    }
    const graph = new Map([...visible.keys()].map(slug => [slug, new Map()]));
    function connect(from, to, description, direct) {
        const edges = graph.get(from);
        const existing = edges.get(to);
        if (!existing || (direct && !existing.direct)) edges.set(to, {description, direct});
    }
    for (const [source, content] of visible) {
        for (const edge of Array.isArray(content.associations) ? content.associations : []) {
            const target = edge?.targetSlug;
            if (!validSlug(target) || target === source || !visible.has(target)) continue;
            connect(source, target, clean(edge.description, 300), true);
            connect(target, source, '', false);
        }
    }
    return new Map([...graph].map(([slug, edges]) => [slug,
        [...edges].map(([targetSlug, edge]) => {
            const target = visible.get(targetSlug);
            const image = Array.isArray(target.media) ? target.media.find(m => m?.type === 'image' && typeof m.src === 'string') : null;
            return {
                targetSlug,
                title: clean(target.title, 140) || targetSlug,
                displayType: clean(target.displayType, 60),
                description: edge.description,
                ...(image ? {image: {type: 'image', src: clean(image.src, 1000), alt: clean(image.alt, 300)}} : {}),
            };
        })
    ]));
}
