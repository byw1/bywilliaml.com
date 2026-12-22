import { pageMeta } from '@/lib/page-meta'

export const metadata = pageMeta('Videogames', "What I play when I'm not building.", '/videogames')

export default function VideogamesLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children
}
