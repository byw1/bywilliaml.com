import { pageMeta } from '@/lib/page-meta'
import { MotionSettings } from '@/components/ui/motion-settings'

export const metadata = pageMeta('Videogames', "What I play when I'm not building.", '/videogames')

export default function VideogamesLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <MotionSettings>{children}</MotionSettings>
}
