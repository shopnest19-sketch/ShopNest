const FIRST_NAMES = [
  "Kwame","Kwabena","Kwaku","Yaw","Kofi","Kwadwo","Kwesi","Ama","Akosua","Adwoa",
  "Abena","Akua","Yaa","Efua","Kojo","Nana","Kojovi","Selorm","Elikem","Delali",
  "Mawuli","Enyonam","Sedinam","Kwamena","Ekow","Esi","Aba","Yaayaa","Fiifi","Panyin",
  "Nii","Naa","Adjeley","Adjoa","Korkor","Odarley","Ayikai","Tetteh","Tettey","Ashong",
  "Sowah","Lartey","Okine","Dodoo","Addy","Mensah","Owusu","Boateng","Asante","Agyeman",
  "Osei","Amoah","Appiah","Antwi","Bediako","Danso","Frimpong","Gyasi","Kusi","Nkrumah",
  "Ofori","Opoku","Sarpong","Tetteh","Yeboah","Adjei","Amankwah","Baffour","Darko","Ekuban",
  "Fosu","Gyamfi","Kyei","Manu","Nyarko","Obeng","Prempeh","Quaye","Tetteh","Wiredu",
  "Abdulai","Alhassan","Fuseini","Iddrisu","Mahama","Salifu","Sulemana","Yakubu","Zakaria","Issah",
  "Rashida","Fatima","Hafsat","Zainab","Amina","Hawa","Mariam","Jamila","Sadia","Fauzia",
]

const LAST_NAMES = [
  "Mensah","Owusu","Boateng","Asante","Agyeman","Osei","Amoah","Appiah","Antwi","Bediako",
  "Danso","Frimpong","Gyasi","Kusi","Nkrumah","Ofori","Opoku","Sarpong","Yeboah","Adjei",
  "Amankwah","Baffour","Darko","Ekuban","Fosu","Gyamfi","Kyei","Manu","Nyarko","Obeng",
  "Prempeh","Quaye","Wiredu","Ansah","Bonsu","Duah","Effah","Gyabaah","Hammond","Inkoom",
  "Addo","Ayeh","Baah","Cudjoe","Dontoh","Essien","Fynn","Gyekye","Hagan","Insaidoo",
  "Ackon","Brew","Coleman","Dadson","Essandoh","Ghartey","Hesse","Impraim","Jantuah","Korsah",
  "Lamptey","Mahama","Nortey","Otoo","Plange","Quansah","Richter","Sackey","Tagoe","Van-Ess",
]

export const WINNER_TYPES = [
  "Ad reward","Tier 3 withdrawal","Tier 7 withdrawal","Daily ad bonus",
  "Tier 1 withdrawal","Ad watch payout","Tier 9 withdrawal","Tier 5 withdrawal","Session complete"
]

export function genWinnerNames(count){
  const used = new Set()
  const out = []
  while(out.length < count){
    const f = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)]
    const l = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]
    const masked = l[0] + '.'
    const key = f + ' ' + masked
    if(used.has(key)) continue
    used.add(key)
    out.push({ name: f + ' ' + masked, initials: (f[0] + l[0]).toUpperCase() })
  }
  return out
}

export function randomWinnerEntry(){
  const p = genWinnerNames(1)[0]
  return {
    name: p.name,
    initials: p.initials,
    type: WINNER_TYPES[Math.floor(Math.random() * WINNER_TYPES.length)],
    amount: (11 + Math.random() * 5).toFixed(2)
  }
}

export function buildWinnersFeed(count = 220){
  return genWinnerNames(count).map(p => ({
    name: p.name,
    initials: p.initials,
    type: WINNER_TYPES[Math.floor(Math.random() * WINNER_TYPES.length)],
    amount: (11 + Math.random() * 5).toFixed(2)
  }))
}
