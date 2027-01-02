import { Chess, DEFAULT_POSITION, type Move } from 'chess.js'
import { drillLength, turn, type Line, type Round } from './trainer.ts'

export const minElo = 250
export const maxElo = 3200
export const eloMarks = [minElo, 1000, 1600, 2000, 2400, maxElo]
const stockfishMin = 1320
const stockfishMax = 3190

// The first four FEN fields include side to move, castling rights and en passant.
// Use the full history, including the drill, without replaying it on every turn.
function repeated(moves: Move[], fen: string) {
  const position = (value: string) => value.split(' ', 4).join(' ')
  const key = position(fen)
  let count = position(DEFAULT_POSITION) === key ? 1 : 0
  for (const move of moves) {
    if (position(move.after) === key && ++count === 3) return true
  }
  return false
}

export function gameState(line: Line) {
  const board = new Chess(line.moves.at(-1)?.after)
  const color = board.turn()
  const legal = board.moves({ verbose: true })
  let result: string | null = null
  if (!legal.length) {
    result = board.inCheck() ? (color === 'b' ? 'White wins by checkmate' : 'Black wins by checkmate') : 'Draw by stalemate'
  } else if (board.isInsufficientMaterial()) result = 'Draw by insufficient material'
  else if (board.isDrawByFiftyMoves()) result = 'Draw by 50-move rule'
  else if (repeated(line.moves, board.fen())) result = 'Draw by repetition'
  return { color, legal, result }
}

// Both players choose from the same list of legal chess.js moves.
export function appendMove(round: Round, move: Move): Round {
  const { line, ply } = round
  if (turn(round) !== 'finished' || move.before !== line.moves.at(-1)?.after) return round
  return { ...round, line: { ...line, moves: [...line.moves, move] }, ply: ply + 1, error: undefined }
}

// The last player move is either the latest move or the one before the engine reply.
export function takeBack(round: Round): Round {
  const { line, side, ply } = round
  const before = line.moves[ply - 1]?.color === side ? ply - 1 : ply - 2
  if (before >= drillLength(line)) {
    return { ...round, ply: before, line: { ...line, moves: line.moves.slice(0, before) } }
  }
  // In live practice a take-back can also reopen a branch, including after
  // the first engine reply. Restore the exact options from before the player's move.
  if (!line.live) return round
  const target = round.manualMoves.lastIndexOf(true)
  if (target < 0) return round
  const live = { ...line.live, positions: line.live.positions.slice(0, target + 1) }
  return { ...round, ply: target, hint: null, error: undefined, manualMoves: round.manualMoves.slice(0, target),
    line: { ...line, live, moves: line.moves.slice(0, target) } }
}

export function enginePosition(moves: Move[]) {
  return moves.length ? 'position startpos moves ' + moves.map(move => move.lan).join(' ') : 'position startpos'
}

export function engineCommands(line: Line, elo: number) {
  const commands = ['setoption name UCI_LimitStrength value ' + (elo < maxElo)]
  if (elo < maxElo) commands.push('setoption name UCI_Elo value ' + Math.max(stockfishMin, Math.min(elo, stockfishMax)))
  commands.push(enginePosition(line.moves), 'go movetime ' + (elo === maxElo ? 700 : 250))
  return commands
}

export function computerChoice(legal: Move[], best: string, elo: number, random = Math.random) {
  const engineMove = legal.find(move => move.lan === best)
  if (!engineMove || elo >= stockfishMin || legal.length === 1) return engineMove
  // Below Stockfish's floor, gradually mix in other legal choices.
  const chance = .9 * (stockfishMin - elo) / (stockfishMin - minElo)
  if (random() >= chance) return engineMove
  const alternatives = legal.filter(move => move !== engineMove)
  return alternatives[Math.floor(random() * alternatives.length)]
}
