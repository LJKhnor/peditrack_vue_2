/**
 * Comptes de démonstration LOCAUX : crée (ou réutilise) les comptes « demo1 » à « demo10 » et
 * remplit chacun de 50 patients fictifs ayant 10 à 20 soins.
 *
 * Tout passe par l'API REST, comme le frontend : les champs sensibles sont donc chiffrés par
 * le backend exactement comme de vraies données.
 *
 *   npm run seed:demo
 *
 * Variables d'environnement :
 *   DEMO_API_URL            défaut http://localhost:8085/api (refusé s'il ne pointe pas en local)
 *
 * Clés d'inscription : constante REGISTRATION_KEYS ci-dessous, une clé libre par compte qui n'existe
 * pas encore (une inscription consomme sa clé). Inutiles quand les 10 comptes existent déjà.
 *
 * Rejouable : les patients déjà présents sur un compte démo sont supprimés (suppression
 * logique côté backend) avant d'être recréés. Les données sont déterministes (une graine fixe
 * par compte, chaque compte a donc ses propres patients).
 * Les positions sur la carte apparaissent après le passage du géocodage Nominatim (toutes les 4 h).
 */
import {
  CIRCULATION_TYPES,
  DERMATOSIS_TYPES,
  FOOT_DEFORMITY_TYPES,
  FOOT_TYPES,
  MUTUALITIES,
  NAIL_CONDITION_TYPES,
  OTHER_OPTION,
  REMARK_TYPES,
  SKIN_TYPES,
  SWEAT_TYPES
} from '../src/constants/patientOptions'

const API_URL = process.env.DEMO_API_URL ?? 'http://localhost:8085/api'

// Clés d'inscription libres de la base LOCALE, une par compte démo à créer (une inscription consomme
// sa clé). Inutiles une fois les comptes créés : le script se reconnecte alors avec leur mot de passe.
const REGISTRATION_KEYS: string[] = [
  '8B28-D8D1-C52C-061C',
  '82EA-EAC9-1B81-EBED',
  '25FB-3B1F-A359-4E65',
  'D1F9-6A1B-7896-6155',
  'F667-6EA2-1318-3EFC',
  'F862-5FF0-1994-71E7',
  '2813-FB7C-0DCF-97BB',
  '11DA-A886-2F30-E3BC',
  'FFDE-15E7-D362-38CD',
  '8589-E1C4-1F8B-DE6F'
]

const ACCOUNT_COUNT = 10
const DEMO_PASSWORD = 'Demo2026!'

interface DemoUser {
  username: string
  mail: string
  password: string
}

const demoUser = (number: number): DemoUser => ({
  username: `demo${number}`,
  mail: `demo${number}@example.com`,
  password: DEMO_PASSWORD
})
// Adresse publique (hôtel de ville de Namur) : centre de la carte et des zones de chalandise
const DEMO_ADDRESS = { street: "Place d'Armes 1", postalCode: '5000', locality: 'Namur' }

const PATIENTS_PER_ACCOUNT = 50
const MIN_CARES = 10
const MAX_CARES = 20
const CONCURRENCY = 4
const SEED = 20261103

// ── Générateur pseudo-aléatoire déterministe (mulberry32) ──────────────────────────────────

let state = SEED
function random(): number {
  state = (state + 0x6d2b79f5) | 0
  let t = Math.imul(state ^ (state >>> 15), 1 | state)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))
const chance = (probability: number) => random() < probability
const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]
// count éléments distincts, dans l'ordre de la liste
const pickSome = <T>(items: readonly T[], count: number): T[] => {
  const chosen = new Set<T>()
  while (chosen.size < Math.min(count, items.length)) chosen.add(pick(items))
  return items.filter((item) => chosen.has(item))
}
const maybe = <T>(probability: number, value: () => T): T | null =>
  chance(probability) ? value() : null

// ── Données fictives ────────────────────────────────────────────────────────────────────────

const FEMALE_NAMES = [
  'Marie',
  'Jeanne',
  'Monique',
  'Josiane',
  'Christiane',
  'Françoise',
  'Nicole',
  'Martine',
  'Anne',
  'Isabelle',
  'Nathalie',
  'Sophie',
  'Julie',
  'Claire',
  'Danielle',
  'Simone',
  'Germaine',
  'Yvette',
  'Paulette',
  'Colette',
  'Brigitte',
  'Chantal',
  'Véronique',
  'Catherine'
]
const MALE_NAMES = [
  'Jean',
  'Jacques',
  'Michel',
  'André',
  'Pierre',
  'Philippe',
  'Marc',
  'Paul',
  'Joseph',
  'Georges',
  'Roger',
  'Guy',
  'Claude',
  'Daniel',
  'Alain',
  'Luc',
  'Patrick',
  'Christian',
  'Albert',
  'Marcel',
  'René',
  'Francis',
  'Thierry',
  'Didier'
]
const SURNAMES = [
  'Peeters',
  'Janssens',
  'Maes',
  'Jacobs',
  'Mertens',
  'Willems',
  'Claes',
  'Goossens',
  'Wouters',
  'Dubois',
  'Lambert',
  'Dupont',
  'Martin',
  'Simon',
  'Laurent',
  'Leclercq',
  'Renard',
  'Gilles',
  'Collard',
  'Henry',
  'Mathieu',
  'Lemaire',
  'Denis',
  'Thiry',
  'Hubert',
  'Charlier',
  'Fontaine',
  'Piette',
  'Lambotte',
  'Delvaux',
  'Bodart',
  'Collignon',
  'François',
  'Pirotte',
  'Baudoin',
  'Marchal',
  'Noël',
  'Remacle',
  'Massart',
  'Gérard',
  'Hennaux',
  'Jadot',
  'Lecomte',
  'Mouton',
  'Masson',
  'Leroy',
  'Wilmet',
  'Grégoire'
]
// Rues existantes de la région namuroise, pour que le géocodage place les patients sur la carte
const STREETS: [street: string, postalCode: string, locality: string][] = [
  ['Rue de Fer', '5000', 'Namur'],
  ["Rue de l'Ange", '5000', 'Namur'],
  ['Rue Saint-Jacques', '5000', 'Namur'],
  ['Rue Godefroid', '5000', 'Namur'],
  ['Boulevard Cauchy', '5000', 'Namur'],
  ['Rue Rogier', '5000', 'Namur'],
  ['Rue Julie Billiart', '5000', 'Namur'],
  ['Rue de Bruxelles', '5000', 'Namur'],
  ["Boulevard d'Herbatte", '5000', 'Namur'],
  ['Rue Lelièvre', '5000', 'Namur'],
  ['Avenue Reine Astrid', '5000', 'Namur'],
  ['Rue Henri Lecocq', '5000', 'Namur'],
  ['Rue Patenier', '5000', 'Namur'],
  ['Avenue des Combattants', '5000', 'Namur'],
  ['Rue Henri Blès', '5000', 'Namur'],
  ['Avenue Jean Materne', '5100', 'Jambes'],
  ['Chaussée de Marche', '5100', 'Jambes'],
  ['Rue de Dave', '5100', 'Jambes'],
  ['Boulevard de la Meuse', '5100', 'Jambes'],
  ['Rue Mazy', '5100', 'Jambes'],
  ['Chaussée de Liège', '5100', 'Jambes'],
  ['Avenue Prince de Liège', '5100', 'Jambes'],
  ['Chaussée de Dinant', '5100', 'Wépion'],
  ['Chaussée de Marche', '5101', 'Erpent'],
  ['Chaussée de Waterloo', '5002', 'Saint-Servais'],
  ['Chaussée de Louvain', '5004', 'Bouge'],
  ['Chaussée de Charleroi', '5030', 'Gembloux'],
  ['Avenue de la Faculté d’Agronomie', '5030', 'Gembloux'],
  ['Chaussée de Namur', '5170', 'Profondeville'],
  ['Avenue Roi Albert', '5300', 'Andenne'],
  ['Rue de Namur', '5070', 'Fosses-la-Ville'],
  ['Chaussée de Namur', '5310', 'Éghezée']
]
const DOCTORS = [
  'Dr Pierre Delhaye',
  'Dr Sophie Lambot',
  'Dr Marc Henrard',
  'Dr Claire Gobert',
  'Dr Luc Bertrand',
  'Dr Nadia El Amrani',
  'Dr Thomas Wautier',
  'Dr Hélène Dussart'
]
const REFERRERS = [
  'Médecin traitant',
  'Bouche-à-oreille',
  'Pharmacie',
  'Maison de repos',
  'Kinésithérapeute',
  'Infirmière à domicile',
  'Site internet'
]
const COMMENTS = [
  'Se déplace avec une canne',
  'Préfère les rendez-vous en matinée',
  'Malentendant, parler distinctement',
  'Soins à domicile',
  'Vient accompagné de sa fille',
  'Très anxieux lors des soins'
]
const ALLERGIES = ['Latex', 'Pénicilline', 'Iode', 'Sparadrap', 'Nickel', 'Lanoline']
const RECENT_DISEASES = ['Grippe', 'Covid', 'Zona', 'Bronchite', 'Pneumonie']
const RECENT_OPERATIONS = ['Cataracte', 'Genou droit', 'Hanche gauche', 'Vésicule biliaire']
const ANTICOAGULANTS = ['Xarelto', 'Eliquis', 'Sintrom']
const TOE_NOTES = [
  'Incarné bord interne',
  'Incarné bord externe',
  'Ongle épaissi',
  'Mycose',
  'Hématome sous-unguéal',
  'Cor dorsal'
]
const TOE_COMMENTS = [
  'Contrôle au prochain soin',
  'Orthoplastie conseillée',
  'Douleur au chaussage'
]
const REMARK_LOCATIONS = [
  'Sous R2 gauche',
  'Talon droit',
  'Plante, tête du 1er métatarsien',
  'Face latérale R5 droit',
  'Talons, des deux côtés'
]
const PRODUCTS = [
  'Chlorhexidine',
  'Alcool 70 %',
  "Crème à l'urée 10 %",
  'Vaseline salicylée',
  'Isobétadine',
  'Tulle gras',
  'Protection en silicone'
]

// ── Construction des patients ───────────────────────────────────────────────────────────────

type Json = Record<string, unknown>

interface DemoPatient {
  personal: Json
  medical: Json
  cares: Json[]
}

const today = new Date()

function isoDate(date: Date, hour = 0): string {
  const day = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), hour))
  return day.toISOString()
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

function slug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')
}

function phone(): string {
  const two = () => String(int(0, 99)).padStart(2, '0')
  return `04${pick(['70', '71', '72', '75', '76', '77', '78', '79', '85', '86', '95', '96', '97', '98', '99'])} ${two()} ${two()} ${two()}`
}

function buildPersonal(index: number): Json {
  const female = chance(0.6)
  const firstname = pick(female ? FEMALE_NAMES : MALE_NAMES)
  const name = pick(SURNAMES)
  const age = chance(0.75) ? int(60, 94) : int(22, 59)
  const birthdate = new Date(today.getFullYear() - age, int(0, 11), int(1, 28))
  const [street, postalCode, locality] = pick(STREETS)
  const elderly = age >= 75
  const contact = maybe(
    elderly ? 0.7 : 0.15,
    () => `${pick([...FEMALE_NAMES, ...MALE_NAMES])} ${name}`
  )

  return {
    name,
    firstname,
    birthdate: isoDate(birthdate),
    phoneNum: phone(),
    email: maybe(
      elderly ? 0.25 : 0.7,
      () => `${slug(firstname)}.${slug(name)}${index}@example.com`
    ),
    // ~5 % sans adresse, pour la liste « sans position sur la carte »
    address: chance(0.05) ? null : `${street} ${int(1, 180)}, ${postalCode} ${locality}`,
    personOfContact: contact,
    personOfContactPhoneNumber: contact ? phone() : null,
    referenceBy: maybe(0.8, () => pick(REFERRERS)),
    doctor: pick(DOCTORS),
    mutual: pick(MUTUALITIES),
    comments: maybe(0.15, () => pick(COMMENTS))
  }
}

function buildMedical(age: number): Json {
  const diabeteType = chance(age >= 60 ? 0.2 : 0.08) ? (chance(0.85) ? 2 : 1) : 0
  const bleeding = chance(age >= 70 ? 0.18 : 0.05)
  const heart = chance(age >= 70 ? 0.2 : 0.05)
  const thyroid = chance(0.08)
  const drugs = [
    diabeteType === 1 ? 'Insuline' : diabeteType === 2 ? 'Metformine' : null,
    bleeding ? pick(ANTICOAGULANTS) : null,
    heart ? 'Bisoprolol' : null,
    thyroid ? 'L-Thyroxine' : null
  ].filter(Boolean)

  // Les booléens sont envoyés sous les deux noms acceptés par HealthBodyDto (@JsonProperty
  // « isWith… » et setter « with… »), l'un des deux étant ignoré selon la désérialisation.
  const withAliases = (key: string, value: boolean) => ({
    [key]: value,
    [`is${key[0].toUpperCase()}${key.slice(1)}`]: value
  })

  // Choix multiples : le plus souvent un seul, parfois deux
  // Déformations et affections par pied, souvent les mêmes des deux côtés
  const perFoot = (options: readonly string[], probability: number) => {
    const left = chance(probability) ? pickSome(options, chance(0.3) ? 2 : 1) : []
    const right = chance(0.6) ? [...left] : chance(probability) ? pickSome(options, 1) : []
    return { left, right }
  }
  const deformities = perFoot(FOOT_DEFORMITY_TYPES, 0.35)
  const nails = perFoot(NAIL_CONDITION_TYPES, 0.45)
  const hasOther = (sides: { left: string[]; right: string[] }) =>
    [...sides.left, ...sides.right].includes(OTHER_OPTION)
  // « Normale » n'est jamais combinée à une autre transpiration
  // Peau : souvent un seul type, parfois deux (fine et sèche…), « Normale » toujours seule
  const skinTypes = chance(0.7)
    ? chance(0.25)
      ? pickSome(
          SKIN_TYPES.filter((type) => type !== 'Normale'),
          2
        )
      : [pick(SKIN_TYPES)]
    : []
  // Pieds : « Normal » toujours seul ; sinon une voûte (creux, plat), parfois avec une forme
  // d'orteils (grec, égyptien, carré)
  const footPicks = !chance(0.6)
    ? []
    : chance(0.3)
      ? ['Normal']
      : [pick(['Creux', 'Plat']), ...(chance(0.15) ? [pick(['Grec', 'Egyptien', 'Carré'])] : [])]
  const footTypes = FOOT_TYPES.filter((type) => footPicks.includes(type))
  const sweatTypes = chance(0.5)
    ? chance(0.2)
      ? pickSome(
          SWEAT_TYPES.filter((type) => type !== 'Normale'),
          2
        )
      : [pick(SWEAT_TYPES)]
    : []
  const remarkTypes = chance(0.6) ? pickSome(REMARK_TYPES, chance(0.3) ? 2 : 1) : []
  const circulationTypes = chance(age >= 70 ? 0.5 : 0.15)
    ? pickSome(CIRCULATION_TYPES, chance(0.3) ? 2 : 1)
    : []
  const dermatosisTypes = chance(0.15) ? pickSome(DERMATOSIS_TYPES, chance(0.2) ? 2 : 1) : []

  return {
    groupType: diabeteType ? int(1, 3) : chance(0.1) ? 1 : 0,
    diabeteType,
    ...withAliases('withBleedingDisorder', bleeding),
    ...withAliases('withHeartDisorder', heart),
    ...withAliases('withThyroideDisorder', thyroid),
    hasLeftHipProsthesis: chance(age >= 65 ? 0.06 : 0.005),
    hasRightHipProsthesis: chance(age >= 65 ? 0.06 : 0.005),
    hasLeftKneeProsthesis: chance(age >= 65 ? 0.06 : 0.005),
    hasRightKneeProsthesis: chance(age >= 65 ? 0.06 : 0.005),
    // Texte libre (B-015) ; les booléens hasRecent… sont calculés par l'API
    recentDiseases: maybe(0.05, () => pick(RECENT_DISEASES)),
    recentOperations: maybe(0.05, () => pick(RECENT_OPERATIONS)),
    allergies: maybe(0.15, () => pick(ALLERGIES)),
    drugs: drugs.length ? drugs.join(', ') : null,
    skinTypes,
    footTypes,
    sweatTypes,
    remarkTypes,
    remarkLocation: remarkTypes.length && chance(0.7) ? pick(REMARK_LOCATIONS) : null,
    circulationTypes,
    dermatosisTypes,
    // Aucune valeur « côté non précisé » : réservé aux fiches antérieures à la distinction G / D
    footDeformityTypes: [],
    leftFootDeformityTypes: deformities.left,
    rightFootDeformityTypes: deformities.right,
    footDeformityComment: hasOther(deformities) ? 'Pied de Charcot' : null,
    nailConditionTypes: [],
    leftNailConditionTypes: nails.left,
    rightNailConditionTypes: nails.right,
    nailConditionComment: hasOther(nails) ? 'Ongles striés' : null,
    ...buildToes('left', nails.left.length > 0),
    ...buildToes('right', nails.right.length > 0)
  }
}

// Notes d'orteils (R1 = hallux … R5 = quintus), surtout quand une affection unguéale est notée
function buildToes(side: 'left' | 'right', hasNailCondition: boolean): Json {
  const toes: Json = {}
  for (let toe = 1; toe <= 5; toe++) {
    toes[`${side}ToeR${toe}`] = maybe(hasNailCondition ? (toe === 1 ? 0.5 : 0.1) : 0.02, () =>
      pick(TOE_NOTES)
    )
  }
  toes[`${side}ToesComment`] = maybe(hasNailCondition ? 0.2 : 0, () => pick(TOE_COMMENTS))
  return toes
}

function buildCare(medical: Json, date: Date): Json {
  const nails = [
    ...((medical.leftNailConditionTypes ?? []) as string[]),
    ...((medical.rightNailConditionTypes ?? []) as string[])
  ]
  const remarks = (medical.remarkTypes ?? []) as string[]
  const acts = ['coupe et fraisage des ongles']
  const side = () => pick(['droit', 'gauche'])
  if (remarks.includes('Cors')) acts.push(`énucléation d'un cor au 5e orteil ${side()}`)
  if (remarks.includes('Durillons')) acts.push('dégraissage des durillons plantaires')
  if (remarks.includes('Crevasses')) acts.push('soin des crevasses talonnières')
  if (remarks.includes('Phlyctènes')) acts.push('protection des phlyctènes')
  if (remarks.includes('Cicatrice')) acts.push('hydratation de la cicatrice')
  if (nails.includes('Ongles incarnés')) acts.push(`soin d'ongle incarné, hallux ${side()}`)
  if (nails.includes('Onycomychoses')) acts.push('meulage des ongles mycosés')
  if (nails.includes('Onychogryphoses')) acts.push("réduction d'onychogryphose")
  const care = acts.join(', ')

  const tools = ['pince à ongles', 'fraise diamantée']
  if (remarks.includes('Cors') || remarks.includes('Durillons')) tools.push('scalpel lame n°15')
  if (nails.includes('Ongles incarnés')) tools.push('gouge')

  const advice = medical.diabeteType
    ? 'Inspecter les pieds chaque jour, ne jamais marcher pieds nus'
    : ((medical.skinTypes ?? []) as string[]).includes('Sèche')
      ? 'Hydrater les pieds quotidiennement'
      : pick([
          'Porter des chaussures larges et souples',
          'Sécher soigneusement entre les orteils',
          'Éviter de couper les ongles trop court'
        ])

  return {
    date: isoDate(date, 9),
    care: care[0].toUpperCase() + care.slice(1),
    usedProducts: Array.from(new Set([pick(PRODUCTS), pick(PRODUCTS)])).join(', '),
    usedTools: tools.join(', '),
    possibleWounds: chance(0.08)
      ? pick([
          'Légère hémorragie au niveau de l’hallux, désinfectée',
          'Petite plaie au 5e orteil, pansement posé'
        ])
      : null,
    advice: `${advice}. Prochain soin dans ${int(5, 10)} semaines.`,
    careRemark: chance(0.15)
      ? pick(['Patient pressé, soin écourté', 'Arrivé en retard', 'Peau très sensible aujourd’hui'])
      : null
  }
}

function buildCares(medical: Json): Json[] {
  // Dernier soin récent pour la plupart des patients, plus ancien pour ~20 % d'entre eux (qui
  // apparaissent dans « Patients à relancer »), puis en remontant un soin toutes les 5 à 10 semaines
  let date = addDays(today, -(chance(0.8) ? int(3, 60) : int(61, 240)))
  const dates: Date[] = []
  for (let count = int(MIN_CARES, MAX_CARES); count > 0; count--) {
    dates.unshift(date)
    date = addDays(date, -int(35, 70))
  }
  return dates.map((careDate) => buildCare(medical, careDate))
}

function buildPatients(): DemoPatient[] {
  return Array.from({ length: PATIENTS_PER_ACCOUNT }, (_, index) => {
    const personal = buildPersonal(index + 1)
    const age = today.getFullYear() - new Date(personal.birthdate as string).getFullYear()
    const medical = buildMedical(age)
    return { personal, medical, cares: buildCares(medical) }
  })
}

// ── Appels à l'API ──────────────────────────────────────────────────────────────────────────

let token = ''

class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  })
  const text = await response.text()
  const data = text ? JSON.parse(text) : undefined
  if (!response.ok) {
    // erreurs au format ProblemDetail (voir « Contrat d'API » du backend)
    const detail = data?.errors ? JSON.stringify(data.errors) : data?.detail
    throw new ApiError(response.status, `${method} ${path} → ${response.status} ${detail ?? ''}`)
  }
  return data as T
}

async function login(user: DemoUser): Promise<number> {
  token = ''
  const response = await api<{ token: string; id: number }>('POST', '/auth/signin', {
    username: user.username,
    password: user.password
  })
  token = response.token
  return response.id
}

// Le compte existe-t-il ? Un échec de connexion compte pour l'anti-brute-force du backend (5 échecs
// par compte et par IP sur 15 min) : on ne teste donc chaque compte qu'une fois par exécution.
async function accountExists(user: DemoUser): Promise<boolean> {
  try {
    await login(user)
    return true
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return false
    if (error instanceof ApiError && error.status === 429) {
      throw new Error(
        `${user.username} : trop d'échecs de connexion, le backend bloque ce compte 15 minutes. ` +
          `Réessayez plus tard, ou videz les compteurs en local : ` +
          `DELETE FROM login_attempt WHERE attempt_key LIKE '%:demo%';`
      )
    }
    throw error
  }
}

// Inscrit le compte avec la première clé acceptée : une clé déjà consommée (exécution précédente
// interrompue), désactivée ou expirée est refusée (400) et on passe à la suivante.
async function register(user: DemoUser, registrationKeys: string[]): Promise<number> {
  console.log(`Création du compte ${user.username}…`)
  for (let key = registrationKeys.shift(); key; key = registrationKeys.shift()) {
    try {
      await api('POST', '/users/register', { ...user, registrationKey: key })
      return login(user)
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 400) throw error
      console.log(`  clé ${key.slice(0, 4)}… refusée (${error.message}), essai de la suivante`)
    }
  }
  throw new Error(
    `Plus de clé d'inscription libre pour ${user.username} : ajoutez-en dans REGISTRATION_KEYS.`
  )
}

async function seedAccount(number: number, exists: boolean, registrationKeys: string[]) {
  const user = demoUser(number)
  const userId = exists ? await login(user) : await register(user, registrationKeys)
  await api('PUT', `/users/${userId}`, { username: user.username, ...DEMO_ADDRESS })

  const existing = await api<{ id: number }[]>('GET', '/patients')
  await inPool(existing, (patient) => api('DELETE', `/patients/${patient.id}`))

  // Graine propre au compte : chacun a ses patients, toujours les mêmes d'une exécution à l'autre
  state = SEED + number
  const patients = buildPatients()
  let careCount = 0
  await inPool(patients, async ({ personal, medical, cares }) => {
    // La création enregistre la première fiche santé : on y place directement le premier soin
    const [first, ...others] = cares
    const created = await api<{ id: number }>('POST', '/patients', {
      ...personal,
      ...medical,
      ...first
    })
    for (const care of others) {
      await api('POST', `/patients/${created.id}/health`, { ...medical, ...care })
    }
    careCount += cares.length
  })

  const replaced = existing.length ? ` (${existing.length} anciens patients supprimés)` : ''
  console.log(`${user.username} : ${patients.length} patients, ${careCount} soins${replaced}`)
}

async function inPool<T>(items: T[], worker: (item: T) => Promise<void>) {
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
      while (next < items.length) await worker(items[next++])
    })
  )
}

async function main() {
  const host = new URL(API_URL).hostname
  if (!['localhost', '127.0.0.1'].includes(host)) {
    throw new Error(`Refusé : ce script ne s'exécute qu'en local (DEMO_API_URL = ${API_URL}).`)
  }

  const numbers = Array.from({ length: ACCOUNT_COUNT }, (_, index) => index + 1)

  // Vérifie qu'il y a une clé par compte à créer avant de toucher à quoi que ce soit
  const exists = new Map<number, boolean>()
  for (const number of numbers) exists.set(number, await accountExists(demoUser(number)))
  const missing = numbers.filter((number) => !exists.get(number)).map((n) => demoUser(n).username)
  if (missing.length > REGISTRATION_KEYS.length) {
    throw new Error(
      `${missing.length} compte(s) à créer (${missing.join(', ')}) pour ${REGISTRATION_KEYS.length} clé(s) ` +
        `d'inscription : ajoutez des clés libres dans REGISTRATION_KEYS (scripts/seed-demo.ts).`
    )
  }

  const registrationKeys = [...REGISTRATION_KEYS]
  for (const number of numbers) await seedAccount(number, exists.get(number)!, registrationKeys)

  console.log(`
Comptes démo prêts : demo1 à demo${ACCOUNT_COUNT}, mot de passe ${DEMO_PASSWORD}
Les positions sur la carte apparaîtront après le prochain passage du géocodage (toutes les 4 h).`)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
