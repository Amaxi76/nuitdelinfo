// Blackjack rules and the coach's maths, without three.js or Vue (checked by blackjack.check.ts).
// Rules: 6-deck shoe, dealer peeks for blackjack, stands on all 17s, blackjack pays 3:2, double on the first two cards.

export interface Card {
  rank: number // 1 = ace … 11 J, 12 Q, 13 K
  suit: number // 0 ♠, 1 ♥, 2 ♦, 3 ♣
}

export const DECKS = 6
export const RESHUFFLE_AT = 78 // cut card: 1.5 decks left
export const value = (c: Card) => Math.min(c.rank, 10) // ace = 1 here, promoted to 11 by best()
export const hiLo = (c: Card) => (c.rank >= 2 && c.rank <= 6 ? 1 : c.rank === 1 || c.rank >= 10 ? -1 : 0)

export function newShoe(decks = DECKS): Card[] {
  const shoe: Card[] = []
  for (let d = 0; d < decks; d++) for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) shoe.push({ rank: r, suit: s })
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shoe[i], shoe[j]] = [shoe[j]!, shoe[i]!]
  }
  return shoe
}

// Hard sum (aces = 1) and whether an ace is held; best() promotes one ace to 11 when it fits.
const best = (hard: number, ace: boolean) => (ace && hard + 10 <= 21 ? hard + 10 : hard)
export function score(cards: Card[]) {
  const hard = cards.reduce((s, c) => s + value(c), 0)
  const ace = cards.some((c) => c.rank === 1)
  const total = best(hard, ace)
  return { hard, total, soft: total !== hard }
}
export const isBlackjack = (cards: Card[]) => cards.length === 2 && score(cards).total === 21

// Counts of unseen cards by value (index 1..10), from which every probability is drawn.
export function composition(unseen: Card[]) {
  const n = new Array<number>(11).fill(0)
  for (const c of unseen) n[value(c)]!++
  return n
}
const probs = (comp: number[]) => {
  const total = comp.reduce((a, b) => a + b, 0)
  return comp.map((k) => k / total)
}

// Exact chance that the next card takes the hand over 21.
export function bustChance(cards: Card[], comp: number[]) {
  const { hard } = score(cards)
  const p = probs(comp)
  let bust = 0
  for (let v = 1; v <= 10; v++) if (hard + v > 21) bust += p[v]!
  return bust
}

// Dealer outcome probabilities [17, 18, 19, 20, 21, bust] from the up card, knowing he has no blackjack.
// shortcut: draws use the current shoe proportions without depleting them (≈ exact for a 6-deck shoe), upgrade to a
// recursive depletion model only if single-deck games are added.
export type DealerOdds = [number, number, number, number, number, number]
export function dealerOdds(up: number, comp: number[]): DealerOdds {
  const p = probs(comp)
  const memo = new Map<number, DealerOdds>()
  const from = (hard: number, ace: boolean): DealerOdds => {
    const out: DealerOdds = [0, 0, 0, 0, 0, 0]
    if (hard > 21) return ((out[5] = 1), out)
    const t = best(hard, ace)
    if (t >= 17) return ((out[t - 17] = 1), out)
    const key = hard * 2 + (ace ? 1 : 0)
    const hit = memo.get(key)
    if (hit) return hit
    for (let v = 1; v <= 10; v++) {
      const next = from(hard + v, ace || v === 1)
      for (let i = 0; i < 6; i++) out[i]! += p[v]! * next[i]!
    }
    memo.set(key, out)
    return out
  }
  // Hole card: the dealer already peeked, so the card that would make blackjack is ruled out.
  const banned = up === 1 ? 10 : up === 10 ? 1 : 0
  const norm = 1 - (banned ? p[banned]! : 0)
  const out: DealerOdds = [0, 0, 0, 0, 0, 0]
  for (let v = 1; v <= 10; v++) {
    if (v === banned) continue
    const next = from(up + v, up === 1 || v === 1)
    for (let i = 0; i < 6; i++) out[i]! += (p[v]! / norm) * next[i]!
  }
  return out
}

// Expected gain per unit bet of each action, from the player's hand and the dealer's odds.
export function actionEVs(cards: Card[], up: number, comp: number[]) {
  const p = probs(comp)
  const d = dealerOdds(up, comp)
  const standEV = (t: number) => {
    if (t > 21) return -1
    let ev = d[5]!
    for (let k = 17; k <= 21; k++) ev += k < t ? d[k - 17]! : k > t ? -d[k - 17]! : 0
    return ev
  }
  const memo = new Map<number, number>()
  const hitEV = (hard: number, ace: boolean): number => {
    const key = hard * 2 + (ace ? 1 : 0)
    if (memo.has(key)) return memo.get(key)!
    let ev = 0
    for (let v = 1; v <= 10; v++) {
      const h = hard + v
      const a = ace || v === 1
      ev += p[v]! * (h > 21 ? -1 : Math.max(standEV(best(h, a)), hitEV(h, a)))
    }
    memo.set(key, ev)
    return ev
  }
  const { hard, total } = score(cards)
  const ace = cards.some((c) => c.rank === 1)
  let dbl = 0
  for (let v = 1; v <= 10; v++) dbl += p[v]! * (hard + v > 21 ? -1 : standEV(best(hard + v, ace || v === 1)))
  return { stand: standEV(total), hit: hitEV(hard, ace), double: cards.length === 2 ? 2 * dbl : null, dealer: d }
}

export type Action = 'stand' | 'hit' | 'double'
export const actionName: Record<Action, string> = { stand: 'Rester', hit: 'Tirer', double: 'Doubler' }
const rankName = (r: number) => (r === 1 ? 'As' : r >= 10 ? '10' : String(r))
const pct = (x: number) => `${Math.round(x * 100)} %`

// The coach's advice: the action with the best expectation, explained from the numbers of this very hand.
export function advise(cards: Card[], up: number, comp: number[], canDouble: boolean) {
  const ev = actionEVs(cards, up, comp)
  const options: [Action, number][] = [['stand', ev.stand], ['hit', ev.hit]]
  if (canDouble && ev.double !== null) options.push(['double', ev.double])
  const [action] = options.reduce((a, b) => (b[1] > a[1] ? b : a))
  const { total, soft } = score(cards)
  const bust = bustChance(cards, comp)
  const dBust = ev.dealer[5]
  const upName = rankName(up)
  const weak = up >= 2 && up <= 6
  let why: string
  if (action === 'double')
    why = `${soft ? 'Main souple' : 'Total'} de ${total} contre un ${upName} : une seule carte suffit souvent à battre le croupier, qui saute dans ${pct(dBust)} des cas. Doubler rapporte ${(ev.double! * 100).toFixed(1)} % de la mise initiale, contre ${(ev.hit * 100).toFixed(1)} % en tirant simplement.`
  else if (action === 'hit' && bust === 0)
    why = `${soft ? `Main souple de ${total} : l'As peut redevenir 1, aucune` : `Avec ${total}, aucune`} carte ne peut vous faire dépasser 21. Tirer ne coûte rien et améliore la main.`
  else if (action === 'hit')
    why = `Avec ${total}, vous sauteriez dans ${pct(bust)} des cas en tirant, mais rester ne gagnerait que si le croupier saute (${pct(dBust)} avec un ${upName}). Tirer améliore l'espérance de ${((ev.hit - ev.stand) * 100).toFixed(1)} points.`
  else if (weak && total < 17)
    why = `Le croupier montre un ${upName}, une carte faible : il doit tirer et sautera dans ${pct(dBust)} des cas. Avec ${total}, vous sauteriez dans ${pct(bust)} des cas : laissez-lui prendre le risque.`
  else
    why = `${total} est une main solide : ${bust > 0 ? `toute carte au-dessus de ${21 - score(cards).hard} vous ferait sauter (${pct(bust)})` : 'tirer ne peut presque rien apporter'}. Rester garde l'espérance la plus haute.`
  return { action, why, ev, bust }
}

// Hi-Lo: running count, true count per deck left, and the player's edge it implies (≈ +0.5 % per true point).
export function counting(running: number, cardsLeft: number) {
  const decks = Math.max(cardsLeft / 52, 0.5)
  const trueCount = running / decks
  const edge = -0.5 + 0.5 * trueCount
  const units = trueCount < 2 ? 1 : Math.min(8, 2 ** Math.floor(trueCount - 1)) // classic 1-8 bet spread
  const tip =
    trueCount >= 2
      ? `Le sabot est riche en 10 et en As : les blackjacks (payés 3:2) sont plus fréquents et le croupier saute plus souvent. Avantage au joueur : misez ${units} unités.`
      : trueCount <= -1
        ? 'Le sabot est riche en petites cartes : le croupier complète facilement ses mains. Mise minimale conseillée.'
        : 'Compte neutre : la maison garde son petit avantage. Restez à la mise minimale.'
  return { decks, trueCount, edge, units, tip }
}
