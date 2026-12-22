import { ImageResponse } from 'next/og'
import { signatureSrc } from '@/lib/share-image'

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

/** The iPhone home screen icon. iOS rounds the corners itself. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000' }}>
        <img src={signatureSrc('#ffffff', 12)} width={156} height={62} alt="" />
      </div>
    ),
    size,
  )
}
