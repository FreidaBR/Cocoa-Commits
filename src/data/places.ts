import { Utensils, Church, PawPrint, Coffee, Gamepad2, Gift, Mic, ShieldCheck } from 'lucide-react'

export const places = [
  { id: 'table', building: 'Christmas Dining Hall', title: 'The Christmas Table', icon: Utensils },
  { id: 'church', building: 'Village Church', title: 'Christmas Church Finder', icon: Church },
  { id: 'paws', building: 'Animal Cottage', title: 'Paw Noël', icon: PawPrint },
  { id: 'cafe', building: 'Cozy Café', title: 'Comfort Check', icon: Coffee },
  { id: 'arcade', building: 'Christmas Toy Shop', title: 'Christmas Arcade', icon: Gamepad2 },
  { id: 'advent', building: 'Santa’s Workshop', title: 'Advent of Kindness', icon: Gift },
  { id: 'voice', building: 'Elf’s Cottage', title: 'Multilingual Voice Assistant', icon: Mic },
  { id: 'safety', building: 'Town Hall', title: 'Christmas Safety Network', icon: ShieldCheck },
] as const
export type Place = (typeof places)[number]
export type Feature = Place['id']
export function lookup(id: string) {
  return places.find((p) => p.id === id)
}
