import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/meet/booked/'] },
    sitemap: 'https://bywilliaml.com/sitemap.xml',
  }
}
