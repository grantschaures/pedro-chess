type PieceProps = { code: string; className?: string }

// Compile the 20-pixel sprites once. Each color is one path, even on a full board.
function sprite(rows: string[]) {
  const layers: Record<string, string> = {}
  rows.forEach((row, i) => {
    for (const run of row.matchAll(/([#hwsad])\1*/g)) {
      const color = run[1]
      const width = run[0].length
      layers[color] = (layers[color] ?? '') + `M${run.index} ${18 - rows.length + i}h${width}v1h-${width}Z`
    }
  })
  return Object.entries(layers)
}

const sprites: Record<string, ReturnType<typeof sprite>> = {
  p: sprite([
    '........####........',
    '.......#hwws#.......',
    '......#hhwwws#......',
    '......#hwwwws#......',
    '......#wwwwss#......',
    '.......#wwss#.......',
    '.......#aaad#.......',
    '........#ws#........',
    '........#ws#........',
    '.......#hwss#.......',
    '......#hwwwss#......',
    '.....#aaaaaadd#.....',
    '....#hwwwwwwwss#....',
    '....############....',
  ]),
  r: sprite([
    '...###..####..###...',
    '...#h#..#hw#..#w#...',
    '...#h####ww####s#...',
    '...#hwwwwwwwwwss#...',
    '...##aaaaaaaaad##...',
    '....############....',
    '.....#hwwwwsss#.....',
    '.....#hww##wws#.....',
    '.....#hww##wws#.....',
    '.....#www##wws#.....',
    '.....#wwwwwwss#.....',
    '....#hwwwwwwsss#....',
    '....#aaaaaaaadd#....',
    '...#hwwwwwwwwwss#...',
    '...##############...',
  ]),
  n: sprite([
    '......##..##........',
    '......#h###a#.......',
    '......#hwwaaa##.....',
    '.....#hwwwwwaad#....',
    '....#hwww#wwwwad#...',
    '....#ww##wwwswad#...',
    '...#hwwwwwwsswad#...',
    '..#hwwwwwwsswwaad#..',
    '..#w#wws##swwwsad#..',
    '..#www##..#wwwsad#..',
    '...###...#hwwssaa#..',
    '.......##hwwwssad#..',
    '.....##hwwwwssaad#..',
    '...##aaaaaaaaad##...',
    '...#hwwwwwwwwwss#...',
    '...##############...',
  ]),
  b: sprite([
    '........####........',
    '........#ha#........',
    '........#ad#........',
    '.........##.........',
    '........#ww#........',
    '.......#hhww#.......',
    '......#hwww###......',
    '.....#hwww##ws#.....',
    '.....#www##wws#.....',
    '.....#wwwwwwss#.....',
    '......#wwwwss#......',
    '.......#aaad#.......',
    '......#hwwwss#......',
    '....#aaaaaaaadd#....',
    '...#hwwwwwwwwwss#...',
    '...##############...',
  ]),
  q: sprite([
    '........####........',
    '........#ha#........',
    '.....##.#ad#.##.....',
    '....#ha#.##.#ha#....',
    '....#ad#.##.#ad#....',
    '.##..##.#hw#.##..##.',
    '.#a#.#w##hw##w#.#a#.',
    '.#d#.#wwwhwwws#.#d#.',
    '..###wwwwwwwwss###..',
    '...#hwwwwaawwwss#...',
    '...#wwwwaahawsss#...',
    '....#swwwddwwss#....',
    '.....#wwwwwwss#.....',
    '....#hwwwwwwsss#....',
    '....#aaaaaaaadd#....',
    '...#hwwwwwwwwwss#...',
    '...##############...',
  ]),
  k: sprite([
    '........####........',
    '........#ha#........',
    '......###aa###......',
    '......#haaaad#......',
    '......###aa###......',
    '...####.#ad#.####...',
    '..#hhww##ad##wwss#..',
    '..#hwwwww##wwwwss#..',
    '..#hwwwww##wwwwss#..',
    '..#wwwwww##wwwsss#..',
    '...#wwwww##wwsss#...',
    '....#wwwwwwwwss#....',
    '.....#wwwwwwss#.....',
    '....#hwwwwwwsss#....',
    '....#aaaaaaaadd#....',
    '...#hwwwwwwwwwss#...',
    '...##############...',
  ]),
}

const arcadeColors: Record<string, Record<string, string>> = {
  w: { '#': '#191633', h: '#ffffff', w: '#fff6d9', s: '#a4b2cb', a: '#40e6bd', d: '#119d99' },
  b: { '#': '#190f31', h: '#af90ff', w: '#613a9c', s: '#36235b', a: '#ff71ad', d: '#c53f80' },
}

export function ArcadePiece({ code, className }: PieceProps) {
  const palette = arcadeColors[code[0]]
  const layers = sprites[code[1]]
  if (!palette || !layers) return null
  return <svg className={className} viewBox="0 0 100 100" aria-hidden="true" shapeRendering="crispEdges">
    <g transform="scale(5)">
      {layers.map(([color, d]) => <path key={color} d={d} fill={palette[color]}/>)}
    </g>
  </svg>
}

type Crystal = {
  body: string
  light: string
  shadow: string
  deep: string
  gleam: string
  cut: string
  eye?: string
}

// Flat polygon facets meet on a different ridge for each piece.
const crystals: Record<string, Crystal> = {
  p: {
    body: 'M50 16 64 23 69 39 59 51 62 64 70 74H30L38 64 41 51 31 39 36 23Z',
    light: 'M50 16 36 23 31 39 46 31Z M41 51 50 54 38 64 30 74Z',
    shadow: 'M64 23 69 39 59 51 50 54 55 34Z M50 54 59 51 62 64 70 74 51 68Z',
    deep: 'M31 39 50 45 69 39 59 51 50 54 41 51Z M51 68 62 64 70 74Z',
    gleam: 'M36 23 50 16 46 31Z M31 39 46 31 50 45Z M38 64 50 54 46 67Z',
    cut: 'M41 51 50 54 59 51',
  },
  r: {
    body: 'M18 13H32V25H43V13H57V25H68V13H82V35L71 46V63L77 74H23L29 63V46L18 35Z',
    light: 'M18 13H26V32L18 35Z M43 13H50V30L43 25Z M68 13H75V32L68 25Z M29 46 49 48 29 63Z M23 74 46 63 38 74Z',
    shadow: 'M32 13 26 32 32 25Z M57 13 50 30 57 25Z M82 13 75 32 82 35Z M50 48 71 46V63L61 61Z M29 63 50 48 46 63Z',
    deep: 'M18 35 50 38 82 35 71 46 50 48 29 46Z M61 47 71 46V63L77 74H55L61 61Z',
    gleam: 'M18 13H25L18 30Z M26 32 50 30 50 38 18 35Z M29 46 38 47 29 63Z M23 74 29 63H46Z',
    cut: 'M18 35 50 38 82 35 M29 46 50 48 71 46 M29 63 50 61 71 63',
    eye: 'M46 58V52L50 49 54 52V58Z',
  },
  n: {
    body: 'M28 74 50 50 37 53 24 62 12 56 12 48 24 31 34 23 31 9 46 17 54 9 56 18 74 27 84 49 81 74Z',
    light: 'M31 9 46 17 34 23Z M34 23 53 25 39 33 24 31Z M12 48 24 31 39 33Z M28 74 54 60 60 42Z',
    shadow: 'M46 17 54 9 53 25Z M53 25 74 27 70 48Z M39 33 50 50 37 53 24 62Z M54 60 70 48 62 74Z',
    deep: 'M56 18 74 27 53 25Z M74 27 84 49 70 48Z M70 48 81 74H62Z M12 56 22 49 24 62Z M50 50 60 42 54 60 28 74Z',
    gleam: 'M34 23 46 17 53 25Z M12 48 24 31 27 39Z M12 48 22 49 12 56Z M28 74 54 60 44 74Z M70 48 84 49 81 74Z',
    cut: 'M56 18 53 25 70 48 73 68 M37 53 50 50 56 42 M13 56 21 54',
    eye: 'M26 37 39 31 34 38 27 40Z M16 49 21 46 20 50 16 51Z',
  },
  b: {
    body: 'M50 6 58 15 54 21 65 32 50 48 69 37 75 50 65 63 70 74H30L35 63 25 50 30 37 46 21 42 15Z',
    light: 'M42 15 50 6V18Z M30 37 50 24 40 45 25 50Z M35 63 50 65 30 74Z',
    shadow: 'M50 6 58 15 54 21 50 24Z M50 24 65 32 50 48Z M50 48 69 37 75 50 60 55 50 65Z',
    deep: 'M25 50 50 65 35 63Z M75 50 65 63 50 65Z M50 65 65 63 70 74 54 74Z',
    gleam: 'M30 37 46 21 50 24Z M40 45 50 24V48L50 65Z M25 50 40 45 50 65Z M30 74 50 65 43 74Z',
    cut: 'M46 21 50 24 54 21 M35 63 50 65 65 63',
  },
  q: {
    body: 'M9 29 31 46 27 17 42 41 50 7 58 41 73 17 69 46 91 29 73 63 75 74H25L27 63Z',
    light: 'M9 29 31 46 37 59Z M27 17 42 41 37 59Z M50 7 58 41 50 33 42 41Z M25 74 37 59 50 65Z',
    shadow: 'M27 17 31 46 37 59Z M50 7 50 33 42 41Z M73 17 69 46 62 59Z M91 29 73 63 62 59Z M50 65 73 63 75 74Z',
    deep: 'M9 29 37 59 27 63Z M58 41 73 17 62 59Z M62 59 73 63 75 74 59 74Z M37 59 50 65 62 59Z',
    gleam: 'M42 41 50 33 37 59Z M31 46 37 59 27 63Z M69 46 91 29 62 59Z M25 74 27 63 37 59Z M50 65 59 74 45 74Z',
    cut: 'M27 63 37 59 50 65 62 59 73 63',
    eye: 'M50 39 57 51 50 60 43 51Z',
  },
  k: {
    body: 'M45 6H55V14H64V23H55V33L69 25 84 32 88 46 73 64 76 74H24L27 64 12 46 16 32 31 25 45 33V23H36V14H45Z',
    light: 'M45 6H55L45 14Z M36 14H45V23Z M16 32 31 25 25 47 12 46Z M31 25 50 38 25 47Z M24 74 38 60 50 66Z',
    shadow: 'M55 6 50 19 55 33Z M64 14V23H55Z M50 38 69 25 84 32 75 47Z M25 47 50 38 38 60Z M50 66 62 60 76 74Z',
    deep: 'M69 25 84 32 88 46 75 47Z M75 47 88 46 73 64 62 60Z M12 46 38 60 27 64Z M38 60 50 66 62 60Z M62 60 73 64 76 74Z',
    gleam: 'M45 14 55 14 50 19Z M16 32 31 25 25 47Z M25 47 38 60 12 46Z M50 38 62 60 75 47Z M24 74 27 64 38 60Z',
    cut: 'M45 33 50 38 55 33 M27 64 38 60 50 66 62 60 73 64',
    eye: 'M50 40 54 48 63 51 54 54 50 62 46 54 37 51 46 48Z',
  },
}

const ice = { edge: '#10223b', body: '#b0ebfa', light: '#e5fbff', shadow: '#70c6ec', deep: '#408ec1', gleam: '#fff', trim: '#163e65' }
const sapphire = { edge: '#130e37', body: '#44349b', light: '#6f67da', shadow: '#302376', deep: '#201557', gleam: '#a3c9ff', trim: '#bbdcff' }

export function PrismPiece({ code, className }: PieceProps) {
  const shape = crystals[code[1]]
  if (!shape) return null
  const c = code[0] === 'w' ? ice : sapphire
  return <svg className={className} viewBox="0 0 100 100" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
    <path d={shape.body} fill={c.body}/>
    <path d={shape.light} fill={c.light}/>
    <path d={shape.shadow} fill={c.shadow}/>
    <path d={shape.deep} fill={c.deep}/>
    <path d={shape.gleam} fill={c.gleam}/>
    <path d={shape.cut} stroke={c.trim} strokeWidth="2.4" fill="none"/>
    {shape.eye && <path d={shape.eye} fill={c.trim}/>}
    <path d={shape.body} stroke={c.edge} strokeWidth="3.4" fill="none"/>
    <g transform={code[1] === 'p' ? 'translate(11 0) scale(.78 1)' : undefined}>
      <path d="M16 82 24 73H76L84 82 80 90H20Z" fill={c.body}/>
      <path d="M16 82 24 73H40L31 82Z" fill={c.gleam}/>
      <path d="M31 82 40 73H62Z" fill={c.light}/>
      <path d="M62 73H76L84 82H68Z M16 82H68L60 90H20Z" fill={c.shadow}/>
      <path d="M68 82H84L80 90H60Z" fill={c.deep}/>
      <path d="M16 82 24 73H76L84 82 80 90H20Z" stroke={c.edge} strokeWidth="3.4" fill="none"/>
    </g>
  </svg>
}
