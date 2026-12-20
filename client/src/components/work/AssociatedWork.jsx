import { useState } from 'react';
import { Link } from 'react-router-dom';
import { categories, categoryOf } from './archiveModel';
import { safeMedia } from './detailModel';


function RelatedImage({ image, title }) {
    const [failed, setFailed] = useState(false);
    if (!image || !safeMedia(image.src) || failed) return null;
    return <img className="ts-associated-image" src={image.src} alt={image.alt || `${title} preview`} loading="lazy" onError={() => setFailed(true)} />;
}

export default function AssociatedWork({ project, returnTo }) {
    const entries = [...new Map((Array.isArray(project.associations) ? project.associations : [])
        .filter(item => typeof item?.targetSlug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.targetSlug) && item.targetSlug !== String(project.id))
        .map(item => [item.targetSlug, item])).values()];
    if (!entries.length) return null;
    return <section className="ts-associated" aria-labelledby="ts-associated-title">
        <h2 id="ts-associated-title">Associated with</h2>
        <ul className="ts-associated-list">
            {entries.map(entry => {
                const category = categories.find(item => item.value === categoryOf(entry.displayType));
                return <li key={entry.targetSlug}>
                    <Link className="ts-associated-link" to={`/projects/${encodeURIComponent(entry.targetSlug)}`} state={{archiveReturn: returnTo}}>
                        <RelatedImage key={entry.image?.src} image={entry.image} title={entry.title || entry.targetSlug} />
                        <span className="ts-associated-copy">
                            {category && category.value !== 'all' && <span className="ts-associated-category">{category.label}</span>}
                            <strong>{entry.title || entry.targetSlug}</strong>
                            {entry.description && <span className="ts-associated-description">{entry.description}</span>}
                        </span>
                        <span className="ts-associated-arrow" aria-hidden="true">↗</span>
                    </Link>
                </li>;
            })}
        </ul>
    </section>;
}
