// Listes de valeurs des fiches patients. Les libellés des profils podologiques doivent
// correspondre exactement à ceux attendus par l'API (enums côté backend).

export const GROUP_TYPES = [1, 2, 3, 4]
export const DIABETE_TYPES = [1, 2]

// « Normale » (peau, transpiration, circulation) et « Normal » (pieds) ne se combinent avec aucune
// autre valeur de leur liste (option exclusive du formulaire)
export const NORMAL_SKIN = 'Normale'
export const SKIN_TYPES = [NORMAL_SKIN, 'Pâle', 'Cyanosée', 'Sèche', 'Grasse', 'Fine']
export const NORMAL_FOOT = 'Normal'
export const FOOT_TYPES = ['Creux', 'Plat', 'Grec', 'Egyptien', 'Carré', NORMAL_FOOT]
export const NORMAL_SWEAT = 'Normale'
export const SWEAT_TYPES = ['Hyperhidrose', 'Anhidrose', 'Bromidrose', NORMAL_SWEAT]
export const REMARK_TYPES = ['Cors', 'Durillons', 'Crevasses', 'Phlyctènes', 'Cicatrice']
export const NORMAL_CIRCULATION = 'Normale'
export const CIRCULATION_TYPES = [
  NORMAL_CIRCULATION,
  'Pieds froids',
  'Varicosités',
  'Pieds bleutés',
  'Rougeurs',
  'Œdèmes'
]
// Option « Autres » des déformations du pied et affections unguéales : elle ouvre un champ de précision
export const OTHER_OPTION = 'Autres'
export const DERMATOSIS_TYPES = ['Eczéma', 'Psoriasis', 'Verrues', 'Intertrigo G/D']
export const FOOT_DEFORMITY_TYPES = [
  'Orteils en marteau',
  'Hallux valgus',
  'Hallux varus',
  'Quintus valgus',
  'Quintus varus',
  'Hallux rigidus',
  'Autres'
]
export const NAIL_CONDITION_TYPES = [
  'Onycomychoses',
  'Onychogryphoses',
  'Ongles incarnés',
  'Onycholyses',
  'Autres'
]

// Provenance du patient (B-005) : comment il a connu la praticienne, une seule valeur. Libellés
// attendus par l'API (enum ReferralSource) ; le nom de la personne reste dans « Conseillé par »
export const REFERRAL_SOURCES = [
  'Bouche-à-oreille',
  'Médecin',
  'Autre professionnel de santé',
  'Facebook',
  'Instagram',
  'Google',
  'Site internet',
  'Passage devant le cabinet',
  'Autre'
]

// Mutualités belges proposées dans le formulaire patient (champ libre côté API).
export const MUTUALITIES = [
  'Mutualité chrétienne',
  'Solidaris',
  'Partenamut',
  'Mutualité libérale',
  'Mutualité neutre',
  'Helan',
  'Freie Krankenkasse',
  'CAAMI',
  'HR Rail'
]
