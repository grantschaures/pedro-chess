import { useState } from 'react'
import { Chess } from 'chess.js'
import { ArrowLeft, Check, ChessKnight, Eye, Grid2X2, LockKeyhole, PackageCheck } from 'lucide-react'
import type { Preferences } from './Board'
import { Modal, pedroDescription } from './Dialogs'
import { Pedro } from './Pedro'
import { Piece } from './Piece'
import { catalog, owns, type Product, type Purchases } from './catalog'

const categories = [
  ['skin', 'Piece Skins', ChessKnight],
  ['theme', 'Boards', Grid2X2],
] as const
const filters = [['owned', 'Owned', PackageCheck], ...categories] as const

type Props = {
  settings: Preferences
  purchases: Purchases
  coins: number
  equip: (item: Product) => Promise<boolean>
}

// Each set has a little stage behind the actual pieces used in practice.
function Scenery({ skin }: { skin: string }) {
  return <svg className="scenery" viewBox="0 0 240 130" preserveAspectRatio="xMidYMid slice">
    {skin === 'arcade' && <>
      <circle cx="120" cy="66" r="55" fill="#ffc366"/>
      {[48, 56, 65, 75, 86, 98].map((y, i) =>
        <rect key={y} x="62" y={y} width="116" height={2 + i} fill="#e74790"/>)}
      <path fill="#291448" d="M0 44h11v-9h6v9h8v20h8V52h17v21h22v-9h16v21h64V67h16V51h7v-9h5v9h7v19h14V39h16v18h8V27h15v103H0Z"/>
      <path stroke="#ff8eeb" strokeWidth="3" strokeDasharray="4 4" d="M5 53h18M5 60h18M36 60h11M205 45h9M205 51h9M228 34h14M228 41h14"/>
      <path d="M0 90H240M0 100H240M0 114H240M120 78 0 120M120 78l-61 52M120 78l61 52M120 78l120 42" stroke="#d968ff" strokeWidth="1.5"/>
    </>}
    {skin === 'prism' && <>
      <path fill="#71e6ff" opacity=".48" d="M0 0h44L29 55 0 36Zm29 55L94 0 77 104Zm109 25L171 0h20Zm48-23L240 6v58Z"/>
      <path fill="#dfffff" opacity=".36" d="M0 0l29 55L0 93Zm44 0h50L29 55Zm127 0h-47l14 80Zm20 0h49l-54 57Z"/>
      <path fill="#4042b9" opacity=".65" d="M0 77 29 55l-6 75H0Zm29-22 48 49-54 26Zm109 25 48-23 54 73Z"/>
      <path fill="#80f6ff" opacity=".5" d="m0 112 23 18h100l-46-26Zm138-32 28 50h74Zm48-23 54 7v66Z"/>
    </>}
    {skin === 'og-pedro' && <g fill="none" stroke="#ffdb95">
      <path d="M5 130V6H235V130M11 130V12H229V130" opacity=".75"/>
      <path d="M8 130V9H232V130" strokeWidth="5" strokeDasharray="1.2 2 1.2 2 1.2 2 1.2 9"/>
      <path d="M16 101Q16 48 78 48Q78 33 120 18Q162 33 162 48Q224 48 224 101" strokeWidth="2" opacity=".42"/>
    </g>}
    {skin === 'royal' && <g fill="none" stroke="#f7c675" opacity=".7">
      <path d="M4 130V4H236V130M9 130V18Q18 18 18 9H222Q222 18 231 18V130"/>
      <path d="M20 120V64Q20 42 56 26Q86 43 86 56M220 120V64Q220 42 184 26Q154 43 154 56"/>
      <path strokeWidth="3" d="M64 116V72Q64 38 120 14Q176 38 176 72V116"/>
    </g>}
    {skin === 'inferno' && <>
      <path fill="#ff9627" d="M0 108V49Q21 70 12 28Q37 44 34 69Q47 54 42 38Q67 54 59 92Q83 78 72 33Q113 70 104 89L147 87Q144 60 174 40Q162 61 184 72Q177 28 205 18Q189 49 215 62Q212 29 240 36L240 130H0Z"/>
      <path fill="#ffed66" d="M0 112V76Q20 98 21 61Q34 81 31 93L75 105Q84 79 100 80H172Q194 87 211 37Q218 81 205 97Q231 80 232 49L240 73V116Z"/>
      <path fill="#991622" d="M0 95L22 108 81 103 157 112 226 101 240 89V130H0Z"/>
      <path fill="#ff6027" d="M0 100L48 114 39 118 85 130 23 119 37 114ZM240 105L185 115 195 118 153 130 208 119 203 115Z"/>
    </>}
    {skin === 'thunderbolt' && <>
      <path fill="#171555" opacity=".6" d="M0 0H240V31Q231 25 220 31Q208 15 187 26Q169 7 148 21Q129 11 112 22Q88 0 71 20Q49 12 37 28Q18 17 0 31Z"/>
      <path fill="#72edff" d="M69 0L34 31 49 29 11 89 68 21 49 25 87 0ZM187 0L175 23 204 42 187 40 236 87 207 50 220 51 188 20 198 0Z"/>
      <path d="M80 0L43 28 57 25 17 80M193 0L182 21 213 47 199 45 233 83M183 22L151 36 160 36 132 66M45 42L19 46 23 40 0 51" stroke="#fff" strokeWidth="2" fill="none"/>
      <path fill="#1c217e" d="M0 112L53 81 72 90 112 63 160 85 207 64 240 98V130H0Z"/>
    </>}
    {skin === 'bedrock' && <>
      <circle cx="132" cy="60" r="48" fill="#ffebb2" opacity=".84"/>
      <path d="M0 66L44 26 63 30 78 19 133 68 182 22 201 31 240 8V130H0Z" fill="#638b76"/>
      <path d="M0 75L44 26 32 57 63 30 78 19 64 57 134 72 182 22 171 57 201 31 240 8 211 57 240 45V130H0Z" fill="#41695c"/>
      <path d="M0 48L16 43 28 63 23 69 40 88 73 96 147 93 190 84 209 68 219 40 240 33V130H0Z" fill="#33413e"/>
      <path d="M0 45L17 41 27 55 15 51 6 60 0 60ZM214 51L218 39 240 29V43L229 40Z M0 102L51 96 118 108 207 97 240 92V110L178 107 112 116 32 105 0 115Z" fill="#97ba4d"/>
      <path d="M0 130V92L19 113 25 91 31 120 59 112 51 130ZM240 130V87L218 114 214 102 209 121 171 112 182 130Z" fill="#1d4335"/>
    </>}
    {skin !== 'classic' && [[22,24],[73,32],[181,28],[215,46],[46,15],[157,14]].map(([x,y],i) =>
      <path key={x} transform={'translate(' + x + ' ' + y + ') scale(' + (i % 2 ? .55 : 1) + ')'}
        d="M0-6 1-1 5 0 1 1 0 6-1 1-5 0-1-1Z" fill="#fff7d1"/>)}
  </svg>
}

function Artwork({ item }: { item: Product }) {
  if (item.kind === 'theme') return <span aria-hidden className={'product-art board-art ' + item.id}/>
  return <span aria-hidden className={'product-art skin-art ' + item.id}>
    <Scenery skin={item.id}/>
    <Piece code="bn" skin={item.id} className="figure left"/>
    <Piece code="br" skin={item.id} className="figure right"/>
    <Piece code={item.id === 'royal' || item.id === 'og-pedro' ? 'wk' : 'wq'} skin={item.id} className="figure center"/>
  </span>
}

const position = new Chess().board().flat()

function PreviewBoard({ theme, skin }: Pick<Preferences, 'theme' | 'skin'>) {
  return <div className={'preview-board ' + theme} role="img" aria-label="Starting position preview">
    {position.map((piece, i) =>
      <span key={i} className={'square ' + ((i + Math.floor(i / 8)) % 2 ? 'dark' : 'light')}>
        {piece && <span className="man"><Piece code={piece.color + piece.type} skin={skin}/></span>}
      </span>)}
  </div>
}

function Preview({ item, settings, purchases, coins, equip, close }: Props & { item: Product; close: () => void }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const owned = owns(purchases, item)
  const active = settings[item.kind] === item.id
  const needed = item.price - coins
  const canBuy = owned || needed <= 0

  async function apply() {
    setBusy(true)
    try {
      setFailed(!await equip(item))
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return <Modal panel="preview" title={item.name} close={close}>
    <p className="product-description">{item.description}</p>
    <PreviewBoard skin={item.kind === 'skin' ? item.id : settings.skin}
      theme={item.kind === 'theme' ? item.id : settings.theme}/>
    <div className="purchase-info" role="status">
      {active ? <strong><Check/>Equipped</strong> :
        failed ? 'Couldn’t equip this item. Please try again.' :
        owned ? 'In your collection' :
        canBuy ? coins + ' pedro available · ' + (coins - item.price) + ' left after purchase' :
        'You need ' + needed + ' more pedro'}
    </div>
    {active ? <a className="primary equip" href="#practice"><ArrowLeft/>Back to practice</a> :
      <button className="primary equip" onClick={apply} disabled={busy || !canBuy}>
        {!canBuy && <LockKeyhole/>}{owned ? 'Equip' : <>Buy &amp; equip <span><Pedro/>{item.price} pedro</span></>}
      </button>}
    {!canBuy && <a className="earn" href="#practice">Practice to earn pedro</a>}
  </Modal>
}

export default function Store(props: Props) {
  const [filter, setFilter] = useState<typeof filters[number][0]>('owned')
  const [selected, select] = useState<Product | null>(null)
  const sections = categories.filter(([kind]) => filter === 'owned' || filter === kind)
  const items = filter === 'owned' ? catalog.filter(item => owns(props.purchases, item)) : catalog

  function renderProduct(item: Product) {
    const active = props.settings[item.kind] === item.id
    const owned = owns(props.purchases, item)
    const type = item.kind === 'skin' ? 'Piece skin' : 'Board background'
    const status = active ? 'Equipped' : owned ? 'Owned' : item.price + ' pedro'
    return <button key={item.id} className={'product' + (active ? ' equipped' : '')}
      aria-label={['Preview ' + item.name, type, status].join(', ')} aria-haspopup="dialog" onClick={() => select(item)}>
      <Artwork item={item}/>
      <span className="product-info">
        <b>{item.name}</b>
        <small>{type}</small>
        {owned ? <span className="ownership">{active && <Check/>}{status}</span> :
          <span className="price"><Pedro/>{item.price}</span>}
      </span>
    </button>
  }

  return <>
    <div className="store-bar">
      <div className="filters" role="group" aria-label="Store categories">
        {filters.map(([key, label, Icon]) => <button key={key} aria-pressed={filter === key}
          onClick={() => setFilter(key)}><Icon/>{label}</button>)}
      </div>
      <span><Eye/>Select an item to preview</span>
    </div>
    {sections.map(([kind, label, Icon]) => <section key={kind} className="store-section" aria-label={label}>
      {filter === 'owned' && <h2><Icon/>{label}</h2>}
      <div className="products">{items.filter(item => item.kind === kind).map(renderProduct)}</div>
    </section>)}
    <p className="store-note"><Pedro/>{pedroDescription}</p>
    {selected && <Preview {...props} item={selected} close={() => select(null)}/>}
  </>
}
