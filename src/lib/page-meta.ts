import type { Metadata } from 'next'

/** Title, description and link-preview text for one page. A page's own opengraph-image file replaces the default picture. */
export function pageMeta(name: string, description: string, path: string): Metadata {
  const title = `${name} — William Lee`
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: 'William Lee', type: 'website', images: ['/opengraph-image'] },
  }
}
