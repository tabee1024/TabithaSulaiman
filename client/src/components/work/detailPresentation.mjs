// Presentation only: device silhouettes never substitute for published media.
const profiles = Object.freeze({
  'train-ai-form-corrector': 'phone',
  verychat: 'desktop',
  meditrain: 'simulation',
  'ge-healthcare-vlanbuddy': 'laptop',
  'portfolio-mern': 'browser',
  'csun-nsbe-website': 'browser',
});
export function detailPresentation(id, category) {
  if (category !== 'projects') return 'photo';
  return Object.hasOwn(profiles, id) ? profiles[id] : 'photo';
}
// Numeric-looking outcome values get the large editorial treatment. Words,
// architecture names and labels like "3D" keep the smaller treatment.
export function isNumericOutcome(value) {
  return typeof value === 'string' && /^[<>≤≥~≈]?\s*[+-]?\s*\d+(?:[.,]\d+)*(?:\s*[-–]\s*\d+(?:[.,]\d+)*)?\s*\+?\s*(?:%|ms|s|sec|fps|hz|k|m|x|×|\/\d+|users?|hours?|minutes?|days?|weeks?|months?|years?)?$/i.test(value.trim());
}
