import inferno from '../public/inferno.svg?raw'
import thunderbolt from '../public/thunderbolt.svg?raw'
import bedrock from '../public/bedrock.svg?raw'
import ogPedro from '../public/og-pedro.svg?raw'

const sprites = { inferno, thunderbolt, bedrock, 'og-pedro': ogPedro }

// Keep the gradients in the same document as the pieces for mobile WebKit.
// Prefix both IDs and their references, since the sets reuse names like "light".
const definitions = Object.entries(sprites).map(([skin, svg]) =>
  svg.replace(/\b(id="|href="#|url\(#)/g, '$1piece-' + skin + '-')
).join('')

export function PieceSprites() {
  // Only the bundled artwork above is inserted here. Keep it mounted once,
  // outside the board and dialogs, without hiding paint servers with display:none.
  return <div aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
    dangerouslySetInnerHTML={{ __html: definitions }}/>
}

export function hasSprite(skin: string) {
  return Object.hasOwn(sprites, skin)
}
