import { SHARE_SIZE, publicImage, shareImage } from '@/lib/share-image'

export const alt = 'Projects by William Lee'
export const size = SHARE_SIZE
export const contentType = 'image/png'

// Same order as the page.
const ICONS = ['hired', 'recruited', 'comms', 'creators', 'charades', 'imposter']

export default async function Image() {
  const icons = await Promise.all(ICONS.map((name) => publicImage(`projects/${name}.png`)))
  return shareImage(
    <div style={{ display: 'flex', width: '100%', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', fontSize: 120, letterSpacing: -5 }}>Projects</div>
      <div style={{ display: 'flex', fontSize: 34, color: 'rgba(255,255,255,0.6)' }}>things i&apos;ve built</div>
      <div style={{ display: 'flex', marginTop: 64, gap: 28 }}>
        {icons.map((src, i) => (
           
          <img key={ICONS[i]} src={src} width={140} height={140} alt="" style={{ borderRadius: 34 }} />
        ))}
      </div>
    </div>,
  )
}
