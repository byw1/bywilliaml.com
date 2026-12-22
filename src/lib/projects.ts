import type { RepoRef } from './github'

export interface ProjectStory {
  problem: string[]
  built: { title: string; body: string }[]
  now: string[]
}

export interface Project {
  /** The story page's address, /projects/<slug>. Also names its video and still in public/projects/videos. */
  slug: string
  /** Product name, used as the card's wordmark. */
  name: string
  /** Only set once it actually serves: a card without href renders as a non-link. */
  href?: string
  /** One or two lines on what it does. Clamped so every card stays the same size. */
  tagline: string
  status: 'live' | 'building' | 'soon'
  /** Short label overriding the default status pill text, e.g. "iPhone · soon". */
  statusLabel?: string
  /** [from, to] accent stops for the glow and border light. */
  accent: [string, string]
  /** Square app icon. */
  icon: string
  tags: string[]
  /** Public GitHub repo, for the live stars and last update. */
  repo?: RepoRef
  /** What the looping video shows, for people who can't see it. */
  videoAlt: string
  story: ProjectStory
}

/**
 * Every project, in display order. Taglines and stories use only what each
 * product's own site and README say. Don't add numbers or results William
 * hasn't confirmed.
 */
export const PROJECTS: Project[] = [
  {
    slug: 'hired',
    name: 'Hired',
    href: 'https://hired.tools',
    status: 'live',
    tagline: 'The ATS for applicants. Theirs keeps a record on you; this one keeps the record on them.',
    accent: ['#e4e4e7', '#71717a'],
    icon: '/projects/hired.png',
    tags: ['web', 'self-host'],
    repo: { owner: 'shifulaboratories', name: 'Hired' },
    videoAlt: 'Dragging a job application from Applied to Interviewing on the Hired board, then opening an offer. Sample data.',
    story: {
      problem: [
        'Every company you apply to runs an applicant tracking system. It knows what you applied for, when, which resume you sent and what the recruiter wrote about you. You never see any of it.',
        'Your side is usually a resume rebuilt from memory and a spreadsheet you stopped updating.',
      ],
      built: [
        { title: 'One record of your career', body: 'Everything you’ve done at every job, in your own words, at any length. Every resume and letter is built from it.' },
        { title: 'A resume for each posting', body: 'Tailored from what you’ve already written, as a real PDF or a link you can paste into a form.' },
        { title: 'The whole search on one board', body: 'Drag a card when something moves. Follow-up dates set themselves, and every version of an offer stays on file.' },
        { title: 'It works by talking', body: 'Connect an AI assistant and ask it to file last week’s work or tailor a resume. It’s told never to make up experience, employers, dates or numbers.' },
      ],
      now: [
        'Hired is live. You can use the hosted version for a monthly fee, or run your own copy for free.',
        'The code is open source under AGPL-3.0. It also has a sibling for the other side of the table: Recruited.',
      ],
    },
  },
  {
    slug: 'recruited',
    name: 'Recruited',
    href: 'https://recruited.tools',
    status: 'live',
    tagline: 'Post one role to every job board, split-test it, and see which brings people worth hiring.',
    accent: ['#e7dcc8', '#b08d57'],
    icon: '/projects/recruited.png',
    tags: ['web', 'open source'],
    repo: { owner: 'shifulaboratories', name: 'Recruited' },
    videoAlt: 'Moving an applicant to Screening on the Recruited board, then opening another to see which answers were typed and which were pasted. Sample data.',
    story: {
      problem: [
        'Every job board wants its own version of the same job. Then the answers come in, and you can’t tell which ones were written for you.',
        'Recruited is for small teams hiring their first people. It’s Hired, turned around.',
      ],
      built: [
        { title: 'Describe the job once', body: 'Tell Claude who you need. It writes the job, the application form and a listing for each board, in that board’s format.' },
        { title: 'Find out which board works', body: 'Every listing has its own apply link. Post two on one board and they become a split test, judged on the people who met your must-haves.' },
        { title: 'See how each answer arrived', body: 'Typed, pasted, or likely written with AI. It keeps counts and timings, never keystrokes, and the form tells applicants what it records.' },
        { title: 'A reason behind every ranking', body: 'Claude suggests an A, B or C and says why. You decide, and nobody is ever declined automatically.' },
      ],
      now: [
        'Recruited is open source under AGPL-3.0. You can run your own copy for free, or have the team set it up and run it for you.',
      ],
    },
  },
  {
    slug: 'comms',
    name: 'Comms',
    href: 'https://comms.support',
    status: 'live',
    tagline: 'A shared team inbox for iMessage, with a help desk built in: tickets, macros, replying together.',
    accent: ['#60a5fa', '#818cf8'],
    icon: '/projects/comms.png',
    tags: ['web', 'open source'],
    repo: { owner: 'shifulaboratories', name: 'comms' },
    videoAlt: 'A customer texts a question into the Comms inbox and gets an answer from a saved reply. Sample data.',
    story: {
      problem: [
        'Customers text a business the way they text a friend. But one iMessage number shared by a whole team is a group chat, not a help desk. Two people answer the same message, or nobody does.',
      ],
      built: [
        { title: 'One inbox for the whole team', body: 'Every conversation is a ticket with an owner, a status and private notes. Replies queue up, so two people never collide.' },
        { title: 'Answers in one keystroke', body: 'Type a slash, pick a saved reply, press Enter. There’s a short window to undo it before it sends.' },
        { title: 'AI as a teammate', body: 'Connect Claude or ChatGPT to sort, tag and draft replies. You choose full access, drafts only or read only.' },
        { title: 'It runs on your own Mac', body: 'iMessage needs a Mac anyway, so that Mac runs all of Comms. No hosting bill and no cloud database.' },
      ],
      now: [
        'Comms is live and open source. One Mac in the office runs it, and everyone else uses the desktop app or a browser.',
        'WhatsApp, Instagram, Messenger, Signal, Telegram and SMS can join the same inbox, each switched on by itself.',
      ],
    },
  },
  {
    slug: 'creators',
    name: 'Select Creators',
    href: 'https://creators.select',
    status: 'live',
    tagline: 'The free, open-source handbook for the creator economy. Every claim sourced.',
    accent: ['#8b9cff', '#c3a6ff'],
    icon: '/projects/creators.png',
    tags: ['web', 'open source'],
    repo: { owner: 'shifulaboratories', name: 'creators' },
    videoAlt: 'The Select Creators home page, then a calculator showing how much of a fan’s money the creator keeps.',
    story: {
      problem: [
        'Most creator advice online is a guess dressed up as a fact, sold by someone with a course to push.',
      ],
      built: [
        { title: 'Every claim has a source', body: 'Platform research papers, help pages, court records and published reporting. Opinion is allowed, but it’s labeled as opinion.' },
        { title: 'What to do comes first', body: 'Guides open with the short version, on the algorithm, brand deals, taxes, contracts and getting a hacked account back.' },
        { title: 'Calculators for the money', body: 'What to charge for a sponsorship, what to set aside for tax, and what you keep after the platform and agency take their cut.' },
        { title: 'Nothing hidden', body: 'Affiliate links are labeled where they appear, every tool pick names a free alternative, and conflicts are declared.' },
      ],
      now: [
        'The handbook is live, free and open source. The first guides are also in Spanish and Brazilian Portuguese.',
        'What’s being built next is on a public roadmap, and anyone can suggest something.',
      ],
    },
  },
  {
    slug: 'charades',
    name: 'Charades',
    href: '/charades',
    status: 'soon',
    statusLabel: 'iPhone · soon',
    tagline: 'A forehead-card party game where you make your own decks. Offline, no ads, no accounts.',
    accent: ['#9B5CFF', '#FFE500'],
    icon: '/projects/charades.png',
    tags: ['iOS', 'open source'],
    repo: { owner: 'byw1', name: 'charades' },
    videoAlt: 'A round of Charades on a phone: cards go green when someone gets it and orange when they pass.',
    story: {
      problem: [
        'This one started in a line at Disneyland. Long lines mean charades, and every app we tried was bad: ads between rounds, the good decks behind a paywall, and tilt controls that never worked.',
      ],
      built: [
        { title: 'Decks about your group', body: 'Answer five questions about your friends and get a deck only you can play. Put faces on the cards if you want.' },
        { title: 'Share with a QR code', body: 'Show a code and the whole room has your deck.' },
        { title: 'Tilt that works', body: 'Tip down for got it, up to pass. Or swipe, or tap.' },
        { title: 'No signal needed', body: 'It works on a plane, in a basement or in a very long line. No ads, no account and nothing to buy.' },
      ],
      now: [
        'Charades is coming to iPhone. The whole app is open source, and you can play a round or make a deck on its page today.',
      ],
    },
  },
  {
    slug: 'imposter',
    name: 'Imposter',
    href: '/imposter',
    status: 'soon',
    statusLabel: 'iPhone · soon',
    tagline: 'The party game where everyone knows the secret word, except one of you. Offline, no ads, no accounts.',
    accent: ['#FF4560', '#C8FF2E'],
    icon: '/projects/imposter.png',
    tags: ['iOS', 'offline'],
    repo: { owner: 'byw1', name: 'imposter' },
    videoAlt: 'A round of Imposter: peek at the secret word, hear a one-word clue from each player, then vote.',
    story: {
      problem: [
        'Everyone gets the secret word except one person, who has to bluff. It only works if the phone keeps the secret. One different sound or color and the round is over.',
      ],
      built: [
        { title: 'Nothing gives you away', body: 'Every card looks the same. The sound and the buzz are identical, and the card goes face down the instant your thumb lifts.' },
        { title: 'One phone, passed around', body: '3 to 12 players. Pick how many are playing and hit Start. No names needed.' },
        { title: 'A last chance to steal it', body: 'A caught imposter gets one guess at the word. Get it right and they take the win.' },
        { title: 'Your own topics', body: 'Inside jokes, your town, your group chat. Paste a list from anywhere.' },
      ],
      now: [
        'Imposter is coming to iPhone, with the same rules as Charades: no ads, no accounts, no signal needed. You can play a round on its page today.',
      ],
    },
  },
]

export const previewOf = (project: Project) => `/projects/videos/${project.slug}.webp`
export const videoOf = (project: Project) => `/projects/videos/${project.slug}.mp4`

export const statusText = (project: Project) =>
  project.statusLabel ?? (project.status === 'soon' ? 'coming soon' : project.status)
