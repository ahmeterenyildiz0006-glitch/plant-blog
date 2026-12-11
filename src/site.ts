export const SITE = {
  title: 'Green Corner',
  description: 'Houseplant care, succulents, gardening tips and plant guides for every home.',
  categories: ['Houseplants', 'Succulents & Cacti', 'Plant Care', 'Gardening', 'Herbs'],
};

export const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const formatDate = (d: Date) =>
  d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
