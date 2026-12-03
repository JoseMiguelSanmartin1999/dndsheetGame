/**
 * Armas y armaduras (SRD 5.2.1), equipar/desequipar y cálculo de la CA.
 * Funciones puras: sin Angular, se pueden probar con node.
 */

export type WeaponCategory = 'sencilla' | 'marcial';
export type WeaponKind = 'cuerpo a cuerpo' | 'a distancia';

export interface WeaponData {
  name: string;
  category: WeaponCategory;
  type: WeaponKind;
  damageDie: string;
  damageType: string;
  properties: string;
  mastery: string;
  weight: string;
  price: string;
  finesse: boolean;
  description: string;
}

export type ArmorKind = 'ligera' | 'media' | 'pesada' | 'escudo';

export interface ArmorData {
  name: string;
  kind: ArmorKind;
  /** CA base (o bonificador, en el escudo). */
  base: number;
  /** Máximo de Des que suma (null = sin límite, 0 = no suma). */
  dexCap: number | null;
  strength: number | null;
  stealthDisadvantage: boolean;
  weight: string;
  price: string;
}

const MASTERY: Record<string, string> = {
  Derribar: 'Si aciertas, el objetivo hace una salvación de Constitución (CD 8 + mod. de ataque + competencia) o queda derribado.',
  Debilitar: 'Si aciertas, el objetivo tiene desventaja en su siguiente tirada de ataque antes del inicio de tu próximo turno.',
  Empujar: 'Si aciertas, puedes empujar al objetivo hasta 3 m en línea recta si es Grande o más pequeño.',
  Hendir: 'Si aciertas a una criatura, puedes hacer otra tirada de ataque contra otra criatura a 1,5 m de ella (una vez por turno).',
  Mellar: 'El ataque adicional de la propiedad Ligera forma parte de la acción de Atacar, no de una acción adicional (una vez por turno).',
  Molestar: 'Si aciertas y causas daño, tienes ventaja en tu siguiente ataque contra esa criatura antes del final de tu próximo turno.',
  Ralentizar: 'Si aciertas y causas daño, reduces la velocidad del objetivo en 3 m hasta el inicio de tu próximo turno.',
  Rozar: 'Si fallas, causas igualmente daño igual al modificador de característica del ataque.',
};

type W = [string, WeaponCategory, WeaponKind, string, string, string, string, string, string];
const WEAPON_ROWS: W[] = [
  // Sencillas cuerpo a cuerpo
  ['Bastón', 'sencilla', 'cuerpo a cuerpo', '1d6', 'Contundente', 'Versátil (1d8)', 'Derribar', '2 kg', '2 pp'],
  ['Daga', 'sencilla', 'cuerpo a cuerpo', '1d4', 'Perforante', 'Sutil, ligera, arrojadiza (6/18 m)', 'Mellar', '0,5 kg', '2 po'],
  ['Garrote', 'sencilla', 'cuerpo a cuerpo', '1d4', 'Contundente', 'Ligera', 'Ralentizar', '1 kg', '1 pp'],
  ['Gran garrote', 'sencilla', 'cuerpo a cuerpo', '1d8', 'Contundente', 'A dos manos', 'Empujar', '5 kg', '2 pp'],
  ['Hacha de mano', 'sencilla', 'cuerpo a cuerpo', '1d6', 'Cortante', 'Ligera, arrojadiza (6/18 m)', 'Molestar', '1 kg', '5 po'],
  ['Hoz', 'sencilla', 'cuerpo a cuerpo', '1d4', 'Cortante', 'Ligera', 'Mellar', '1 kg', '1 po'],
  ['Jabalina', 'sencilla', 'cuerpo a cuerpo', '1d6', 'Perforante', 'Arrojadiza (9/36 m)', 'Ralentizar', '1 kg', '5 pp'],
  ['Lanza', 'sencilla', 'cuerpo a cuerpo', '1d6', 'Perforante', 'Arrojadiza (6/18 m), versátil (1d8)', 'Debilitar', '1,5 kg', '1 po'],
  ['Martillo ligero', 'sencilla', 'cuerpo a cuerpo', '1d4', 'Contundente', 'Ligera, arrojadiza (6/18 m)', 'Mellar', '1 kg', '2 po'],
  ['Maza', 'sencilla', 'cuerpo a cuerpo', '1d6', 'Contundente', '—', 'Debilitar', '2 kg', '5 po'],
  // Sencillas a distancia
  ['Arco corto', 'sencilla', 'a distancia', '1d6', 'Perforante', 'Munición (24/96 m), a dos manos', 'Molestar', '1 kg', '25 po'],
  ['Ballesta ligera', 'sencilla', 'a distancia', '1d8', 'Perforante', 'Munición (24/96 m), recarga, a dos manos', 'Ralentizar', '2,5 kg', '25 po'],
  ['Dardo', 'sencilla', 'a distancia', '1d4', 'Perforante', 'Sutil, arrojadiza (6/18 m)', 'Molestar', '0,1 kg', '5 pc'],
  ['Honda', 'sencilla', 'a distancia', '1d4', 'Contundente', 'Munición (9/36 m)', 'Ralentizar', '—', '1 pp'],
  // Marciales cuerpo a cuerpo
  ['Alabarda', 'marcial', 'cuerpo a cuerpo', '1d10', 'Cortante', 'Pesada, alcance, a dos manos', 'Hendir', '3 kg', '20 po'],
  ['Cimitarra', 'marcial', 'cuerpo a cuerpo', '1d6', 'Cortante', 'Sutil, ligera', 'Mellar', '1,5 kg', '25 po'],
  ['Espada corta', 'marcial', 'cuerpo a cuerpo', '1d6', 'Perforante', 'Sutil, ligera', 'Molestar', '1 kg', '10 po'],
  ['Espada larga', 'marcial', 'cuerpo a cuerpo', '1d8', 'Cortante', 'Versátil (1d10)', 'Debilitar', '1,5 kg', '15 po'],
  ['Espadón', 'marcial', 'cuerpo a cuerpo', '2d6', 'Cortante', 'Pesada, a dos manos', 'Rozar', '3 kg', '50 po'],
  ['Guja', 'marcial', 'cuerpo a cuerpo', '1d10', 'Cortante', 'Pesada, alcance, a dos manos', 'Rozar', '3 kg', '20 po'],
  ['Hacha a dos manos', 'marcial', 'cuerpo a cuerpo', '1d12', 'Cortante', 'Pesada, a dos manos', 'Hendir', '3,5 kg', '30 po'],
  ['Hacha de batalla', 'marcial', 'cuerpo a cuerpo', '1d8', 'Cortante', 'Versátil (1d10)', 'Derribar', '2 kg', '10 po'],
  ['Lanza de caballería', 'marcial', 'cuerpo a cuerpo', '1d10', 'Perforante', 'Pesada, alcance, a dos manos (salvo a caballo)', 'Derribar', '3 kg', '10 po'],
  ['Látigo', 'marcial', 'cuerpo a cuerpo', '1d4', 'Cortante', 'Sutil, alcance', 'Ralentizar', '1,5 kg', '2 po'],
  ['Lucero del alba', 'marcial', 'cuerpo a cuerpo', '1d8', 'Perforante', '—', 'Debilitar', '2 kg', '15 po'],
  ['Mangual', 'marcial', 'cuerpo a cuerpo', '1d8', 'Contundente', '—', 'Debilitar', '1 kg', '10 po'],
  ['Martillo de guerra', 'marcial', 'cuerpo a cuerpo', '1d8', 'Contundente', 'Versátil (1d10)', 'Empujar', '2,5 kg', '15 po'],
  ['Mazo', 'marcial', 'cuerpo a cuerpo', '2d6', 'Contundente', 'Pesada, a dos manos', 'Derribar', '5 kg', '10 po'],
  ['Pica', 'marcial', 'cuerpo a cuerpo', '1d10', 'Perforante', 'Pesada, alcance, a dos manos', 'Empujar', '9 kg', '5 po'],
  ['Pico de guerra', 'marcial', 'cuerpo a cuerpo', '1d8', 'Perforante', 'Versátil (1d10)', 'Debilitar', '1 kg', '5 po'],
  ['Ropera', 'marcial', 'cuerpo a cuerpo', '1d8', 'Perforante', 'Sutil', 'Molestar', '1 kg', '25 po'],
  ['Tridente', 'marcial', 'cuerpo a cuerpo', '1d8', 'Perforante', 'Arrojadiza (6/18 m), versátil (1d10)', 'Derribar', '2 kg', '5 po'],
  // Marciales a distancia
  ['Arco largo', 'marcial', 'a distancia', '1d8', 'Perforante', 'Munición (45/180 m), pesada, a dos manos', 'Ralentizar', '1 kg', '50 po'],
  ['Ballesta de mano', 'marcial', 'a distancia', '1d6', 'Perforante', 'Munición (9/36 m), ligera, recarga', 'Molestar', '1,5 kg', '75 po'],
  ['Ballesta pesada', 'marcial', 'a distancia', '1d10', 'Perforante', 'Munición (30/120 m), pesada, recarga, a dos manos', 'Empujar', '9 kg', '50 po'],
  ['Cerbatana', 'marcial', 'a distancia', '1', 'Perforante', 'Munición (7,5/30 m), recarga', 'Molestar', '0,5 kg', '10 po'],
  ['Mosquete', 'marcial', 'a distancia', '1d12', 'Perforante', 'Munición (12/36 m), recarga, a dos manos', 'Ralentizar', '5 kg', '500 po'],
  ['Pistola', 'marcial', 'a distancia', '1d10', 'Perforante', 'Munición (9/27 m), recarga', 'Molestar', '1,5 kg', '250 po'],
];

export const WEAPONS: WeaponData[] = WEAPON_ROWS.map(([name, category, type, damageDie, damageType, properties, mastery, weight, price]) => ({
  name, category, type, damageDie, damageType, properties, mastery, weight, price,
  finesse: /sutil/i.test(properties),
  description: `${mastery}: ${MASTERY[mastery] ?? ''}`.trim(),
}));

export const ARMORS: ArmorData[] = [
  { name: 'Armadura acolchada', kind: 'ligera', base: 11, dexCap: null, strength: null, stealthDisadvantage: true, weight: '4 kg', price: '5 po' },
  { name: 'Armadura de cuero', kind: 'ligera', base: 11, dexCap: null, strength: null, stealthDisadvantage: false, weight: '5 kg', price: '10 po' },
  { name: 'Armadura de cuero tachonado', kind: 'ligera', base: 12, dexCap: null, strength: null, stealthDisadvantage: false, weight: '6,5 kg', price: '45 po' },
  { name: 'Armadura de pieles', kind: 'media', base: 12, dexCap: 2, strength: null, stealthDisadvantage: false, weight: '6 kg', price: '10 po' },
  { name: 'Camisa de malla', kind: 'media', base: 13, dexCap: 2, strength: null, stealthDisadvantage: false, weight: '10 kg', price: '50 po' },
  { name: 'Cota de escamas', kind: 'media', base: 14, dexCap: 2, strength: null, stealthDisadvantage: true, weight: '22,5 kg', price: '50 po' },
  { name: 'Coraza', kind: 'media', base: 14, dexCap: 2, strength: null, stealthDisadvantage: false, weight: '10 kg', price: '400 po' },
  { name: 'Semiplacas', kind: 'media', base: 15, dexCap: 2, strength: null, stealthDisadvantage: true, weight: '20 kg', price: '750 po' },
  { name: 'Cota de anillas', kind: 'pesada', base: 14, dexCap: 0, strength: null, stealthDisadvantage: true, weight: '20 kg', price: '30 po' },
  { name: 'Cota de malla', kind: 'pesada', base: 16, dexCap: 0, strength: 13, stealthDisadvantage: true, weight: '27,5 kg', price: '75 po' },
  { name: 'Armadura de bandas', kind: 'pesada', base: 17, dexCap: 0, strength: 15, stealthDisadvantage: true, weight: '30 kg', price: '200 po' },
  { name: 'Armadura de placas', kind: 'pesada', base: 18, dexCap: 0, strength: 15, stealthDisadvantage: true, weight: '32,5 kg', price: '1500 po' },
  { name: 'Escudo', kind: 'escudo', base: 2, dexCap: 0, strength: null, stealthDisadvantage: false, weight: '3 kg', price: '10 po' },
];

/** Nombres antiguos o alternativos que pueden estar guardados en personajes. */
const ALIASES: Record<string, string> = {
  'loriga': 'Camisa de malla',
  'cuero tachonado': 'Armadura de cuero tachonado',
  'armadura de cuero tachonado': 'Armadura de cuero tachonado',
  'cuero': 'Armadura de cuero',
  'acolchada': 'Armadura acolchada',
  'pieles': 'Armadura de pieles',
  'placas': 'Armadura de placas',
  'media armadura': 'Semiplacas',
  'estoque': 'Ropera',
  'clava grande': 'Gran garrote',
};

export const norm = (s: string | undefined | null) =>
  (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

function resolveName(name: string): string {
  const n = norm(name);
  return ALIASES[n] ? norm(ALIASES[n]) : n;
}

export function findWeapon(name: string): WeaponData | undefined {
  const n = resolveName(name);
  return WEAPONS.find((w) => norm(w.name) === n);
}

export function findArmor(name: string): ArmorData | undefined {
  const n = resolveName(name);
  return ARMORS.find((a) => norm(a.name) === n);
}

export type ItemKind = 'arma' | 'armadura' | 'escudo' | 'objeto';
export function itemKind(name: string): ItemKind {
  if (findWeapon(name)) return 'arma';
  const armor = findArmor(name);
  if (armor) return armor.kind === 'escudo' ? 'escudo' : 'armadura';
  return 'objeto';
}

/** Solo las armas, armaduras y escudos se pueden equipar. */
export const isEquippable = (name: string) => itemKind(name) !== 'objeto';

/** Equipo por defecto: todas las armas, la mejor armadura y un escudo. */
export function defaultEquipped(itemNames: string[]): string[] {
  const weapons = itemNames.filter((n) => itemKind(n) === 'arma');
  const armors = itemNames.filter((n) => itemKind(n) === 'armadura')
    .sort((a, b) => (findArmor(b)!.base) - (findArmor(a)!.base));
  const shield = itemNames.find((n) => itemKind(n) === 'escudo');
  return [...weapons, ...(armors[0] ? [armors[0]] : []), ...(shield ? [shield] : [])];
}

/**
 * Equipa o quita un objeto. Solo se lleva una armadura y un escudo a la vez:
 * al ponerse una armadura nueva se quita la anterior.
 */
export function toggleEquipped(equipped: string[], name: string): string[] {
  const has = equipped.some((e) => norm(e) === norm(name));
  if (has) return equipped.filter((e) => norm(e) !== norm(name));
  if (!isEquippable(name)) return equipped;
  const kind = itemKind(name);
  const rest = kind === 'armadura' || kind === 'escudo' ? equipped.filter((e) => itemKind(e) !== kind) : equipped;
  return [...rest, name];
}

export interface AcInput {
  dexMod: number;
  conMod: number;
  wisMod: number;
  isMonk: boolean;
  isBarbarian: boolean;
}

/** CA con el equipo puesto, aplicando la Defensa sin armadura de monje y bárbaro. */
export function computeArmorClass(equipped: string[], m: AcInput): { value: number; formula: string } {
  const armors = equipped.map(findArmor).filter((a): a is ArmorData => !!a);
  const body = armors.find((a) => a.kind !== 'escudo');
  const shield = armors.some((a) => a.kind === 'escudo') ? 2 : 0;
  const withShield = (v: number, f: string) => ({ value: v + shield, formula: shield ? `${f} + 2 (escudo)` : f });

  if (!body) {
    if (m.isMonk && !shield) return { value: 10 + m.dexMod + m.wisMod, formula: '10 + Des + Sab' };
    if (m.isBarbarian) return withShield(10 + m.dexMod + m.conMod, '10 + Des + Con');
    return withShield(10 + m.dexMod, '10 + Des');
  }
  const dex = body.dexCap === null ? m.dexMod : Math.min(m.dexMod, body.dexCap);
  const f = body.dexCap === 0 ? `${body.base} (${body.name})` : `${body.base} + Des${body.dexCap ? ` (máx. ${body.dexCap})` : ''}`;
  return withShield(body.base + dex, f);
}

/** Texto de CA para mostrar en tablas: "14 + Des (máx. 2)". */
export function armorAcLabel(a: ArmorData): string {
  if (a.kind === 'escudo') return '+2';
  if (a.dexCap === 0) return String(a.base);
  return `${a.base} + Des${a.dexCap ? ` (máx. ${a.dexCap})` : ''}`;
}
