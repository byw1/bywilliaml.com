import { SHARE_SIZE, shareImage, signatureSrc } from '@/lib/share-image'

export const alt = "William Lee's signature"
export const size = SHARE_SIZE
export const contentType = 'image/png'

export default function Image() {
  return shareImage(
    <div style={{ display: 'flex', width: '100%', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <img src={signatureSrc('#ffffff')} width={850} height={340} alt="" />
      <div style={{ display: 'flex', marginTop: 28, fontSize: 34, color: 'rgba(255,255,255,0.6)' }}>bywilliaml.com</div>
    </div>,
  )
}
