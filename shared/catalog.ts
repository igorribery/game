// Dados do jogo: vocações, maestrias, elementos, peças, raridades e materiais. Os números vêm do desenho.

export type ClassId = "warrior" | "priest" | "mage" | "druid" | "warlock" | "archer" | "arbalist";
export type SkillId = "attack" | "defense" | "resistance" | "healing" | "blessing" | "fire" | "lightning" | "ice" | "earth" | "dark" | "bow" | "holy" | "crossbow" | "penetration" | "lifesteal";
export type Element = "fisico" | "fogo" | "gelo" | "raio" | "terra" | "luz" | "trevas";
/** Número do item em PIECES: uma peça em um nível. */
export type Kind = number;
/** Número do espaço em SLOTS. */
export type Slot = number;
/** Posição do nível em ITEM_LEVELS. */
export type Rank = number;
export type Tier = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Formato da peça, que define o desenho e onde ela é usada. */
export const SWORD = 0, BOW = 1, STAFF = 2, SHIELD = 3, HELMET = 4, ARMOR = 5, LEGS = 6, BOOTS = 7, RING = 8, CHARM = 9, ORB = 10;
export type Part = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface TierDef {
  name: string;
  color: string;
  power: number;
  /** Chance entre os itens que caem, em %. */
  drop: number;
  /** Ouro que o jogo paga. É irrisório: quem dá valor à peça são os jogadores. */
  sell: number;
  /** Essência ao desmontar. */
  melt: number;
  /** Chance de subir para a próxima raridade, em %. Zero: não funde. */
  fuse: number;
  /** Ouro e escamas de cada tentativa de fusão. */
  fuseGold: number;
  fuseScales: number;
}

export const TIERS: readonly TierDef[] = [
  { name: "Comum", color: "#a9a196", power: 1, drop: 70, sell: 1, melt: 1, fuse: 100, fuseGold: 40, fuseScales: 0 },
  { name: "Incomum", color: "#57c878", power: 1.2, drop: 22, sell: 3, melt: 3, fuse: 90, fuseGold: 150, fuseScales: 0 },
  { name: "Raro", color: "#6ea6ff", power: 1.45, drop: 6.5, sell: 12, melt: 8, fuse: 75, fuseGold: 650, fuseScales: 0 },
  { name: "Lendário", color: "#ffb02e", power: 1.75, drop: 1.3, sell: 50, melt: 22, fuse: 55, fuseGold: 3500, fuseScales: 20 },
  { name: "Mítico", color: "#ff6b7d", power: 2.1, drop: 0.18, sell: 280, melt: 65, fuse: 35, fuseGold: 26_000, fuseScales: 80 },
  { name: "Divino", color: "#fff0c0", power: 2.55, drop: 0.02, sell: 2000, melt: 195, fuse: 20, fuseGold: 220_000, fuseScales: 320 },
  { name: "Celestial", color: "#8fe9ff", power: 3.1, drop: 0, sell: 16_000, melt: 583, fuse: 0, fuseGold: 0, fuseScales: 0 },
];
/** A partir desta raridade, vender, desmontar ou fundir pede confirmação. */
export const CONFIRM_TIER = 3;

export const ELEMENTS: Readonly<Record<Element, { name: string; color: string }>> = {
  fisico: { name: "Físico", color: "#d8dee8" },
  fogo: { name: "Fogo", color: "#ff9a2b" },
  gelo: { name: "Gelo", color: "#8fe9ff" },
  raio: { name: "Raio", color: "#ffe45c" },
  terra: { name: "Terra", color: "#c79a5a" },
  luz: { name: "Luz", color: "#fff3b0" },
  trevas: { name: "Trevas", color: "#c07aff" },
};

/** Contra o que cada elemento de monstro é fraco, o que ele segura (sempre o próprio) e que herói protege o grupo dele. */
export const ELEMENT_RULES: Readonly<Record<Element, { weak: Element; resist: Element; guardian: ClassId }>> = {
  fisico: { weak: "raio", resist: "fisico", guardian: "warrior" },
  fogo: { weak: "gelo", resist: "fogo", guardian: "mage" },
  gelo: { weak: "fogo", resist: "gelo", guardian: "archer" },
  raio: { weak: "terra", resist: "raio", guardian: "arbalist" },
  terra: { weak: "raio", resist: "terra", guardian: "druid" },
  luz: { weak: "trevas", resist: "luz", guardian: "priest" },
  trevas: { weak: "luz", resist: "trevas", guardian: "warlock" },
};

/** Maestria: o que o herói treina. As habilidades (abilities.ts) usam a força dela. */
export interface SkillDef {
  name: string;
  /** O que ela fortalece, para o jogador. */
  about: string;
  /** Elemento dos golpes. Nulo: a maestria não ataca. */
  element: Element | null;
}

export const SKILLS: Readonly<Record<SkillId, SkillDef>> = {
  attack: { name: "Ataque", about: "Vale nos golpes e nas habilidades de ataque.", element: "fisico" },
  defense: { name: "Defesa", about: "Reduz os golpes físicos que ele recebe.", element: null },
  resistance: { name: "Defesa Elemental", about: "Reduz os golpes de elemento que ele recebe.", element: null },
  healing: { name: "Cura", about: "Cura o mais ferido o tempo todo. O dano vale nos golpes e magias de luz.", element: "luz" },
  blessing: { name: "Bênção", about: "O time causa mais dano e recebe menos, o tempo todo.", element: null },
  fire: { name: "Fogo", about: "Vale só nos golpes e magias de fogo.", element: "fogo" },
  lightning: { name: "Raio", about: "Vale só nos golpes e magias de raio.", element: "raio" },
  ice: { name: "Gelo", about: "Vale só nos golpes e magias de gelo.", element: "gelo" },
  earth: { name: "Terra", about: "Vale só nos golpes e magias de terra.", element: "terra" },
  dark: { name: "Escuridão", about: "Vale só nos golpes e magias das trevas.", element: "trevas" },
  lifesteal: { name: "Roubo de Vida", about: "Rouba mais vida dos monstros para o mais ferido, o tempo todo e no Dreno Sombrio.", element: null },
  bow: { name: "Arco", about: "Vale só nos golpes e habilidades de flecha.", element: "fisico" },
  holy: { name: "Luz", about: "Magia dos elfos. Vale só nos golpes e habilidades de luz.", element: "luz" },
  crossbow: { name: "Besta", about: "Vale nos golpes e habilidades de virote.", element: "fisico" },
  penetration: { name: "Penetração", about: "Os virotes ignoram parte da defesa e da resistência física dos monstros.", element: null },
};

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/** Arma de treino, com o nome da maestria que ela sobe. A Defesa não tem a sua: sobe junto com o Ataque. */
export type WandId = Exclude<SkillId, "defense">;
/** Na ordem das vocações, a mesma das linhas do desenho das armas de treino. */
export const WAND_IDS = SKILL_IDS.filter((id): id is WandId => id !== "defense");

/** Níveis em que há itens novos. O herói precisa ter o nível do item para usar. */
export const ITEM_LEVELS = [1, 10, 25, 40, 55, 70, 100] as const;
const LEVEL_POWER = [1, 1.15, 1.35, 1.6, 1.9, 2.25, 2.7];
/** Quanto o ouro da forja e da fusão cresce com o nível do item. */
export const LEVEL_GOLD = [1, 1.5, 2.5, 4, 6, 8, 12] as const;

export interface SlotDef {
  name: string;
  cls: ClassId;
  part: Part;
  /** Nome do item em cada nível de ITEM_LEVELS. */
  items: readonly string[];
}

/** Cada espaço serve a uma vocação só. A ordem é a do save: espaços novos entram no fim. */
export const SLOTS: readonly SlotDef[] = [
  { name: "Espada", cls: "warrior", part: SWORD, items: ["Espada Curta", "Espada Longa", "Lâmina do Cavaleiro", "Espada do Leão", "Dente de Dragão", "Lâmina Alada", "Juramento do Rei"] },
  { name: "Escudo", cls: "warrior", part: SHIELD, items: ["Broquel", "Escudo de Ferro", "Escudo do Brasão", "Escudo de Torre", "Escudo da Caveira", "Égide Solar", "Muralha de Cristal"] },
  { name: "Elmo", cls: "warrior", part: HELMET, items: ["Elmo Aberto", "Elmo Fechado", "Elmo de Penacho", "Elmo do Touro", "Elmo Espinhado", "Elmo Alado", "Coroa de Guerra"] },
  { name: "Armadura", cls: "warrior", part: ARMOR, items: ["Peitoral Gasto", "Armadura de Ferro", "Armadura de Placas", "Armadura do Leão", "Couraça Espinhada", "Couraça Alada", "Couraça Eterna"] },
  { name: "Cetro", cls: "priest", part: STAFF, items: ["Cruz de Madeira", "Cetro de Prata", "Cetro do Capelão", "Cetro do Sol", "Cetro do Mártir", "Cetro Seráfico", "Voz dos Céus"] },
  { name: "Mitra", cls: "priest", part: HELMET, items: ["Mitra Simples", "Mitra Bordada", "Mitra do Bispo", "Mitra Solar", "Mitra do Juízo", "Mitra Seráfica", "Auréola Viva"] },
  { name: "Vestes", cls: "priest", part: ARMOR, items: ["Hábito", "Vestes do Noviço", "Vestes do Capelão", "Vestes do Sol", "Vestes do Juízo", "Vestes Seráficas", "Manto da Graça"] },
  { name: "Cajado", cls: "mage", part: STAFF, items: ["Vara Chamuscada", "Cajado de Brasa", "Cajado de Fogo", "Cajado do Incêndio", "Fúria Rubra", "Cajado do Sol", "Chama Azul"] },
  { name: "Chapéu", cls: "mage", part: HELMET, items: ["Chapéu Surrado", "Chapéu do Aprendiz", "Chapéu Estrelado", "Chapéu do Mestre", "Chapéu da Coroa Rubra", "Chapéu Alado", "Chapéu do Cosmos"] },
  { name: "Manto", cls: "mage", part: ARMOR, items: ["Manto Puído", "Manto do Aprendiz", "Manto Arcano", "Manto do Mestre", "Manto de Sangue", "Manto Alado", "Manto do Cosmos"] },
  { name: "Galho", cls: "druid", part: STAFF, items: ["Galho Torto", "Galho Verde", "Galho do Riacho", "Galho de Âmbar", "Galho Sangrento", "Galho Sagrado", "Raiz do Mundo"] },
  { name: "Coroa", cls: "druid", part: HELMET, items: ["Coroa de Galhos", "Coroa do Cervo", "Coroa do Bosque", "Coroa do Outono", "Coroa Selvagem", "Coroa do Alce Branco", "Coroa da Aurora"] },
  { name: "Manto", cls: "druid", part: ARMOR, items: ["Manto Seco", "Manto de Folhas", "Manto do Bosque", "Manto do Outono", "Manto Selvagem", "Manto da Primavera", "Manto da Aurora"] },
  { name: "Cajado", cls: "warlock", part: STAFF, items: ["Cajado de Osso", "Cajado Chifrudo", "Foice Menor", "Foice Sombria", "Ceifadora", "Foice do Juízo", "Fim dos Tempos"] },
  { name: "Capuz", cls: "warlock", part: HELMET, items: ["Capuz Rasgado", "Capuz do Ocultista", "Capuz Sombrio", "Capuz Chifrudo", "Capuz do Carrasco", "Capuz Pálido", "Olhar do Abismo"] },
  { name: "Túnica", cls: "warlock", part: ARMOR, items: ["Trapos", "Túnica do Ocultista", "Túnica das Caveiras", "Túnica Maldita", "Túnica do Carrasco", "Túnica Pálida", "Véu do Abismo"] },
  { name: "Arco", cls: "archer", part: BOW, items: ["Arco Simples", "Arco Longo", "Arco do Patrulheiro", "Arco do Falcão", "Arco de Espinhos", "Arco Alado", "Vento do Norte"] },
  { name: "Gorro", cls: "archer", part: HELMET, items: ["Gorro Velho", "Gorro de Caçador", "Gorro do Patrulheiro", "Gorro do Falcão", "Gorro de Espinhos", "Gorro Alado", "Gorro do Vento"] },
  { name: "Gibão", cls: "archer", part: ARMOR, items: ["Colete Gasto", "Gibão de Couro", "Gibão do Patrulheiro", "Gibão do Falcão", "Gibão de Espinhos", "Gibão Alado", "Gibão do Vento"] },
  { name: "Besta", cls: "arbalist", part: BOW, items: ["Besta de Madeira", "Besta de Aço", "Besta de Luneta", "Besta Pesada", "Besta do Cerco", "Besta Alada", "Trovão de Cristal"] },
  { name: "Touca", cls: "arbalist", part: HELMET, items: ["Touca de Couro", "Touca de Vidro", "Touca de Mira", "Touca do Relojoeiro", "Touca do Cerco", "Touca Alada", "Olho de Cristal"] },
  { name: "Casaco", cls: "arbalist", part: ARMOR, items: ["Casaco Velho", "Casaco de Virotes", "Casaco do Batedor", "Casaco do Relojoeiro", "Casaco do Cerco", "Casaco Alado", "Casaco da Tempestade"] },
  { name: "Perneiras", cls: "warrior", part: LEGS, items: ["Perneiras Gastas", "Perneiras de Ferro", "Perneiras de Placas", "Perneiras do Leão", "Perneiras Espinhadas", "Perneiras Aladas", "Perneiras Eternas"] },
  { name: "Grevas", cls: "warrior", part: BOOTS, items: ["Grevas Amassadas", "Grevas de Ferro", "Grevas do Cavaleiro", "Grevas do Leão", "Grevas Espinhadas", "Grevas Aladas", "Passo do Rei"] },
  { name: "Sinete", cls: "warrior", part: RING, items: ["Sinete de Cobre", "Sinete do Soldado", "Sinete do Brasão", "Sinete do Leão", "Sinete da Caveira", "Sinete Solar", "Selo Real"] },
  { name: "Medalha", cls: "warrior", part: CHARM, items: ["Medalha Riscada", "Medalha de Bravura", "Medalha do Cavaleiro", "Medalha do Leão", "Medalha do Dragão", "Medalha Alada", "Honra Eterna"] },
  { name: "Saiote", cls: "priest", part: LEGS, items: ["Saiote de Linho", "Saiote do Noviço", "Saiote do Capelão", "Saiote do Sol", "Saiote do Juízo", "Saiote Seráfico", "Véu da Graça"] },
  { name: "Sandálias", cls: "priest", part: BOOTS, items: ["Sandálias de Corda", "Sandálias do Noviço", "Sandálias do Peregrino", "Sandálias do Sol", "Sandálias do Mártir", "Sandálias Seráficas", "Passos no Céu"] },
  { name: "Aliança", cls: "priest", part: RING, items: ["Aliança de Latão", "Aliança de Prata", "Aliança do Capelão", "Aliança do Sol", "Aliança do Mártir", "Aliança Seráfica", "Voto Eterno"] },
  { name: "Terço", cls: "priest", part: CHARM, items: ["Terço de Madeira", "Terço de Prata", "Terço do Capelão", "Terço do Sol", "Terço do Juízo", "Terço Seráfico", "Prece Viva"] },
  { name: "Relicário", cls: "priest", part: ORB, items: ["Relicário Trincado", "Relicário de Prata", "Relicário do Capelão", "Relicário do Sol", "Relicário do Mártir", "Relicário Seráfico", "Lágrima dos Céus"] },
  { name: "Bombachas", cls: "mage", part: LEGS, items: ["Bombachas Puídas", "Bombachas do Aprendiz", "Bombachas Estreladas", "Bombachas do Mestre", "Bombachas Rubras", "Bombachas Aladas", "Bombachas do Cosmos"] },
  { name: "Sapatos", cls: "mage", part: BOOTS, items: ["Sapatos Furados", "Sapatos do Aprendiz", "Sapatos Estrelados", "Sapatos do Mestre", "Sapatos em Brasa", "Sapatos Alados", "Sapatos do Cosmos"] },
  { name: "Anel", cls: "mage", part: RING, items: ["Anel de Cinzas", "Anel do Aprendiz", "Anel Arcano", "Anel do Mestre", "Anel de Sangue", "Anel do Sol", "Anel do Cosmos"] },
  { name: "Amuleto", cls: "mage", part: CHARM, items: ["Amuleto Rachado", "Amuleto do Aprendiz", "Amuleto Estrelado", "Amuleto do Mestre", "Amuleto Rubro", "Amuleto do Eclipse", "Amuleto do Cosmos"] },
  { name: "Orbe", cls: "mage", part: ORB, items: ["Orbe Fosco", "Orbe de Brasa", "Orbe de Fogo", "Orbe do Incêndio", "Orbe da Fúria", "Orbe do Sol", "Orbe da Chama Azul"] },
  { name: "Calças", cls: "druid", part: LEGS, items: ["Calças de Palha", "Calças de Folhas", "Calças do Bosque", "Calças do Outono", "Calças Selvagens", "Calças da Primavera", "Calças da Aurora"] },
  { name: "Raízes", cls: "druid", part: BOOTS, items: ["Botas de Casca", "Botas de Musgo", "Botas do Bosque", "Botas do Outono", "Botas Selvagens", "Botas da Primavera", "Botas da Aurora"] },
  { name: "Broto", cls: "druid", part: RING, items: ["Broto Seco", "Broto Verde", "Broto do Riacho", "Broto de Âmbar", "Broto Sangrento", "Broto Sagrado", "Broto da Aurora"] },
  { name: "Colar", cls: "druid", part: CHARM, items: ["Colar de Sementes", "Colar de Folhas", "Colar do Riacho", "Colar de Âmbar", "Colar Selvagem", "Colar Sagrado", "Colar da Aurora"] },
  { name: "Semente", cls: "druid", part: ORB, items: ["Semente Seca", "Semente Verde", "Semente do Riacho", "Semente de Âmbar", "Semente Sangrenta", "Semente Sagrada", "Coração do Mundo"] },
  { name: "Farrapos", cls: "warlock", part: LEGS, items: ["Farrapos Sujos", "Farrapos do Ocultista", "Farrapos das Caveiras", "Farrapos Malditos", "Farrapos do Carrasco", "Farrapos Pálidos", "Farrapos do Abismo"] },
  { name: "Garras", cls: "warlock", part: BOOTS, items: ["Garras Lascadas", "Garras do Ocultista", "Garras Sombrias", "Garras Malditas", "Garras do Carrasco", "Garras Pálidas", "Garras do Abismo"] },
  { name: "Maldição", cls: "warlock", part: RING, items: ["Anel de Osso", "Anel do Ocultista", "Anel Sombrio", "Anel Chifrudo", "Anel do Carrasco", "Anel Pálido", "Olho do Abismo"] },
  { name: "Talismã", cls: "warlock", part: CHARM, items: ["Talismã de Dentes", "Talismã do Ocultista", "Talismã Sombrio", "Talismã Chifrudo", "Talismã do Carrasco", "Talismã Pálido", "Talismã do Abismo"] },
  { name: "Crânio", cls: "warlock", part: ORB, items: ["Crânio Rachado", "Crânio do Ocultista", "Crânio Sombrio", "Crânio Chifrudo", "Crânio do Carrasco", "Crânio Pálido", "Crânio do Abismo"] },
  { name: "Calções", cls: "archer", part: LEGS, items: ["Calções Remendados", "Calções de Caçador", "Calções do Patrulheiro", "Calções do Falcão", "Calções de Espinhos", "Calções Alados", "Calções do Vento"] },
  { name: "Botas", cls: "archer", part: BOOTS, items: ["Botas Velhas", "Botas de Caçador", "Botas do Patrulheiro", "Botas do Falcão", "Botas de Espinhos", "Botas Aladas", "Botas do Vento"] },
  { name: "Dedeira", cls: "archer", part: RING, items: ["Dedeira Gasta", "Dedeira de Caçador", "Dedeira do Patrulheiro", "Dedeira do Falcão", "Dedeira de Espinhos", "Dedeira Alada", "Dedeira do Vento"] },
  { name: "Pingente", cls: "archer", part: CHARM, items: ["Pingente de Osso", "Pingente de Presa", "Pingente do Patrulheiro", "Pingente do Falcão", "Pingente de Espinhos", "Pingente Alado", "Pingente do Vento"] },
  { name: "Jardineira", cls: "arbalist", part: LEGS, items: ["Jardineira Velha", "Jardineira de Couro", "Jardineira do Batedor", "Jardineira do Relojoeiro", "Jardineira do Cerco", "Jardineira Alada", "Jardineira da Tempestade"] },
  { name: "Coturnos", cls: "arbalist", part: BOOTS, items: ["Coturnos Velhos", "Coturnos de Aço", "Coturnos do Batedor", "Coturnos do Relojoeiro", "Coturnos do Cerco", "Coturnos Alados", "Coturnos da Tempestade"] },
  { name: "Engrenagem", cls: "arbalist", part: RING, items: ["Engrenagem Enferrujada", "Engrenagem de Aço", "Engrenagem do Batedor", "Engrenagem do Relojoeiro", "Engrenagem do Cerco", "Engrenagem Alada", "Engrenagem de Cristal"] },
  { name: "Relógio", cls: "arbalist", part: CHARM, items: ["Relógio Parado", "Relógio de Bolso", "Relógio do Batedor", "Relógio do Relojoeiro", "Relógio do Cerco", "Relógio Alado", "Hora da Tempestade"] },
];

export interface PieceDef {
  name: string;
  cls: ClassId;
  slot: Slot;
  /** Nível do herói para usar. */
  level: number;
}

/** Todos os itens: cada espaço em cada nível. */
export const PIECES: readonly PieceDef[] = SLOTS.flatMap(({ cls, items }, slot) => items.map((name, rank) => ({ name, cls, slot, level: ITEM_LEVELS[rank] })));
export const kindOf = (slot: Slot, rank: Rank): Kind => slot * ITEM_LEVELS.length + rank;
export const slotOf = (kind: Kind): Slot => Math.floor(kind / ITEM_LEVELS.length);
export const rankOf = (kind: Kind): Rank => kind % ITEM_LEVELS.length;
/** Multiplicador de dano ou de vida da peça. */
export const powerOf = (kind: Kind, tier: Tier): number => LEVEL_POWER[rankOf(kind)] * TIERS[tier].power;
/** Força de um espaço sem peça. A Comum vale 1. */
export const EMPTY_POWER = 0.7;

export const isWeapon = (slot: Slot): boolean => SLOTS[slot].part <= STAFF;
/** Espaços da vocação, com a arma primeiro. */
// Tabelas prontas: a luta consulta os espaços e as partes milhares de vezes por hora simulada.
const CLASS_SLOTS = new Map<ClassId, Slot[]>();
SLOTS.forEach(({ cls }, slot) => CLASS_SLOTS.set(cls, [...(CLASS_SLOTS.get(cls) ?? []), slot]));
export const slotsOf = (cls: ClassId): readonly Slot[] => CLASS_SLOTS.get(cls)!;

/** Lugar do corpo, igual para todas as vocações. */
export type Place = "helmet" | "armor" | "legs" | "boots" | "weapon" | "off" | "ring" | "charm";
export const PLACE_IDS: readonly Place[] = ["weapon", "off", "helmet", "armor", "legs", "boots", "ring", "charm"];
const PART_PLACES: readonly Place[] = ["weapon", "weapon", "weapon", "off", "helmet", "armor", "legs", "boots", "ring", "charm", "off"];
export const placeOf = (slot: Slot): Place => PART_PLACES[SLOTS[slot].part];
/** Nulo: a arma da vocação ocupa as duas mãos. */
export const slotAt = (cls: ClassId, place: Place): Slot | null => slotsOf(cls).find((slot) => placeOf(slot) === place) ?? null;
export const isTwoHanded = (cls: ClassId): boolean => slotAt(cls, "off") === null;
export const placeName = (cls: ClassId, place: Place): string =>
  place === "off" && cls !== "warrior" ? "Orbe" : { helmet: "Capacete", armor: "Armadura", legs: "Calças", boots: "Botas", weapon: "Arma", off: "Escudo", ring: "Anel", charm: "Acessório" }[place];

/** Parte do dano que cada mão e o anel valem. Sem orbe, a arma vale pelas duas mãos. */
const HAND_SHARE = 0.25;
const DAMAGE_SHARES = SLOTS.map(({ cls, part }, slot) => {
  if (part === ORB || part === RING) return HAND_SHARE;
  if (!isWeapon(slot)) return 0;
  return slotsOf(cls).some((other) => SLOTS[other].part === ORB) ? 1 - 2 * HAND_SHARE : 1 - HAND_SHARE;
});
export const damageShare = (slot: Slot): number => DAMAGE_SHARES[slot];
/** Parte da vida que a peça vale: as que não dão dano dividem por igual. */
const LIFE_SHARES = SLOTS.map(({ cls }, slot) =>
  damageShare(slot) > 0 ? 0 : 1 / slotsOf(cls).filter((other) => damageShare(other) === 0).length);
export const lifeShare = (slot: Slot): number => LIFE_SHARES[slot];

export interface ClassDef {
  name: string;
  damage: number;
  life: number;
  /** Golpes por segundo. */
  speed: number;
  /** Parte do dano que sai nos golpes comuns. O resto vem das habilidades. */
  hits: number;
  skills: readonly SkillId[];
}

export const CLASSES: Readonly<Record<ClassId, ClassDef>> = {
  warrior: { name: "Guerreiro", damage: 1.05, life: 1.12, speed: 0.8, hits: 0.75, skills: ["attack", "defense", "resistance"] },
  priest: { name: "Sacerdote", damage: 0.99, life: 0.95, speed: 0.6, hits: 0.76, skills: ["healing", "blessing"] },
  mage: { name: "Mago", damage: 1.02, life: 0.98, speed: 0.5, hits: 0.45, skills: ["fire", "lightning"] },
  druid: { name: "Druida", damage: 0.99, life: 1.1, speed: 0.6, hits: 0.55, skills: ["ice", "earth"] },
  warlock: { name: "Mago das Trevas", damage: 1.12, life: 0.9, speed: 0.6, hits: 0.45, skills: ["dark", "lifesteal"] },
  archer: { name: "Arqueiro", damage: 0.82, life: 1.1, speed: 1.6, hits: 0.65, skills: ["bow", "holy"] },
  arbalist: { name: "Besteiro", damage: 1.18, life: 1.05, speed: 0.5, hits: 0.55, skills: ["crossbow", "penetration"] },
};
/** Só o tank treina defesa. A das outras classes vem dos itens. */
export const GUARD_SKILLS: readonly SkillId[] = ["defense", "resistance"];
export const CLASS_IDS: readonly ClassId[] = ["warrior", "priest", "mage", "druid", "warlock", "archer", "arbalist"];
/** Quem está mais à esquerda segura os golpes. Se cair, o próximo assume. */
export const FRONT_ORDER: readonly ClassId[] = ["warrior", "archer", "arbalist", "druid", "priest", "mage", "warlock"];
export const MAX_TEAM = 3;
/** Nível do herói mais forte que libera o 2º herói, o 3º e assim por diante. */
export const UNLOCK_LEVELS = [8, 20, 35, 50, 65, 80] as const;

/** Como o monstro ataca, onde dói mais e o que ele aguenta. */
export interface Foe {
  /** Nulo: golpe comum, que nenhum herói protege. Só para comparar formações. */
  attack: Element | null;
  weak: Element | null;
  resist: Element | null;
  /** Parte do dano que ele bloqueia, de 0 a 1. */
  defense: number;
  /** Parte do golpe que o ataque em área leva a cada herói de trás. */
  area: number;
  /** Sequência de ondas da masmorra. */
  pattern?: number;
}

export type MaterialId = "hide" | "chitin" | "iron" | "fang" | "slime" | "horn" | "scale";
export const MATERIALS: Readonly<Record<MaterialId, { name: string; use: string; color: string }>> = {
  hide: { name: "Pele", use: "Peças comuns e incomuns", color: "#b98a5a" },
  chitin: { name: "Quitina", use: "Peças incomuns e raras", color: "#57c878" },
  iron: { name: "Ferro bruto", use: "Peças raras e lendárias", color: "#a9b4c4" },
  fang: { name: "Presa", use: "Peças lendárias", color: "#efe2c0" },
  slime: { name: "Muco", use: "Elixir até o grau 8", color: "#b4d84a" },
  horn: { name: "Pó de chifre", use: "Elixir do grau 9 em diante", color: "#c9a6ff" },
  scale: { name: "Escama", use: "Fundir de Lendário para cima", color: "#ff7a4a" },
};
export const MATERIAL_IDS = Object.keys(MATERIALS) as MaterialId[];
