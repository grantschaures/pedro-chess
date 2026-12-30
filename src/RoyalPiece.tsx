import { useId } from 'react'

// The carved pieces sit on a common stepped plinth, with a slimmer one for pawns.
export function RoyalPiece({ code, className }: { code: string; className?: string }) {
  const id = useId()
  const light = code[0] === 'w'
  const type = code[1]
  const gold = `url(#${id}-gold)`
  const stone = `url(#${id}-stone)`
  const rim = light ? '#32222a' : '#100e1b'
  const shadow = light ? '#b98d60' : '#0d0b19'
  const highlight = light ? '#fff' : '#a19baf'
  const jewel = light ? '#d51a41' : '#00bf99'
  const footScale = type === 'p' ? .8 : type === 'k' || type === 'q' ? 1.05 : 1

  function gem(x: number, y: number, scale = 1) {
    return <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0-11 9 0 0 11-9 0Z" fill={gold} strokeWidth="2.2"/>
      <path d="M0-7 5.5 0 0 7-5.5 0Z" fill={jewel} strokeWidth="1.4"/>
      <path d="M0-6 4.5 0H0L-4.5 0Z" fill={light ? '#ff7790' : '#7fffdc'} stroke="none"/>
      <path d="M0 0H4.5L0 6Z" fill="#190f34" opacity=".55" stroke="none"/>
    </g>
  }

  function carving() {
    switch (type) {
      case 'p':
        return <>
          <path d="M40 50A18 18 0 1 1 60 50Q57 65 69 77H31Q43 65 40 50Z"/>
          <path d="M36 36Q35 24 49 22Q40 26 36 36M42 57Q42 65 36 72L41 71 46 57Z" fill={highlight} stroke="none"/>
          <rect x="33" y="48" width="34" height="8" rx="4" fill={gold}/>
          {gem(50, 53, .82)}
        </>
      case 'r':
        return <>
          <path d="M18 15H32V27H43V15H57V27H68V15H82V37L68 47Q68 64 74 76H26Q32 64 32 47L18 37Z"/>
          <path d="M21 17V32M46 17V26M71 17V26M36 51 33 69" fill="none" stroke={highlight} strokeWidth="2"/>
          <path d="M18 35H82L70 45H30Z" fill={gold}/>
          <path d="M44 68V58Q44 54 50 51Q56 54 56 58V68Z" fill="#181422" stroke={light ? shadow : '#d1a85f'} strokeWidth="2"/>
          {gem(50, 40, .87)}
        </>
      case 'n':
        return <>
          <path d="M34 22 34 9Q42 11 46 19L57 10 56 19Q77 23 85 46L80 44Q87 55 86 66L80 62 80 76H25Q30 62 47 51L37 52 23 62Q17 64 11 54L10 50 23 35Q26 25 34 22Z"/>
          <path d="M56 20Q77 23 85 46L80 44Q87 55 86 66L80 62 80 76H68Q74 38 56 20Z" fill={gold} strokeWidth="2.5"/>
          <path d="M52 40Q54 51 43 59L34 73H26Q30 62 47 51L37 52Z" fill={shadow} stroke="none"/>
          <path d="M26 37 41 46Q52 52 55 36M16 58 22 55M70 35 80 44M72 54 80 62" fill="none" strokeWidth="2.5"/>
          <path d="M34 22Q51 22 55 35L46 48Q60 63 70 66L69 73Q51 68 39 49L48 35Z" fill={gold} strokeWidth="2"/>
          <path d="M30 37Q32 31 40 30Q37 38 30 37M17 50Q18 46 22 47Q20 52 17 50" fill={light ? rim : '#ffdf88'} stroke="none"/>
          <path d="M40 25Q31 26 29 33M58 31Q65 42 63 55" fill="none" stroke={highlight} strokeWidth="2.3"/>
          {gem(45, 47, .86)}
        </>
      case 'b':
        return <>
          <path d="M50 15C42 23 27 34 27 45Q27 55 37 60Q37 70 25 76H75Q63 70 63 60Q73 55 73 45C73 34 58 23 50 15Z"/>
          <path d="M35 49Q29 40 46 27Q39 37 35 49" fill={highlight} stroke="none"/>
          <path d="M63 29 49 44" stroke={rim} strokeWidth="7"/>
          <path d="M63 29 49 44" stroke={gold} strokeWidth="3"/>
          <circle cx="50" cy="14" r="6.5" fill={gold}/>
          <path d="M32 56Q50 60 68 56L66 65Q50 68 34 65Z" fill={gold}/>
          {gem(50, 62, .85)}
        </>
      case 'q':
      case 'k':
        return <>
          <path d="M30 55H70Q65 67 76 76H24Q35 67 30 55Z"/>
          <path d="M36 60 33 71M64 60 67 71" stroke={shadow} strokeWidth="2"/>
          {type === 'q' ? <>
            <path d="M11 34 32 47 28 21 44 41 50 12 56 41 72 21 68 47 89 34 73 62H27Z"/>
            <path d="M11 34 32 47 28 21 44 41 50 12 56 41 72 21 68 47 89 34" stroke={gold} strokeWidth="3" fill="none"/>
            {[[11, 33], [28, 20], [50, 12], [72, 20], [89, 33]].map(([x, y]) =>
              <circle key={x} cx={x} cy={y} r="5.5" fill={gold} strokeWidth="2.8"/>)}
          </> : <>
            <path d="M45 6H55V14H64V23H55V37H45V23H36V14H45Z" fill={gold}/>
            <path d="M29 60C26 51 14 51 14 40C14 25 32 21 50 34C68 21 86 25 86 40C86 51 74 51 71 60Z"/>
            <path d="M37 31Q24 34 39 54M63 31Q76 34 61 54M50 34V49" fill="none" stroke={light ? shadow : '#af925f'} strokeWidth="3"/>
            <path d="M19 41Q16 32 30 30Q22 33 19 41" fill={highlight} stroke="none"/>
          </>}
          <path d="M25 54Q50 46 75 54L73 63Q50 56 27 63Z" fill={gold}/>
          <path d="M33 57 38 56M62 56 67 57" stroke="#fff3b5" strokeWidth="2"/>
          {gem(50, 55, 1.12)}
        </>
      default: return null
    }
  }

  const profile = carving()
  if (!profile) return null
  return <svg className={className} viewBox="0 0 100 100" aria-hidden="true"
    strokeLinejoin="round" strokeLinecap="round" strokeWidth="3.4" stroke={rim} fill={stone}>
    <defs>
      <linearGradient id={id + '-stone'}>
        <stop stopColor={light ? '#e7cba1' : '#221c32'}/>
        <stop offset=".26" stopColor={light ? '#fffef6' : '#56556c'}/>
        <stop offset=".53" stopColor={light ? '#fff7dc' : '#262437'}/>
        <stop offset=".87" stopColor={light ? '#d2b58d' : '#12121e'}/>
        <stop offset="1" stopColor={light ? '#fff2d5' : '#413949'}/>
      </linearGradient>
      <linearGradient id={id + '-gold'}>
        <stop stopColor="#b8721b"/><stop offset=".23" stopColor="#fff7b5"/>
        <stop offset=".45" stopColor="#ffce53"/><stop offset=".77" stopColor="#b26817"/>
        <stop offset=".94" stopColor="#ffe492"/><stop offset="1" stopColor="#bc782c"/>
      </linearGradient>
    </defs>
    {profile}
    <g transform={`translate(50 0) scale(${footScale} 1)`}>
      <path d="M-25 74H25L34 82V90H-34V82Z"/>
      <path d="M-27 73Q0 69 27 73L29 79Q0 76-29 79Z" fill={gold} strokeWidth="2.6"/>
      <rect x="-31" y="84.5" width="62" height="3" fill={gold} stroke="none"/>
    </g>
  </svg>
}
