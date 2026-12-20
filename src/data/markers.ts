// Public place references and approved listings use the same five map layers.
export const categories = [
  {
    id: 'celebrations',
    title: 'Christmas celebrations',

    color: '#ae3639',
    glyph: ['..x..', '.xxx.', 'xxxxx', '.x.x.', 'x...x'],
  },
  {
    id: 'community',
    title: 'Community gatherings',

    color: '#205948',
    glyph: ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'],
  },
  {
    id: 'churches',
    title: 'Churches',

    color: '#985522',
    glyph: ['..x..', 'xxxxx', '..x..', '..x..', '..x..'],
  },
  {
    id: 'shelters',
    title: 'Shelters and partners',

    color: '#286382',
    glyph: ['.x.x.', 'x...x', '..x..', '.xxx.', '.xxx.'],
  },
  {
    id: 'feeding',
    title: 'Feeding and water',

    color: '#963458',
    glyph: ['..x..', '.x.x.', 'xxxxx', 'xxxxx', '.xxx.'],
  },
] as const
export const popular = [
  'Koramangala',
  'Whitefield',
  'Jayanagar',
  'Indiranagar',
  'Kengeri',
  'Electronic City',
  'MG Road',
  'Hebbal',
]
