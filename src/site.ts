export const SITE = {
  title: 'Yeşil Köşe',
  description: 'Bitki bakımı, saksı bitkileri ve bahçe üzerine yazılar.',
  categories: ['İç Mekân Bitkileri', 'Sukulent & Kaktüs', 'Bakım Rehberi', 'Bahçe', 'Şifalı Bitkiler'],
};

export const slugify = (s: string) =>
  s.toLocaleLowerCase('tr')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u')
    .replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/â/g, 'a')
    .replace(/&/g, 've').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
