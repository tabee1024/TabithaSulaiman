import { safeMedia, text } from './detailModel.js';

export const isContextCategory = category => category === 'experience' || category === 'communities';

// Keep real, distinct published stills. Never treat a video file as an image.
export function contextStills(project) {
  const seen = new Set();
  return (Array.isArray(project?.media) ? project.media : []).flatMap(item => {
    const src = item?.type === 'image' ? item.src : item?.type === 'video' ? item.poster : '';
    if (!safeMedia(src) || seen.has(src)) return [];
    seen.add(src);
    return [{ src, alt: text(item.alt), caption: text(item.caption) }];
  });
}

export function contextMetadata(project) {
  return [text(project?.role), text(project?.date)].filter(Boolean);
}

// The opening composition already shows the first two photos. Additional
// stills can support the article without repeating the opening spread.
export function contextEvidence(media) {
  const seen = new Set();
  return media.filter(item => {
    if (item.type !== 'image' || seen.has(item.src)) return false;
    seen.add(item.src);
    return true;
  }).slice(media[0]?.type === 'image' ? 2 : 1);
}
