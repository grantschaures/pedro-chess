import { balance, type Progress } from './trainer.ts'

export type Product = {
  id: string
  kind: 'skin' | 'theme'
  name: string
  price: number
  description: string
}

const itemPrice = 25

export const catalog: Product[] = [
  { id: 'classic', kind: 'skin', name: 'Classic', price: 0, description: 'The original Pedro Chess pieces in white and charcoal.' },
  { id: 'arcade', kind: 'skin', name: 'Pixel Party', price: itemPrice, description: 'Retro arcade pieces in mint and deep violet.' },
  { id: 'wildwood', kind: 'skin', name: 'Wildwood', price: itemPrice, description: 'A woodland court carved from birch and walnut.' },
  { id: 'prism', kind: 'skin', name: 'Prism', price: itemPrice, description: 'Ice and sapphire cut into sharp crystal facets.' },
  { id: 'royal', kind: 'skin', name: 'Crown Jewels', price: itemPrice, description: 'Gilded ivory and obsidian set with rubies and emeralds.' },
  { id: 'inferno', kind: 'skin', name: 'Inferno', price: itemPrice, description: 'Flames curl around white-hot gold and smoldering iron.' },
  { id: 'thunderbolt', kind: 'skin', name: 'Thunderbolt', price: itemPrice, description: 'Forks of lightning flash across silver and midnight blue.' },
  { id: 'bedrock', kind: 'skin', name: 'Bedrock', price: itemPrice, description: 'Moss creeps over weathered limestone and dark basalt.' },
  { id: 'og-pedro', kind: 'skin', name: 'OG Pedro', price: 100, description: 'Polished silver and black enamel pieces with fine gold bands.' },
  { id: 'green', kind: 'theme', name: 'Green', price: 0, description: 'The original cream and green board.' },
  { id: 'blue', kind: 'theme', name: 'Blue', price: 0, description: 'Cool slate blue and pale silver squares.' },
  { id: 'walnut', kind: 'theme', name: 'Walnut', price: 0, description: 'Warm walnut and sand squares.' },
  { id: 'tide', kind: 'theme', name: 'High Tide', price: itemPrice, description: 'Seafoam curls across a teal checkerboard.' },
  { id: 'sakura', kind: 'theme', name: 'Sakura', price: itemPrice, description: 'Cherry blossoms over moonlit hills in rose and plum.' },
  { id: 'atlas', kind: 'theme', name: 'Lost Atlas', price: itemPrice, description: 'Follow a compass rose across an antique parchment map.' },
  { id: 'aurora', kind: 'theme', name: 'Aurora', price: itemPrice, description: 'Northern lights sweep over the mountains at midnight.' },
  { id: 'space', kind: 'theme', name: 'Deep Space', price: itemPrice, description: 'A ringed planet and its moons drift through a violet nebula.' },
  { id: 'og-pedro-board', kind: 'theme', name: 'OG Pedro', price: 100, description: 'Engraved elephants face off across squares of antique brass and black lacquer.' },
]

// A receipt records both ownership and the price paid, even if prices change.
export type Purchases = Record<string, number>

export function owns(purchases: Purchases, item: Product) {
  return item.price === 0 || Object.hasOwn(purchases, item.id)
}

export function availablePedro(progress: Progress, purchases: Purchases) {
  const spent = Object.values(purchases).reduce((sum, cost) => sum + cost, 0)
  return Math.max(0, balance(progress) - spent)
}

export function buy(progress: Progress, purchases: Purchases, id: string): Purchases | null {
  const item = catalog.find(item => item.id === id)
  if (!item) return null
  if (owns(purchases, item)) return purchases
  if (availablePedro(progress, purchases) < item.price) return null
  return { ...purchases, [id]: item.price }
}
