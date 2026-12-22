import { pageMeta } from '@/lib/page-meta'

export const metadata = pageMeta('YouTube Channels', "Channels I watch and recommend.", '/youtube-channels')

export default function YoutubeChannelsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children
}
