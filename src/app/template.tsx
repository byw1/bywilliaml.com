import { PageTurn } from '@/components/ui/page-turn'

// A template, not a layout: it is replaced on every navigation, which is what
// lets the old page turn away from the new one.
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTurn>{children}</PageTurn>
}
