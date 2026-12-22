export interface RepoRef {
  owner: string
  name: string
}

export interface RepoStats {
  stars: number
  /** Last push to the repo, in milliseconds. */
  pushedAt: number
}

/** Every public repo of an owner by name, or null if GitHub didn't answer. */
type OwnerStats = Record<string, RepoStats> | null

const KEEP_MS = 60 * 60 * 1000
const requests = new Map<string, Promise<OwnerStats>>()

export function parseRepos(json: unknown): Record<string, RepoStats> {
  const stats: Record<string, RepoStats> = {}
  if (!Array.isArray(json)) return stats
  for (const repo of json) {
    const pushedAt = Date.parse(repo?.pushed_at)
    if (typeof repo?.name !== 'string' || typeof repo.stargazers_count !== 'number' || Number.isNaN(pushedAt)) continue
    stats[repo.name.toLowerCase()] = { stars: repo.stargazers_count, pushedAt }
  }
  return stats
}

function readCache(key: string): Record<string, RepoStats> | null {
  try {
    const cached = JSON.parse(localStorage.getItem(key) ?? 'null')
    return cached && Date.now() - cached.at < KEEP_MS ? cached.stats : null
  } catch {
    return null
  }
}

async function load(owner: string): Promise<OwnerStats> {
  const key = `github:${owner}`
  const cached = readCache(key)
  if (cached) return cached
  try {
    const res = await fetch(`https://api.github.com/users/${owner}/repos?per_page=100`)
    if (!res.ok) return null
    const stats = parseRepos(await res.json())
    try {
      localStorage.setItem(key, JSON.stringify({ at: Date.now(), stats }))
    } catch {
      // Private windows can refuse storage. The numbers still show.
    }
    return stats
  } catch {
    return null
  }
}

/**
 * Asked for by the visitor's browser, not our server: GitHub allows 60 calls an
 * hour per address, and Cloudflare's addresses are shared with everyone else.
 * One call covers all of an owner's repos, and is kept for an hour.
 */
export async function repoStats({ owner, name }: RepoRef): Promise<RepoStats | null> {
  let request = requests.get(owner)
  if (!request) requests.set(owner, (request = load(owner)))
  return (await request)?.[name.toLowerCase()] ?? null
}

/** "today", "yesterday", "6 days ago", "2 months ago". */
export function timeAgo(then: number, now: number): string {
  const days = Math.max(0, Math.floor((now - then) / 86_400_000))
  if (days === 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 30) return `${days} days ago`
  const months = Math.floor(days / 30)
  if (months < 12) return months === 1 ? 'a month ago' : `${months} months ago`
  const years = Math.floor(days / 365) || 1
  return years === 1 ? 'a year ago' : `${years} years ago`
}

/** The same, short enough for a card: "today", "6d ago", "2mo ago", "1y ago". */
export function timeAgoShort(then: number, now: number): string {
  const days = Math.max(0, Math.floor((now - then) / 86_400_000))
  if (days === 0) return 'today'
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  return months < 12 ? `${months}mo ago` : `${Math.floor(days / 365) || 1}y ago`
}
