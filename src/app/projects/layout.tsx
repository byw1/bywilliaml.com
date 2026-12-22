import { pageMeta } from '@/lib/page-meta'

export const metadata = pageMeta('Projects', "Side projects I'm building.", '/projects')

export default function ProjectsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}
