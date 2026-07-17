// Ten tiers. Level 1 is fixed at 65, level 10 fixed at 250.
// Ads scale from 10 (tier 1) to 40 (tier 10). Prices step up unevenly.
// All values are editable afterwards from the admin panel.
export function buildTiers(){
  const first = 65.00
  const last = 250.00
  const raw = [first]

  for(let i = 1; i < 9; i++){
    const minFloor = raw[i - 1] + 10
    const span = last - 15 - minFloor
    const val = minFloor + Math.random() * Math.max(span, 8)
    raw.push(Math.round(val * 100) / 100)
  }

  raw.push(last)
  raw.sort((a, b) => a - b)
  raw[0] = first
  raw[9] = last

  const adsSteps = [10, 13, 16, 19, 22, 26, 30, 34, 37, 40]

  return raw.map((price, i) => ({
    level: i + 1,
    price,
    ads: adsSteps[i]
  }))
}
