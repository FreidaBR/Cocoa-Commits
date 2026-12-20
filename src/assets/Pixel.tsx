// Compact, original pixel patterns. Rows are drawn in runs rather than individual DOM pixels.
const colors: Record<string, string> = {
  D: '#4d3024',
  S: '#fffdf1',
  F: '#aecdd5',
  R: '#b52f39',
  B: '#782633',
  G: '#285848',
  L: '#4b8c55',
  Y: '#ffbf43',
  O: '#dd7939',
  W: '#a25a39',
  P: '#723e2a',
}
const art = {
  house: [
    '           SS  ',
    '          PWW  ',
    '      R   PWW  ',
    '     RSR  PWW  ',
    '    RSSSR PWW  ',
    '   RSSRSSRRWW  ',
    '  RSSRRRSSRRR  ',
    ' RFSRRBRRSFRRR ',
    'RFFRRYYYRRSFRRB',
    ' BPPWYYYWPBPPBB',
    '  WSWPPPWSSWWP ',
    '  WSWSSSWSSWWP ',
    '  WSPPPPSPPWWP ',
    ' GLGPWWPSYYPWP ',
    'GLGLPWWPSYYPWP ',
    ' GGGPPPPWPWWWP ',
    'SSSSSSSSSSSSSSF',
  ],
  sprig: [
    '     GG     ',
    ' G  GLG     ',
    ' GLGGL  GG  ',
    ' GLLGLGGLG  ',
    '  GGLGLLG   ',
    '    GLGRRR  ',
    ' GGGLGRBORR ',
    'GLLGGRRRBRB ',
    'GG   RBRB   ',
  ],
  heart: [' RR RR ', 'RRRBRRR', 'RSRRRRR', 'BRRRRRB', ' BRRRB ', '  BRB  ', '   B   '],
  star: ['   Y   ', '   Y   ', '  YYY  ', 'YYY SYY', ' OYYYO ', '  YYO  ', '  Y Y  '],
  pine: [
    '    Y    ',
    '   YYY   ',
    '    G    ',
    '   GLG   ',
    '  GGLGG  ',
    ' SSLLLSS ',
    '  GLRLG  ',
    ' GLGGLGG ',
    'GLYGGGRGG',
    '  LLPGL  ',
    ' GGLYLLG ',
    'GGGLGGGLG',
    '   WPP   ',
  ],
}
export function Pixel({ name }: { name: keyof typeof art }) {
  const pattern = art[name]
  return (
    <svg
      aria-hidden
      className={'pixel ' + name}
      shapeRendering="crispEdges"
      viewBox={'0 0 ' + Math.max(...pattern.map((row) => row.length)) + ' ' + pattern.length}
    >
      {pattern.map((line, y) =>
        Array.from(line.matchAll(/(\S)\1*/g), (m) => (
          <rect
            x={m.index}
            y={y}
            width={m[0].length}
            height="1"
            key={y + '-' + m.index}
            fill={colors[m[1]]}
          />
        )),
      )}
    </svg>
  )
}
