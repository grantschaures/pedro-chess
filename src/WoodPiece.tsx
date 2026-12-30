import { useId } from 'react'

// Turned wooden bases, with different carvings and a pair of leaves on each piece.
export function WoodPiece({ code, className }: { code: string; className?: string }) {
  const id = useId()
  const white = code[0] === 'w'
  const wood = 'url(#' + id + ')'
  const leaf = white ? '#a4cf4e' : '#49ac80'
  const shade = white ? '#c48946' : '#392123'
  const etching = white ? '#945b28' : '#eda466'
  const light = white ? '#fffef0' : '#be8053'
  const type = code[1]

  function carving() {
    switch (type) {
      case 'p':
        return <>
          <path d="M42 48Q44 64 31 77H69Q56 64 58 48Z"/>
          <path d="M32 36Q32 54 50 59Q68 54 68 36Z"/>
          <path d="M51 25Q49 18 55 16" fill="none" strokeWidth="5"/>
          <path d="M29 38C30 16 70 16 71 38Q50 35 29 38Z" fill={leaf}/>
          <path d="M38 32L42 29M46 32L50 29M55 32L59 29" stroke="#345533" strokeWidth="2"/>
        </>
      case 'r':
        return <>
          <path d="M18 16H34V28H43V16H57V28H66V16H82V38L69 46Q65 63 75 77H25Q35 63 31 46L18 38Z"/>
          <path d="M31 46L20 37H80L69 46Z" fill={leaf}/>
          <path d="M44 66V58A6 6 0 0 1 56 58V66Z" fill="#412923" strokeWidth="2"/>
          <path d="M37 50L36 62M63 52L64 60" stroke={etching} strokeWidth="2"/>
        </>
      case 'n':
        return <>
          <path d="M28 76Q30 63 50 50L37 52L24 62Q17 64 12 51L30 29L32 12L44 22L55 11L54 22Q82 30 80 76Z"/>
          <path d="M54 22Q81 23 86 48L77 45Q87 52 87 68L72 65Q72 37 54 22Z" fill={leaf}/>
          <path d="M44 24L36 18L37 25M18 53L22 51M31 38L36 35M49 50Q55 47 56 41" fill="none" strokeWidth="4"/>
          <path d="M46 69Q63 53 62 43M59 68L64 58" fill="none" stroke={etching} strokeWidth="2.6"/>
          <path d="M24 45L30 37" stroke={light} strokeWidth="3"/>
        </>
      case 'b':
        return <>
          <path d="M34 54Q40 66 23 77H77Q60 66 66 54Z"/>
          <path d="M50 14C35 29 13 44 37 60H63C87 44 65 29 50 14Z"/>
          <circle cx="50" cy="14" r="6" fill={leaf}/>
          <path d="M63 29L49 46" strokeWidth="5"/>
          <path d="M36 47Q32 41 45 31" stroke={light} strokeWidth="3" fill="none"/>
          <path d="M32 60H68" strokeWidth="5"/>
        </>
      case 'q':
        return <>
          <path d="M13 33L33 46L29 22L44 44L50 14L56 44L71 22L67 46L87 33L72 61V77H28V61Z"/>
          {[ [13,32], [29,21], [50,13], [71,21], [87,32] ].map(([cx,cy]) =>
            <circle key={cx} cx={cx} cy={cy} r="5.5" fill={leaf}/>)}
          <path d="M27 59Q50 53 73 59L72 65Q50 59 28 65Z" fill={leaf}/>
        </>
      case 'k':
        return <>
          <path d="M45 7H55V14H64V23H55V33C88 17 93 43 72 62L75 77H25L28 62C7 43 12 17 45 33V23H36V14H45Z"/>
          <path d="M26 59Q50 55 74 59L72 65Q50 61 28 65Z" fill={leaf}/>
          <path d="M50 32V49M42 40L50 47L58 40" stroke={etching} strokeWidth="3" fill="none"/>
          <path d="M27 46Q22 35 34 35" stroke={light} strokeWidth="3.5" fill="none"/>
        </>
    }
  }

  return <svg className={className} viewBox="0 0 100 100" aria-hidden="true" stroke="#291b1b"
    strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" fill={wood}>
    <defs>
      <linearGradient id={id}>
        <stop stopColor={white ? '#f4c77a' : '#613328'}/>
        <stop offset=".26" stopColor={white ? '#fffce0' : '#996044'}/>
        <stop offset=".56" stopColor={white ? '#ffe2ad' : '#62382e'}/>
        <stop offset=".86" stopColor={shade}/>
        <stop offset="1" stopColor={white ? '#ffdd99' : '#774530'}/>
      </linearGradient>
    </defs>
    {carving()}
    <g transform={type === 'p' ? 'translate(11 0) scale(.78 1)' : undefined}>
      <path d="M17 89Q16 73 35 73H65Q84 73 83 89Z"/>
      <path d="M25 83H39M60 83H72" stroke={etching} strokeWidth="2"/>
      <path d="M50 81Q34 82 31 67Q47 67 50 81Q53 67 69 67Q66 82 50 81Z" fill={leaf} strokeWidth="2.7"/>
    </g>
  </svg>
}
