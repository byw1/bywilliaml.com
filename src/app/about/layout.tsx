import { pageMeta } from '@/lib/page-meta'

export const metadata = pageMeta('About', "Who I am, how I got here, and the books, games and channels I like.", '/about')

export default function AboutLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}
