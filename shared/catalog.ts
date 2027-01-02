// Dados do jogo: vocações, maestrias, elementos, peças e raridades. Os materiais ficam em materials.ts. Os números vêm do desenho.
import type { BossKit } from "./boss-skills.js";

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
  /** Ouro que o jogo paga. É irrisório: quem dá valor à peça são os jogadores. */
  sell: number;
  /** Essência ao desmontar. Zero: não desmonta, ou forjar peça barata viraria fonte de essência. Material não se recupera. */
  melt: number;
  /** Chance de subir para a próxima raridade, em %. Zero: não funde. */
  fuse: number;
  /** Ouro e escamas de cada tentativa de fusão. */
  fuseGold: number;
  fuseScales: number;
  /** Erros seguidos na fusão até a próxima ser certa. Zero em quem não funde. */
  guarantee: number;
}

/** Do Mítico em diante o ganho dispara: são peças raríssimas, e quem tem uma tem de sentir. */
export const TIERS: readonly TierDef[] = [
  { name: "Comum", color: "#a9a196", power: 1, sell: 1, melt: 0, fuse: 80, fuseGold: 40, fuseScales: 0, guarantee: 5 },
  { name: "Incomum", color: "#57c878", power: 1.2, sell: 3, melt: 0, fuse: 60, fuseGold: 150, fuseScales: 0, guarantee: 10 },
  { name: "Raro", color: "#6ea6ff", power: 1.45, sell: 12, melt: 1, fuse: 35, fuseGold: 650, fuseScales: 0, guarantee: 15 },
  { name: "Lendário", color: "#ffb02e", power: 1.75, sell: 50, melt: 4, fuse: 15, fuseGold: 3500, fuseScales: 20, guarantee: 20 },
  { name: "Mítico", color: "#ff6b7d", power: 2.6, sell: 280, melt: 24, fuse: 5, fuseGold: 26_000, fuseScales: 80, guarantee: 20 },
  { name: "Divino", color: "#fff0c0", power: 4, sell: 2000, melt: 72, fuse: 2, fuseGold: 220_000, fuseScales: 320, guarantee: 25 },
  { name: "Celestial", color: "#8fe9ff", power: 6, sell: 16_000, melt: 216, fuse: 0, fuseGold: 0, fuseScales: 0, guarantee: 0 },
];
/** Peso de cada raridade na peça que o capitão e o monstro dourado soltam: tudo pode cair, o alto é muito raro. */
export const HUNT_DROPS: readonly number[] = [80, 18, 1.6, 0.34, 0.056, 0.004];
/** Peso de cada raridade na peça do boss, onde as altas têm muito mais chance. */
export const BOSS_DROPS: readonly number[] = [0, 0, 80, 17, 2.8, 0.2];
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

/** Os dois lados que nunca dividem a mesma masmorra, e que herói protege o grupo dos golpes do elemento. As defesas ficam em defenses.ts. */
export const ELEMENT_RULES: Readonly<Record<Element, { opposite: Element | null; guardians: readonly ClassId[] }>> = {
  fisico: { opposite: null, guardians: ["warrior"] },
  fogo: { opposite: "gelo", guardians: ["mage"] },
  gelo: { opposite: "fogo", guardians: [] },
  raio: { opposite: "terra", guardians: ["arbalist"] },
  terra: { opposite: "raio", guardians: ["druid"] },
  luz: { opposite: "trevas", guardians: ["priest", "archer"] },
  trevas: { opposite: "luz", guardians: ["warlock"] },
};

/** Maestria: o que o herói treina. As habilidades (abilities.ts) usam a força dela. */
export interface SkillDef {
  name: string;
  /** O que ela fortalece, para o jogador. */
  about: string;
  /** Elemento dos golpes. Nulo: a maestria não ataca. */
  element: Element | null;
  /** Elemento das habilidades dela, quando os golpes comuns não a usam. */
  spell?: Element;
}

export const SKILLS: Readonly<Record<SkillId, SkillDef>> = {
  attack: { name: "Ataque", about: "Vale nos golpes e nas habilidades de ataque.", element: "fisico" },
  defense: { name: "Defesa", about: "Reduz os golpes físicos que ele recebe.", element: null },
  resistance: { name: "Defesa Elemental", about: "Reduz os golpes de elemento que ele recebe.", element: null },
  healing: { name: "Luz", about: "Aumenta o dano dos golpes e magias de luz e a cura das habilidades do Sacerdote.", element: "luz" },
  blessing: { name: "Bênção", about: "Fortalece a passiva Bênção e a Égide Sagrada. Cresce com o nível e a maestria.", element: null },
  fire: { name: "Fogo", about: "Vale só nos golpes e magias de fogo.", element: "fogo" },
  lightning: { name: "Raio", about: "Vale só nos golpes e magias de raio.", element: "raio" },
  ice: { name: "Gelo", about: "Vale só nos golpes e magias de gelo.", element: "gelo" },
  earth: { name: "Terra", about: "Vale só nos golpes e magias de terra.", element: "terra" },
  dark: { name: "Escuridão", about: "Vale nos golpes, na Praga, na Maldição da Fraqueza e no Pacto de Sangue.", element: "trevas" },
  lifesteal: { name: "Roubo de Vida", about: "Vale no dano e na cura do Dreno Sombrio e na passiva Toque Vampírico.", element: null, spell: "trevas" },
  bow: { name: "Arco", about: "Vale só nos golpes e habilidades de flecha.", element: "fisico" },
  holy: { name: "Luz", about: "Magia dos elfos. Vale nos golpes e habilidades de luz e na passiva Luz Vital.", element: "luz" },
  crossbow: { name: "Besta", about: "Vale nos golpes, no Virote Explosivo, no Virote Atordoante e na passiva Caça ao Chefe.", element: "fisico" },
  penetration: { name: "Penetração", about: "Vale no Tiro Perfurante e no Tiro de Misericórdia. Todo virote ignora parte da defesa e da resistência física.", element: null, spell: "fisico" },
};

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
/** Elemento do dano que a maestria causa, em golpes ou só em habilidades. Nulo: não causa dano. */
export const damageElement = (id: SkillId): Element | null => SKILLS[id].element ?? SKILLS[id].spell ?? null;

/** Arma de treino, com o nome da maestria que ela sobe. A Defesa não tem a sua: sobe junto com o Ataque. */
export type WandId = Exclude<SkillId, "defense">;
/** Na ordem das vocações, a mesma das linhas do desenho das armas de treino. */
export const WAND_IDS = SKILL_IDS.filter((id): id is WandId => id !== "defense");

/** Níveis em que há itens novos. O herói precisa ter o nível do item para usar. */
export const ITEM_LEVELS = [1, 10, 25, 40, 55, 70, 100, 150, 250] as const;
/** A primeira faixa que a forja cria. As peças de nível 1 só caem: o time sai dela em hora e meia. */
export const FIRST_CRAFT_RANK = 1;
/** Quanto o ouro da forja e da fusão cresce com o nível do item. */
export const LEVEL_GOLD = [1, 1.5, 2.5, 4, 6, 8, 12, 14, 18] as const;

export interface SlotDef {
  name: string;
  cls: ClassId;
  part: Part;
  /** Nome do item em cada nível de ITEM_LEVELS. */
  items: readonly string[];
}

/** Cada espaço serve a uma vocação só. A ordem é a do save: espaços novos entram no fim. */
export const SLOTS: readonly SlotDef[] = [
  { name: "Espada", cls: "warrior", part: SWORD, items: ["Espada Curta", "Espada Longa", "Lâmina do Cavaleiro", "Espada do Leão", "Dente de Dragão", "Lâmina Alada", "Juramento do Rei", "Espada da Hidra", "Espada do Titã"] },
  { name: "Escudo", cls: "warrior", part: SHIELD, items: ["Broquel", "Escudo de Ferro", "Escudo do Brasão", "Escudo de Torre", "Escudo da Caveira", "Égide Solar", "Muralha de Cristal", "Escudo da Hidra", "Escudo do Titã"] },
  { name: "Elmo", cls: "warrior", part: HELMET, items: ["Elmo Aberto", "Elmo Fechado", "Elmo de Penacho", "Elmo do Touro", "Elmo Espinhado", "Elmo Alado", "Coroa de Guerra", "Elmo da Hidra", "Elmo do Titã"] },
  { name: "Armadura", cls: "warrior", part: ARMOR, items: ["Peitoral Gasto", "Armadura de Ferro", "Armadura de Placas", "Armadura do Leão", "Couraça Espinhada", "Couraça Alada", "Couraça Eterna", "Couraça da Hidra", "Couraça do Titã"] },
  { name: "Cetro", cls: "priest", part: STAFF, items: ["Cruz de Madeira", "Cetro de Prata", "Cetro do Capelão", "Cetro do Sol", "Cetro do Mártir", "Cetro Seráfico", "Voz dos Céus", "Cetro de Vitral", "Cetro da Alvorada"] },
  { name: "Mitra", cls: "priest", part: HELMET, items: ["Mitra Simples", "Mitra Bordada", "Mitra do Bispo", "Mitra Solar", "Mitra do Juízo", "Mitra Seráfica", "Auréola Viva", "Mitra de Vitral", "Mitra da Alvorada"] },
  { name: "Vestes", cls: "priest", part: ARMOR, items: ["Hábito", "Vestes do Noviço", "Vestes do Capelão", "Vestes do Sol", "Vestes do Juízo", "Vestes Seráficas", "Manto da Graça", "Vestes de Vitral", "Vestes da Alvorada"] },
  { name: "Cajado", cls: "mage", part: STAFF, items: ["Vara Chamuscada", "Cajado de Brasa", "Cajado de Fogo", "Cajado do Incêndio", "Fúria Rubra", "Cajado do Sol", "Chama Azul", "Cajado da Cratera", "Cajado do Relâmpago"] },
  { name: "Chapéu", cls: "mage", part: HELMET, items: ["Chapéu Surrado", "Chapéu do Aprendiz", "Chapéu Estrelado", "Chapéu do Mestre", "Chapéu da Coroa Rubra", "Chapéu Alado", "Chapéu do Cosmos", "Chapéu da Cratera", "Chapéu do Relâmpago"] },
  { name: "Manto", cls: "mage", part: ARMOR, items: ["Manto Puído", "Manto do Aprendiz", "Manto Arcano", "Manto do Mestre", "Manto de Sangue", "Manto Alado", "Manto do Cosmos", "Manto da Cratera", "Manto do Relâmpago"] },
  { name: "Galho", cls: "druid", part: STAFF, items: ["Galho Torto", "Galho Verde", "Galho do Riacho", "Galho de Âmbar", "Galho Sangrento", "Galho Sagrado", "Raiz do Mundo", "Galho do Jardim Perdido", "Galho do Inverno"] },
  { name: "Coroa", cls: "druid", part: HELMET, items: ["Coroa de Galhos", "Coroa do Cervo", "Coroa do Bosque", "Coroa do Outono", "Coroa Selvagem", "Coroa do Alce Branco", "Coroa da Aurora", "Coroa do Jardim Perdido", "Coroa do Inverno"] },
  { name: "Manto", cls: "druid", part: ARMOR, items: ["Manto Seco", "Manto de Folhas", "Manto do Bosque", "Manto do Outono", "Manto Selvagem", "Manto da Primavera", "Manto da Aurora", "Manto do Jardim Perdido", "Manto do Inverno"] },
  { name: "Cajado", cls: "warlock", part: STAFF, items: ["Cajado de Osso", "Cajado Chifrudo", "Foice Menor", "Foice Sombria", "Ceifadora", "Foice do Juízo", "Fim dos Tempos", "Foice da Lua Negra", "Foice do Kraken"] },
  { name: "Capuz", cls: "warlock", part: HELMET, items: ["Capuz Rasgado", "Capuz do Ocultista", "Capuz Sombrio", "Capuz Chifrudo", "Capuz do Carrasco", "Capuz Pálido", "Olhar do Abismo", "Capuz da Lua Negra", "Capuz do Kraken"] },
  { name: "Túnica", cls: "warlock", part: ARMOR, items: ["Trapos", "Túnica do Ocultista", "Túnica das Caveiras", "Túnica Maldita", "Túnica do Carrasco", "Túnica Pálida", "Véu do Abismo", "Túnica da Lua Negra", "Túnica do Kraken"] },
  { name: "Arco", cls: "archer", part: BOW, items: ["Arco Simples", "Arco Longo", "Arco do Patrulheiro", "Arco do Falcão", "Arco de Espinhos", "Arco Alado", "Vento do Norte", "Arco da Fênix", "Arco da Tormenta"] },
  { name: "Gorro", cls: "archer", part: HELMET, items: ["Gorro Velho", "Gorro de Caçador", "Gorro do Patrulheiro", "Gorro do Falcão", "Gorro de Espinhos", "Gorro Alado", "Gorro do Vento", "Gorro da Fênix", "Gorro da Tormenta"] },
  { name: "Gibão", cls: "archer", part: ARMOR, items: ["Colete Gasto", "Gibão de Couro", "Gibão do Patrulheiro", "Gibão do Falcão", "Gibão de Espinhos", "Gibão Alado", "Gibão do Vento", "Gibão da Fênix", "Gibão da Tormenta"] },
  { name: "Besta", cls: "arbalist", part: BOW, items: ["Besta de Madeira", "Besta de Aço", "Besta de Luneta", "Besta Pesada", "Besta do Cerco", "Besta Alada", "Trovão de Cristal", "Besta do Escavador", "Besta do Colosso"] },
  { name: "Touca", cls: "arbalist", part: HELMET, items: ["Touca de Couro", "Touca de Vidro", "Touca de Mira", "Touca do Relojoeiro", "Touca do Cerco", "Touca Alada", "Olho de Cristal", "Touca do Escavador", "Touca do Colosso"] },
  { name: "Casaco", cls: "arbalist", part: ARMOR, items: ["Casaco Velho", "Casaco de Virotes", "Casaco do Batedor", "Casaco do Relojoeiro", "Casaco do Cerco", "Casaco Alado", "Casaco da Tempestade", "Casaco do Escavador", "Casaco do Colosso"] },
  { name: "Perneiras", cls: "warrior", part: LEGS, items: ["Perneiras Gastas", "Perneiras de Ferro", "Perneiras de Placas", "Perneiras do Leão", "Perneiras Espinhadas", "Perneiras Aladas", "Perneiras Eternas", "Perneiras da Hidra", "Perneiras do Titã"] },
  { name: "Grevas", cls: "warrior", part: BOOTS, items: ["Grevas Amassadas", "Grevas de Ferro", "Grevas do Cavaleiro", "Grevas do Leão", "Grevas Espinhadas", "Grevas Aladas", "Passo do Rei", "Grevas da Hidra", "Grevas do Titã"] },
  { name: "Sinete", cls: "warrior", part: RING, items: ["Sinete de Cobre", "Sinete do Soldado", "Sinete do Brasão", "Sinete do Leão", "Sinete da Caveira", "Sinete Solar", "Selo Real", "Sinete da Hidra", "Sinete do Titã"] },
  { name: "Medalha", cls: "warrior", part: CHARM, items: ["Medalha Riscada", "Medalha de Bravura", "Medalha do Cavaleiro", "Medalha do Leão", "Medalha do Dragão", "Medalha Alada", "Honra Eterna", "Medalha da Hidra", "Medalha do Titã"] },
  { name: "Saiote", cls: "priest", part: LEGS, items: ["Saiote de Linho", "Saiote do Noviço", "Saiote do Capelão", "Saiote do Sol", "Saiote do Juízo", "Saiote Seráfico", "Véu da Graça", "Saiote de Vitral", "Saiote da Alvorada"] },
  { name: "Sandálias", cls: "priest", part: BOOTS, items: ["Sandálias de Corda", "Sandálias do Noviço", "Sandálias do Peregrino", "Sandálias do Sol", "Sandálias do Mártir", "Sandálias Seráficas", "Passos no Céu", "Sandálias de Vitral", "Sandálias da Alvorada"] },
  { name: "Aliança", cls: "priest", part: RING, items: ["Aliança de Latão", "Aliança de Prata", "Aliança do Capelão", "Aliança do Sol", "Aliança do Mártir", "Aliança Seráfica", "Voto Eterno", "Aliança de Vitral", "Aliança da Alvorada"] },
  { name: "Terço", cls: "priest", part: CHARM, items: ["Terço de Madeira", "Terço de Prata", "Terço do Capelão", "Terço do Sol", "Terço do Juízo", "Terço Seráfico", "Prece Viva", "Terço de Vitral", "Terço da Alvorada"] },
  { name: "Relicário", cls: "priest", part: ORB, items: ["Relicário Trincado", "Relicário de Prata", "Relicário do Capelão", "Relicário do Sol", "Relicário do Mártir", "Relicário Seráfico", "Lágrima dos Céus", "Relicário de Vitral", "Relicário da Alvorada"] },
  { name: "Bombachas", cls: "mage", part: LEGS, items: ["Bombachas Puídas", "Bombachas do Aprendiz", "Bombachas Estreladas", "Bombachas do Mestre", "Bombachas Rubras", "Bombachas Aladas", "Bombachas do Cosmos", "Bombachas da Cratera", "Bombachas do Relâmpago"] },
  { name: "Sapatos", cls: "mage", part: BOOTS, items: ["Sapatos Furados", "Sapatos do Aprendiz", "Sapatos Estrelados", "Sapatos do Mestre", "Sapatos em Brasa", "Sapatos Alados", "Sapatos do Cosmos", "Sapatos da Cratera", "Sapatos do Relâmpago"] },
  { name: "Anel", cls: "mage", part: RING, items: ["Anel de Cinzas", "Anel do Aprendiz", "Anel Arcano", "Anel do Mestre", "Anel de Sangue", "Anel do Sol", "Anel do Cosmos", "Anel da Cratera", "Anel do Relâmpago"] },
  { name: "Amuleto", cls: "mage", part: CHARM, items: ["Amuleto Rachado", "Amuleto do Aprendiz", "Amuleto Estrelado", "Amuleto do Mestre", "Amuleto Rubro", "Amuleto do Eclipse", "Amuleto do Cosmos", "Amuleto da Cratera", "Amuleto do Relâmpago"] },
  { name: "Orbe", cls: "mage", part: ORB, items: ["Orbe Fosco", "Orbe de Brasa", "Orbe de Fogo", "Orbe do Incêndio", "Orbe da Fúria", "Orbe do Sol", "Orbe da Chama Azul", "Orbe da Cratera", "Orbe do Relâmpago"] },
  { name: "Calças", cls: "druid", part: LEGS, items: ["Calças de Palha", "Calças de Folhas", "Calças do Bosque", "Calças do Outono", "Calças Selvagens", "Calças da Primavera", "Calças da Aurora", "Calças do Jardim Perdido", "Calças do Inverno"] },
  { name: "Raízes", cls: "druid", part: BOOTS, items: ["Botas de Casca", "Botas de Musgo", "Botas do Bosque", "Botas do Outono", "Botas Selvagens", "Botas da Primavera", "Botas da Aurora", "Botas do Jardim Perdido", "Botas do Inverno"] },
  { name: "Broto", cls: "druid", part: RING, items: ["Broto Seco", "Broto Verde", "Broto do Riacho", "Broto de Âmbar", "Broto Sangrento", "Broto Sagrado", "Broto da Aurora", "Broto do Jardim Perdido", "Broto do Inverno"] },
  { name: "Colar", cls: "druid", part: CHARM, items: ["Colar de Sementes", "Colar de Folhas", "Colar do Riacho", "Colar de Âmbar", "Colar Selvagem", "Colar Sagrado", "Colar da Aurora", "Colar do Jardim Perdido", "Colar do Inverno"] },
  { name: "Semente", cls: "druid", part: ORB, items: ["Semente Seca", "Semente Verde", "Semente do Riacho", "Semente de Âmbar", "Semente Sangrenta", "Semente Sagrada", "Coração do Mundo", "Semente do Jardim Perdido", "Semente do Inverno"] },
  { name: "Farrapos", cls: "warlock", part: LEGS, items: ["Farrapos Sujos", "Farrapos do Ocultista", "Farrapos das Caveiras", "Farrapos Malditos", "Farrapos do Carrasco", "Farrapos Pálidos", "Farrapos do Abismo", "Farrapos da Lua Negra", "Farrapos do Kraken"] },
  { name: "Garras", cls: "warlock", part: BOOTS, items: ["Garras Lascadas", "Garras do Ocultista", "Garras Sombrias", "Garras Malditas", "Garras do Carrasco", "Garras Pálidas", "Garras do Abismo", "Garras da Lua Negra", "Garras do Kraken"] },
  { name: "Maldição", cls: "warlock", part: RING, items: ["Anel de Osso", "Anel do Ocultista", "Anel Sombrio", "Anel Chifrudo", "Anel do Carrasco", "Anel Pálido", "Olho do Abismo", "Anel da Lua Negra", "Anel do Kraken"] },
  { name: "Talismã", cls: "warlock", part: CHARM, items: ["Talismã de Dentes", "Talismã do Ocultista", "Talismã Sombrio", "Talismã Chifrudo", "Talismã do Carrasco", "Talismã Pálido", "Talismã do Abismo", "Talismã da Lua Negra", "Talismã do Kraken"] },
  { name: "Crânio", cls: "warlock", part: ORB, items: ["Crânio Rachado", "Crânio do Ocultista", "Crânio Sombrio", "Crânio Chifrudo", "Crânio do Carrasco", "Crânio Pálido", "Crânio do Abismo", "Crânio da Lua Negra", "Crânio do Kraken"] },
  { name: "Calções", cls: "archer", part: LEGS, items: ["Calções Remendados", "Calções de Caçador", "Calções do Patrulheiro", "Calções do Falcão", "Calções de Espinhos", "Calções Alados", "Calções do Vento", "Calções da Fênix", "Calções da Tormenta"] },
  { name: "Botas", cls: "archer", part: BOOTS, items: ["Botas Velhas", "Botas de Caçador", "Botas do Patrulheiro", "Botas do Falcão", "Botas de Espinhos", "Botas Aladas", "Botas do Vento", "Botas da Fênix", "Botas da Tormenta"] },
  { name: "Dedeira", cls: "archer", part: RING, items: ["Dedeira Gasta", "Dedeira de Caçador", "Dedeira do Patrulheiro", "Dedeira do Falcão", "Dedeira de Espinhos", "Dedeira Alada", "Dedeira do Vento", "Dedeira da Fênix", "Dedeira da Tormenta"] },
  { name: "Pingente", cls: "archer", part: CHARM, items: ["Pingente de Osso", "Pingente de Presa", "Pingente do Patrulheiro", "Pingente do Falcão", "Pingente de Espinhos", "Pingente Alado", "Pingente do Vento", "Pingente da Fênix", "Pingente da Tormenta"] },
  { name: "Jardineira", cls: "arbalist", part: LEGS, items: ["Jardineira Velha", "Jardineira de Couro", "Jardineira do Batedor", "Jardineira do Relojoeiro", "Jardineira do Cerco", "Jardineira Alada", "Jardineira da Tempestade", "Jardineira do Escavador", "Jardineira do Colosso"] },
  { name: "Coturnos", cls: "arbalist", part: BOOTS, items: ["Coturnos Velhos", "Coturnos de Aço", "Coturnos do Batedor", "Coturnos do Relojoeiro", "Coturnos do Cerco", "Coturnos Alados", "Coturnos da Tempestade", "Coturnos do Escavador", "Coturnos do Colosso"] },
  { name: "Engrenagem", cls: "arbalist", part: RING, items: ["Engrenagem Enferrujada", "Engrenagem de Aço", "Engrenagem do Batedor", "Engrenagem do Relojoeiro", "Engrenagem do Cerco", "Engrenagem Alada", "Engrenagem de Cristal", "Engrenagem do Escavador", "Engrenagem do Colosso"] },
  { name: "Relógio", cls: "arbalist", part: CHARM, items: ["Relógio Parado", "Relógio de Bolso", "Relógio do Batedor", "Relógio do Relojoeiro", "Relógio do Cerco", "Relógio Alado", "Hora da Tempestade", "Relógio do Escavador", "Relógio do Colosso"] },
];

export interface PieceDef {
  name: string;
  cls: ClassId;
  slot: Slot;
  /** Nível do herói para usar. */
  level: number;
}

/** Os sete primeiros níveis vêm espaço por espaço. Cada nível criado depois entra inteiro no fim: o número de um item guardado nunca muda. */
const FIRST_RANKS = 7;
const FIRST_KINDS = SLOTS.length * FIRST_RANKS;
export const kindOf = (slot: Slot, rank: Rank): Kind => (rank < FIRST_RANKS ? slot * FIRST_RANKS + rank : FIRST_KINDS + (rank - FIRST_RANKS) * SLOTS.length + slot);
export const slotOf = (kind: Kind): Slot => (kind < FIRST_KINDS ? Math.floor(kind / FIRST_RANKS) : (kind - FIRST_KINDS) % SLOTS.length);
export const rankOf = (kind: Kind): Rank => (kind < FIRST_KINDS ? kind % FIRST_RANKS : FIRST_RANKS + Math.floor((kind - FIRST_KINDS) / SLOTS.length));
/** Todos os itens: cada espaço em cada nível. */
export const PIECES: readonly PieceDef[] = Array.from({ length: SLOTS.length * ITEM_LEVELS.length }, (_, kind) => {
  const slot = slotOf(kind), rank = rankOf(kind);
  return { name: SLOTS[slot].items[rank], cls: SLOTS[slot].cls, slot, level: ITEM_LEVELS[rank] };
});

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

/** Ataque de um conjunto Comum: cresce com a raiz do nível do item, no mesmo passo do nível do herói. */
const SET_ATTACK = 6;
/** Vida de um conjunto Comum: um tanto fixo e mais um pouco por nível do item. */
const SET_LIFE = { base: 40, perLevel: 6 };
const levelOf = (kind: Kind): number => ITEM_LEVELS[rankOf(kind)];
/** Ataque fixo que a peça soma ao golpe. Zero nas que dão vida. */
export const attackOf = (kind: Kind, tier: Tier): number => damageShare(slotOf(kind)) * SET_ATTACK * Math.sqrt(levelOf(kind)) * TIERS[tier].power;
/** Vida fixa que a peça soma à do herói. Zero nas que dão ataque. */
export const healthOf = (kind: Kind, tier: Tier): number => lifeShare(slotOf(kind)) * (SET_LIFE.base + SET_LIFE.perLevel * levelOf(kind)) * TIERS[tier].power;

/** Pontos de maestria por raridade: na arma, e no orbe ou no anel. O conjunto dá 3, 8, 14 e 24, do Lendário ao Celestial. */
const WEAPON_MASTERY = [0, 0, 0, 1, 4, 6, 12];
const HAND_MASTERY = [0, 0, 0, 1, 2, 4, 6];
/** Maestria de ataque que a peça dá, além da treinada. A arma de duas mãos leva também a parte do orbe. */
export function masteryOf(kind: Kind, tier: Tier): number {
  const slot = slotOf(kind);
  if (!isWeapon(slot)) return damageShare(slot) ? HAND_MASTERY[tier] : 0;
  return WEAPON_MASTERY[tier] + (damageShare(slot) > 0.5 ? HAND_MASTERY[tier] : 0);
}

export interface ClassDef {
  name: string;
  damage: number;
  /** Multiplica a vida do nível e das peças. Só o Guerreiro é tanque: os outros têm de 56% a 69% da vida dele. */
  life: number;
  /** Golpes por segundo. */
  speed: number;
  /** Passo na caminhada: quem tem menos chega depois na luta. */
  pace: number;
  /** Parte do dano que sai nos golpes comuns. O resto vem das habilidades.
   * Nos quatro que usam magia é pouco: um golpe deles fere menos que uma flecha do Arqueiro, o golpe mais leve dos que lutam com arma. */
  hits: number;
  skills: readonly SkillId[];
}

export const CLASSES: Readonly<Record<ClassId, ClassDef>> = {
  warrior: { name: "Guerreiro", damage: 1.05, life: 1.12, speed: 0.8, pace: 1, hits: 0.75, skills: ["attack", "defense", "resistance"] },
  priest: { name: "Sacerdote", damage: 0.99, life: 0.665, speed: 0.6, pace: 0.9, hits: 0.18, skills: ["healing", "blessing"] },
  mage: { name: "Mago", damage: 1.02, life: 0.686, speed: 0.5, pace: 0.9, hits: 0.14, skills: ["fire", "lightning"] },
  druid: { name: "Druida", damage: 0.99, life: 0.77, speed: 0.6, pace: 0.95, hits: 0.18, skills: ["ice", "earth"] },
  warlock: { name: "Mago das Trevas", damage: 1.07, life: 0.63, speed: 0.6, pace: 0.95, hits: 0.16, skills: ["dark", "lifesteal"] },
  archer: { name: "Arqueiro", damage: 0.86, life: 0.77, speed: 1.2, pace: 1.15, hits: 0.63, skills: ["bow", "holy"] },
  arbalist: { name: "Besteiro", damage: 1.18, life: 0.735, speed: 0.5, pace: 0.95, hits: 0.55, skills: ["crossbow", "penetration"] },
};
/** Só o tank treina defesa. A das outras classes vem dos itens. */
export const GUARD_SKILLS: readonly SkillId[] = ["defense", "resistance"];
/** As maestrias que atacam: só elas ganham os pontos de maestria das peças. */
export const attackSkills = (cls: ClassId): readonly SkillId[] => CLASSES[cls].skills.filter((id) => SKILLS[id].element);
export const CLASS_IDS: readonly ClassId[] = ["warrior", "priest", "mage", "druid", "warlock", "archer", "arbalist"];
/** Quem está mais à esquerda segura os golpes. Se cair, o próximo assume. */
export const FRONT_ORDER: readonly ClassId[] = ["warrior", "archer", "arbalist", "druid", "priest", "mage", "warlock"];
export const MAX_TEAM = 3;
/** Como o monstro ataca, onde dói mais e o que ele aguenta. */
/** A força cresce `step` a cada andar, a partir de `start`. */
export interface Curve {
  start: number;
  step: number;
}

export interface Foe {
  /** Força de cada andar. Sem ela, a força é o número do andar. */
  curve?: Curve;
  /** Nulo: golpe comum, que nenhum herói protege. Só para comparar formações. */
  attack: Element | null;
  /** Quanto do golpe de cada elemento entra: 1 é inteiro, 0 é imune. O que falta entra inteiro. */
  takes: Readonly<Partial<Record<Element, number>>>;
  /** Parte do dano que ele bloqueia, de 0 a 1. */
  defense: number;
  /** Parte do golpe que o ataque em área leva a cada herói de trás. */
  area: number;
  /** Sequência de ondas da masmorra. */
  pattern?: number;
  /** Habilidades, vida e ataque do boss. Só vale na luta dele. */
  boss?: BossKit;
}
