import { SHARE_SIZE, publicImage, shareImage } from '@/lib/share-image'

export const alt = "William Lee's desk setup in 3D"
export const size = SHARE_SIZE
export const contentType = 'image/png'

export default async function Image() {
  const room = await publicImage('setup/room-preview.jpg')
  return shareImage(
    <div style={{ display: 'flex', width: '100%', height: '100%' }}>
      <img src={room} width={1200} height={982} alt="" style={{ position: 'absolute', top: 0, left: 0 }} />
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          width: '100%',
          padding: '0 64px 44px',
          backgroundImage: 'linear-gradient(180deg, transparent 45%, rgba(0,0,0,0.9))',
        }}
      >
        <div style={{ display: 'flex', fontSize: 100, letterSpacing: -4 }}>My Setup</div>
        <div style={{ display: 'flex', fontSize: 34, color: 'rgba(255,255,255,0.7)' }}>explore it in 3D</div>
      </div>
    </div>,
  )
}
