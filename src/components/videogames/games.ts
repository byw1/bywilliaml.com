// Icons are official app/store art, saved locally under public/games/
// (iTunes lookups for the mobile titles, Steam art for Satisfactory).
export type GameId = 'minecraft' | 'balatro' | 'satisfactory' | 'polytopia' | 'clash-royale'

export interface Game {
  id: GameId
  name: string
  description: string
  category: string
  icon: string
  /** Cartridge plastic. */
  shell: string
  modes?: string[]
}

export const CURRENT: Game[] = [
  {
    id: 'minecraft',
    name: 'Minecraft',
    description: 'The game behind the server days',
    category: 'Sandbox',
    icon: '/games/minecraft.jpg',
    shell: '#4d7a35',
    modes: ['Skyblock', 'Factions', 'Towny'],
  },
  {
    id: 'balatro',
    name: 'Balatro',
    description: 'Poker hands warped into a roguelike deckbuilder',
    category: 'Roguelike',
    icon: '/games/balatro.jpg',
    shell: '#a83232',
  },
  {
    id: 'satisfactory',
    name: 'Satisfactory',
    description: 'First-person factory building on an alien planet',
    category: 'Factory sim',
    icon: '/games/satisfactory.jpg',
    shell: '#c26a22',
  },
  {
    id: 'polytopia',
    name: 'The Battle of Polytopia',
    description: 'Bite-size turn-based strategy on a tiny low-poly world',
    category: 'Strategy',
    icon: '/games/polytopia.jpg',
    shell: '#3473a8',
  },
]

export const RETIRED: Game[] = [
  {
    id: 'clash-royale',
    name: 'Clash Royale',
    description: 'Founded Abrupt, the #1 clan in the US for about six months of high school',
    category: 'Card battler',
    icon: '/games/clash-royale.jpg',
    shell: '#54545e',
  },
]
