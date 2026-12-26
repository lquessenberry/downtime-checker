/**
 * Copy & compliance guardrails for feature-drop signals (plain JS, no deps).
 * Mirrors Drupal\gs_marketing\Autopilot\BrandRules and adds the feature-drop rules.
 * The pipeline only drafts and queues. It never posts, emails or texts anyone.
 */

export const GLOBALSTATUS = 'globalstatus';
export const QUIETEARTH = 'quietearth';

/** The 9 live app domains and their marketing brand (gs_ads 9-domain brand registry). */
export const APPS = {
  'globalstatus.app': { folder: 'globalstatus', brand: GLOBALSTATUS, label: 'Global Status' },
  'noglobe.app': { folder: 'noglobe', brand: QUIETEARTH, label: 'NoGlobe' },
  'quietearth.app': { folder: 'quietearth', brand: QUIETEARTH, label: 'Quiet Earth' },
  'sdr-mesh.app': { folder: 'sdr-mesh', brand: GLOBALSTATUS, label: 'SDR Mesh' },
  'globalsims.app': { folder: 'globalsims', brand: GLOBALSTATUS, label: 'Global Sims' },
  'globalhistory.app': { folder: 'globalhistory', brand: GLOBALSTATUS, label: 'Global History' },
  'globalbiblehistory.app': { folder: 'globalbiblehistory', brand: GLOBALSTATUS, label: 'Global Bible History' },
  'globalwarhistory.app': { folder: 'globalwarhistory', brand: GLOBALSTATUS, label: 'Global War History' },
  'globalbigfootsightings.app': { folder: 'globalbigfootsightings', brand: GLOBALSTATUS, label: 'Global Bigfoot Sightings' },
};

export const QE_TOPICS = /gang territor|chem(ical)?\s*(\/|and|&)?\s*bio|nuke sim|nuclear weapon|weapons simulator|surveillance atlas|\balpr\b|plate reader|licen[cs]e plate|scanner audio|doomsday/i;
const OSINT = /\bosint\b/i;
const NUKEMAP = /nukemap/i;
const AD_WORDS = /\b(sponsored|advertisement|adsense|adsterra|promo code|paid partnership)\b/i;
const MESH_OVERCLAIM = /off[- ]grid|rf[- ]only|no internet (needed|required)|end[- ]to[- ]end encrypt|fully private|untraceable/i;
const ADDRESS = /\b\d{2,6}\s+[A-Z][a-z]+(\s+[A-Z][a-z]+)?\s+(St|Street|Ave|Avenue|Rd|Road|Blvd|Lane|Ln|Dr|Drive|Ct|Court)\b/;
const INVENTED = /\b(testimonial|trusted by|as seen on|#1 rated|award[- ]winning|\d[\d,.]*\+?\s+(happy\s+)?(users|customers|subscribers|members)|\d(\.\d)?\s*stars?)\b/i;
const FREE_CLAIM = /\b(free|100% free|free forever|no cost)\b/i;
const RACE_TARGET = /\b(race|racial|ethnic(ity)?)\b.{0,30}\b(target|segment|audience)\b|\btarget(ing)?\b.{0,30}\b(race|racial|ethnic)/i;
const CRIME = /\b(crime|gang|arrest|suspect|surveillance)\b/i;

/**
 * Lint one piece of generated copy.
 * @param {string} text
 * @param {{brand?: string, channel?: string, field?: string, sourceText?: string}} ctx
 * @returns {{level: 'block'|'review', code: string, message: string, field?: string}[]}
 */
export function lint(text, ctx = {}) {
  const out = [];
  const t = String(text ?? '');
  const field = ctx.field || 'copy';
  const add = (level, code, message) => out.push({ level, code, message, field });
  if (OSINT.test(t)) add('block', 'osint', 'Never use "OSINT" in generated copy, titles or tags.');
  if (NUKEMAP.test(t)) add('block', 'nukemap', 'Never put "NUKEMAP" in titles, SEO, meta or package names.');
  if (AD_WORDS.test(t)) add('block', 'ad', 'No ads or sponsor lines in posts, emails or notifications.');
  if (ctx.brand === GLOBALSTATUS && QE_TOPICS.test(t)) add('block', 'brand', 'QuietEarth topic in a GlobalStatus draft; route it to QuietEarth / subscriber drip.');
  if (ctx.channel === 'x' && [...t].length > 280) add('block', 'length', 'Over 280 characters for X.');
  if (/mesh/i.test(t) && MESH_OVERCLAIM.test(t)) add('block', 'mesh', 'Mesh messaging is an internet relay: no off-grid, RF-only or encryption claims.');
  if (ADDRESS.test(t)) add('block', 'address', 'Looks like a street address. County level only; never identify a person or address.');
  if (INVENTED.test(t)) add('block', 'invented', 'Never invent counts, testimonials, trust badges or ratings.');
  if (FREE_CLAIM.test(t) && !(ctx.sourceText && FREE_CLAIM.test(ctx.sourceText))) add('block', 'free', 'Unverified "free" claim.');
  if (RACE_TARGET.test(t)) add('block', 'race', 'Never target by race.');
  if (/hiroshima|nagasaki/i.test(t)) add('review', 'memorial', 'Memorial tone only, never a hook. Needs a human read.');
  if (CRIME.test(t)) add('review', 'crime', 'Crime/surveillance content: county level only, never individuals, never by race.');
  return out;
}

export const blocked = (issues) => issues.some((i) => i.level === 'block');

/** Remove banned terms from text taken out of commit messages (never used to strip PyrateRadio). */
export function scrub(text) {
  return String(text ?? '')
    .replace(/\bosint\b/gi, '')
    .replace(/\bnukemap\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.:;)])/g, '$1')
    .trim();
}

/** PyrateRadio mentions present in the source must survive into the drafts. */
export function pyrateKept(sourceText, generatedText) {
  const n = (s) => (String(s).match(/pyrate\s*radio/gi) || []).length;
  return n(sourceText) === 0 || n(generatedText) > 0;
}
