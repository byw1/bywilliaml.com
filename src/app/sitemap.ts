import type { MetadataRoute } from 'next'

// /date asks not to be indexed, and /meet and /admin are tools, so none are listed.
const PATHS = [
  '/',
  '/about',
  '/projects',
  '/subscribe',
  '/setup',
  '/videogames',
  '/youtube-channels',
  '/charades',
  '/charades/decks',
  '/charades/privacy',
  '/imposter',
  '/imposter/privacy',
  '/blackjack',
]

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((path) => ({ url: `https://bywilliaml.com${path === '/' ? '' : path}` }))
}
