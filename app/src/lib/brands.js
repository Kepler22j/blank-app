// Brand registry — ONE app, multiple brands resolved by hostname. Pure + testable.
// Phase A of multi-brand: shared engines/API, per-domain identity (name, palette, voice).
export const BRANDS = {
  fundee: {
    id: 'fundee', name: 'ฝันดี', nameEn: 'Fundee',
    tagline: 'ทำนายฝัน · เซียมซี่ · ปฏิทินมงคล',
    domains: ['fundee.com', 'xn--l3cjl4fwa.com'], // ฝันดี.com
    gold: '#c79a3a', maroon: '#3b3f8f', emphasis: 'content',
  },
  worksboon: {
    id: 'worksboon', name: 'งานบุญ', nameEn: 'WorksBoon',
    tagline: 'ทำบุญแทน + proof จริง · ปฏิทินมงคล',
    domains: ['worksboon.com', 'xn--72cm9ae2jpb.com'], // งานบุญ.com
    gold: '#c79a3a', maroon: '#7a1f2b', emphasis: 'merit',
  },
};

export const DEFAULT_BRAND = 'worksboon';

export function getBrand(hostname) {
  const h = String(hostname || '').toLowerCase();
  for (const b of Object.values(BRANDS)) {
    if (b.domains.some((d) => h === d || h.endsWith('.' + d))) return b;
  }
  if (h.includes('fundee')) return BRANDS.fundee; // dev convenience (e.g. fundee.localhost)
  return BRANDS[DEFAULT_BRAND];
}
