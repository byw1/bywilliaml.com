import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import type { ReactNode } from 'react'
import { SIGNATURE_PATHS } from '@/lib/signature'

/* The link previews people see when a page is texted or posted. Drawn once at build time. */

export const SHARE_SIZE = { width: 1200, height: 630 }

export function signatureSrc(color: string, width = 5) {
  const paths = SIGNATURE_PATHS.map((d) => `<path d="${d}"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="60 30 850 340" width="850" height="340"><g fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>`
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

/** A file from public/, inlined so the renderer never makes a request. */
export async function publicImage(path: string) {
  const type = path.endsWith('.png') ? 'image/png' : 'image/jpeg'
  const data = await readFile(join(process.cwd(), 'public', path))
  return `data:${type};base64,${data.toString('base64')}`
}

export async function shareImage(children: ReactNode, glow = 'rgba(139,92,246,0.28)') {
  const font = await readFile(join(process.cwd(), 'src/assets/Poppins-SemiBold.ttf'))
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          color: '#fff',
          backgroundColor: '#000',
          backgroundImage: `radial-gradient(circle at 50% 0%, ${glow}, transparent 60%)`,
          fontFamily: 'Poppins',
        }}
      >
        {children}
      </div>
    ),
    { ...SHARE_SIZE, fonts: [{ name: 'Poppins', data: font, weight: 600, style: 'normal' }] },
  )
}
