'use client'

import { LETTER_RECORDING } from '@/components/about/recordings'
import { ParchmentLetter } from '@/components/ui/parchment-letter'

/** William's letter. A client component so ParchmentLetter can walk the text and ink it word by word. */
export function AboutLetter() {
  return (
    <ParchmentLetter recording={LETTER_RECORDING}>
      <div className="space-y-4 text-[22px] leading-[1.45] sm:text-[26px] xl:text-[28px]">
        <p>
          I was born in 2000, and honestly, I&apos;m still figuring out my life. I&apos;ve had a lot of unique
          experiences that shaped who I am — and it&apos;s honestly a pretty wild ride.
        </p>
        <p>
          It&apos;s everything from being 13 years old and running the largest Skyblock server, to something as rough
          as getting expelled from middle school, to leaving high school and graduating a year early.
        </p>
        <p>
          I ran a business networking club that interviewed leaders at companies like Dave&apos;s Hot Chicken and grew
          to over 100,000 members on Clubhouse. I launched my first real successful business at 19 years old,
          surpassing $100,000 in the first 16 days. I&apos;ve helped a multitude of friends in varying capacities
          launch multi-six and even a few multi-seven figure businesses.
        </p>
        <p>
          To get a better understanding of who I am, I&apos;d definitely recommend reading my{' '}
          <a
            href="https://bywilliaml.substack.com/archive"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[#2b1b0c]/50 decoration-2 underline-offset-4 transition-colors hover:text-[#7a4a1c]"
          >
            blog
          </a>
          . But here&apos;s some more things about me.
        </p>
      </div>
    </ParchmentLetter>
  )
}
