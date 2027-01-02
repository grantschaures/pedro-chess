import { createContext, useContext } from 'react'
import { ArcadePiece, PrismPiece } from './ArtPieces'
import { RoyalPiece } from './RoyalPiece'
import { WoodPiece } from './WoodPiece'

export const SkinContext = createContext('classic')

type Shape = {
  silhouette: string
  shade: string
  glint: string
  details: string
  face?: string
  beads?: [number, number, number][]
}

// The six profiles share a baseline and a light source above the left shoulder.
const shapes: Record<string, Shape> = {
  p: {
    silhouette: `M42 51 A17 17 0 1 1 58 51
      C58 60 62 68 68 72 Q77 77 77 89 H23 Q23 77 32 72 C38 68 42 60 42 51Z`,
    shade: `M59 22 A17 17 0 0 1 58 51 C58 60 62 68 68 72 Q77 77 77 89 H23
      L24 83 H65 Q65 78 59 73 C53 66 50 58 49 49 C61 46 65 33 59 22Z`,
    glint: 'M37 37 Q36 24 50 23 Q41 28 37 37 M40 71 Q44 64 45 56 L48 56 Q48 66 46 71Z',
    details: 'M33 72 H62',
  },
  r: {
    silhouette: `M19 16 H32 V27 H43 V16 H57 V27 H68 V16 H81 V36 L69 45
      V65 L77 73 V77 Q83 80 83 89 H17 Q17 80 23 77 V73 L31 65 V45 L19 36Z`,
    shade: `M73 16 H81 V36 L69 45 V65 L77 73 V77 Q83 80 83 89 H17 L18 83 H71
      L67 78 V74 L59 66 V44 L72 35Z M51 16 H57 V27 H51Z M26 16 H32 V27 H26Z`,
    glint: 'M23 19 H26 V31 H23Z M35 49 H40 V61 H35Z M45 19 H48 V29 H45Z M70 19 H73 V29 H70Z',
    details: 'M21 36 H70 M31 45 H68 M31 65 H60 M24 75 H76',
  },
  n: {
    silhouette: `M31 24 L30 11 Q36 12 41 20 Q45 13 53 11 L52 19
      C74 22 85 43 84 74 L79 76 Q86 80 86 89 H20 Q20 80 28 75 H30
      C31 63 47 58 50 48 Q45 53 38 52 L25 61 Q20 64 15 58 L11 52
      Q10 49 14 45 L23 34 Q24 28 31 24Z`,
    shade: `M52 19 C74 22 85 43 84 74 L79 76 Q86 80 86 89 H20 L22 83 H73
      L64 75 C69 44 62 28 52 19Z M48 52 Q56 46 55 38 C61 58 42 64 43 75 H30
      C31 63 47 58 48 52Z M17 60 Q22 59 36 45 Q44 50 50 48 Q46 54 38 52
      L25 61 Q20 64 17 60Z`,
    glint: `M27 33 Q28 24 41 24 Q31 27 27 33 M24 40 L26 41 L15 50Z
      M55 27 Q66 40 60 62 Q62 41 50 27Z`,
    details: 'M52 20 Q73 33 69 66 M38 52 Q49 53 53 41 M28 75 H78 M16 58 L23 55',
    face: `M28 36 Q30 31 37 30 Q36 37 28 36Z M17 49 Q19 45 22 46 Q21 51 17 49Z`,
  },
  b: {
    silhouette: `M50 16 C41 25 27 36 27 47 Q27 56 35 62 L31 68 L35 71
      C35 77 15 75 14 89 H86 C85 75 65 77 65 71 L69 68 L65 62 Q73 56 73 47
      C73 36 59 25 50 16Z`,
    shade: `M50 16 C59 25 73 36 73 47 Q73 56 65 62 L69 68 L65 71
      C65 77 85 75 86 89 H14 L17 83 H70 Q55 78 55 71 L59 67 L55 62
      C67 52 63 32 50 16Z`,
    glint: 'M36 53 Q28 43 46 30 Q37 43 36 53Z',
    details: 'M64 31 L49 46 M35 62 H65 M35 71 H65',
    beads: [[50, 14, 6.5]],
  },
  q: {
    silhouette: `M13 34 L34 51 L30 21 L44 47 L50 13 L56 47 L70 21 L66 51
      L87 34 L74 65 V73 Q82 79 82 89 H18 Q18 79 26 73 V65Z`,
    shade: `M87 34 L74 65 V73 Q82 79 82 89 H18 L19 83 H71 L64 72 V63Z
      M70 21 L66 51 L61 55Z M50 13 L56 47 L51 53Z M30 21 L44 47 L41 55Z`,
    glint: `M21 45 L35 59 L30 60Z M35 37 L41 55 L38 53Z M49 29 L51 52 L46 54Z
      M63 54 L67 36 L59 56Z M36 76 Q50 73 62 76 L34 79Z`,
    details: 'M26 65 Q50 58 74 65 M26 73 Q50 66 74 73',
    beads: [[13, 34, 5.5], [30, 21, 5.5], [50, 13, 5.5], [70, 21, 5.5], [87, 34, 5.5]],
  },
  k: {
    silhouette: `M46 7 H54 V14 H63 V22 H54 V31 C65 21 85 25 85 41
      C85 53 73 59 73 66 V73 Q81 79 81 89 H19 Q19 79 27 73 V66
      C27 59 15 53 15 41 C15 25 35 21 46 31 V22 H37 V14 H46Z`,
    shade: `M70 26 C78 26 85 32 85 41 C85 53 73 59 73 66 V73 Q81 79 81 89 H19
      L20 83 H70 L63 72 V64 C63 56 86 44 70 26Z M36 26 Q48 28 50 36 V53
      Q46 35 36 26Z`,
    glint: 'M24 48 Q15 30 35 31 Q24 34 24 48Z M35 76 Q50 73 62 76 L33 79Z',
    details: 'M45 30 Q50 34 50 41 Q50 34 55 30 M50 39 V51 M27 65 Q50 58 73 65 M27 73 Q50 66 73 73',
  },
}

export function Piece({ code, className, skin }: { code: string; className?: string; skin?: string }) {
  const equipped = useContext(SkinContext)
  const theme = skin ?? equipped
  switch (theme) {
    case 'arcade': return <ArcadePiece code={code} className={className}/>
    case 'wildwood': return <WoodPiece code={code} className={className}/>
    case 'prism': return <PrismPiece code={code} className={className}/>
    case 'royal': return <RoyalPiece code={code} className={className}/>
    case 'inferno':
    case 'thunderbolt':
    case 'bedrock':
    case 'og-pedro':
      return <svg className={className} viewBox="0 0 100 100" aria-hidden="true"
        stroke="#191524" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
        <use href={'/' + theme + '.svg#' + code}/>
      </svg>
  }
  const shape = shapes[code[1]]
  if (!shape) return null
  const light = code[0] === 'w'
  const outline = '#191a1d'
  const body = light ? '#fcfcfa' : '#404247'
  const shadow = light ? '#c8cbd0' : '#26282d'
  const ink = light ? outline : '#e2e3e6'

  return (
    <svg className={className} viewBox="0 0 100 100" fill={body}
      strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d={shape.silhouette} />
      <path d={shape.shade} fill={shadow} />
      {!light && <path d={shape.glint} fill="#73767b" />}
      <path d={shape.silhouette} stroke={outline} strokeWidth="3.3" fill="none" />
      <path d={shape.details} stroke={ink} strokeWidth={light ? 3 : 2.4} fill="none" />
      {shape.face && <path d={shape.face} fill={ink} />}
      {shape.beads?.map(([cx, cy, r]) => (
        <circle key={cx} cx={cx} cy={cy} r={r} stroke={outline} strokeWidth="3" />
      ))}
    </svg>
  )
}
