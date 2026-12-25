import type { MetadataRoute } from 'next'
import { PROJECTS } from '@/lib/projects'

// /date asks not to be indexed, and /meet and /admin are tools, so none are listed.
const PATHS = [
  '/',
  '/about',
  '/projects',
  ...PROJECTS.map(({ slug }) => `/projects/${slug}`),
  '/subscribe',
  '/setup',
  '/videogames',
  '/youtube-channels',
  '/charades',
  '/charades/decks',
  '/charades/gallery',
  '/charades/privacy',
  '/charades/support',
  '/imposter',
  '/imposter/privacy',
  '/blackjack',
]

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((path) => ({ url: `https://bywilliaml.com${path === '/' ? '' : path}` }))
}
