import { SHARE_SIZE, publicImage, shareImage, signatureSrc } from '@/lib/share-image'

export const alt = 'About William Lee'
export const size = SHARE_SIZE
export const contentType = 'image/png'

export default async function Image() {
  const photo = await publicImage('avatar.jpg')
  return shareImage(
    <div style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'space-between', padding: '0 90px' }}>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <img src={signatureSrc('rgba(255,255,255,0.75)', 7)} width={300} height={120} alt="" />
        <div style={{ display: 'flex', marginTop: 24, fontSize: 104, letterSpacing: -4 }}>About Me</div>
        <div style={{ display: 'flex', fontSize: 34, color: 'rgba(255,255,255,0.6)' }}>who i am and what i do</div>
      </div>
      <img src={photo} width={330} height={330} alt="" style={{ borderRadius: 165, border: '4px solid rgba(255,255,255,0.2)' }} />
    </div>,
    'rgba(217,179,120,0.35)',
  )
}
