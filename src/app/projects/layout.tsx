import { pageMeta } from '@/lib/page-meta'
import { MotionSettings } from '@/components/ui/motion-settings'

export const metadata = pageMeta('Projects', "Side projects I'm building.", '/projects')

export default function ProjectsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <MotionSettings>{children}</MotionSettings>
}
