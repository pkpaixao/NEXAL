/**
 * Nichos atendidos pelo NEXAL.
 *
 * - `priceFactor` multiplica a mensalidade (cobrança por nicho, não por faturamento).
 * - A área de atuação depende do nicho, não do plano: raio só para alimentação,
 *   bairro/cidade/região para os demais.
 * - `cpcRangeCents` alimenta as estimativas de cliques e a simulação de métricas.
 */
export type NicheId = "FOOD" | "SERVICES" | "HEALTH" | "PREMIUM";

export type AreaType =
  | "RADIUS"
  | "NEIGHBORHOOD"
  | "NEARBY_NEIGHBORHOODS"
  | "CITY"
  | "CITY_AND_NEARBY"
  | "REGION"
  | "STATE"
  | "COUNTRY";

export type AreaOption = {
  type: AreaType;
  label: string;
  radiusKm?: number;
};

export type Niche = {
  id: NicheId;
  label: string;
  examples: string;
  priceFactor: number;
  /** Fator da verba de mídia sugerida (clique mais caro em nichos disputados). */
  mediaFactor: number;
  areaHelp: string;
  areaOptions: AreaOption[];
  defaultArea: AreaType;
  defaultRadiusKm?: number;
  /** Interesses usados na segmentação do Meta (nomes; os IDs vêm da API de busca de interesses). */
  interests: string[];
  ageMin: number;
  ageMax: number;
  cpcRangeCents: [number, number];
  /** Modelos de texto do anúncio. {nome} e {bairro} são trocados pelos dados do negócio. */
  adTemplates: { headline: string; body: string }[];
};

export const NICHES: Record<NicheId, Niche> = {
  FOOD: {
    id: "FOOD",
    label: "Alimentação e lanches",
    examples: "Lanchonete, pizzaria, hamburgueria, açaí",
    priceFactor: 1,
    mediaFactor: 1,
    areaHelp: "Para comida e lanche, a área é um raio em volta da loja, do tamanho da sua entrega.",
    areaOptions: [
      { type: "RADIUS", label: "2 km", radiusKm: 2 },
      { type: "RADIUS", label: "3 km", radiusKm: 3 },
      { type: "RADIUS", label: "5 km", radiusKm: 5 },
      { type: "RADIUS", label: "8 km", radiusKm: 8 },
    ],
    defaultArea: "RADIUS",
    defaultRadiusKm: 3,
    interests: ["Fast food", "Hambúrguer", "Pizza", "Delivery de comida", "Restaurantes"],
    ageMin: 18,
    ageMax: 45,
    cpcRangeCents: [40, 75],
    adTemplates: [
      { headline: "Fome? A {nome} está pertinho de você", body: "Peça agora e receba quentinho no {bairro} e região." },
      { headline: "O lanche mais pedido do {bairro}", body: "Confira o cardápio da {nome} e peça pelo WhatsApp." },
      { headline: "Promoção da semana na {nome}", body: "Só para quem está por perto. Chama no WhatsApp e garante o seu." },
    ],
  },
  SERVICES: {
    id: "SERVICES",
    label: "Serviços locais",
    examples: "Barbearia, academia, pet shop, oficina",
    priceFactor: 1,
    mediaFactor: 1,
    areaHelp: "Seus anúncios aparecem nos bairros ou na cidade onde você atende.",
    areaOptions: [
      { type: "NEIGHBORHOOD", label: "Meu bairro" },
      { type: "NEARBY_NEIGHBORHOODS", label: "Bairros vizinhos" },
      { type: "CITY", label: "Cidade toda" },
    ],
    defaultArea: "CITY",
    interests: ["Serviços locais", "Cuidados pessoais", "Academia", "Pets"],
    ageMin: 18,
    ageMax: 55,
    cpcRangeCents: [45, 85],
    adTemplates: [
      { headline: "{nome}: atendimento perto de você", body: "Agende pelo WhatsApp e seja atendido no {bairro}." },
      { headline: "Quem é do {bairro} já conhece a {nome}", body: "Venha conhecer. Horários disponíveis esta semana." },
      { headline: "Primeira visita com condição especial", body: "Fale com a {nome} pelo WhatsApp e garanta seu horário." },
    ],
  },
  HEALTH: {
    id: "HEALTH",
    label: "Saúde e estética",
    examples: "Clínica, dentista, estética",
    priceFactor: 1.3,
    mediaFactor: 1.3,
    areaHelp: "Pacientes vêm de mais longe, então a área é a cidade e a região em volta.",
    areaOptions: [
      { type: "CITY", label: "Cidade" },
      { type: "CITY_AND_NEARBY", label: "Cidade e vizinhas" },
      { type: "REGION", label: "Região até 30 km", radiusKm: 30 },
    ],
    defaultArea: "CITY_AND_NEARBY",
    interests: ["Estética", "Saúde bucal", "Bem-estar", "Cuidados com a pele"],
    ageMin: 21,
    ageMax: 60,
    cpcRangeCents: [70, 140],
    adTemplates: [
      { headline: "{nome}: cuidado de perto", body: "Agende sua avaliação pelo WhatsApp." },
      { headline: "Atendimento com hora marcada", body: "A {nome} atende você e sua família. Fale com a gente." },
      { headline: "Conheça a {nome}", body: "Estrutura completa e atendimento humano. Agende já." },
    ],
  },
  PREMIUM: {
    id: "PREMIUM",
    label: "Premium e alto ticket",
    examples: "Bebidas premium, imóveis, veículos, joias",
    priceFactor: 1.6,
    mediaFactor: 1.6,
    areaHelp: "Para alto ticket vale mirar no interesse e na renda, numa área bem maior.",
    areaOptions: [
      { type: "CITY", label: "Cidade" },
      { type: "STATE", label: "Estado" },
      { type: "COUNTRY", label: "Brasil" },
    ],
    defaultArea: "STATE",
    interests: ["Artigos de luxo", "Uísque", "Vinhos", "Imóveis", "Automóveis"],
    ageMin: 25,
    ageMax: 65,
    cpcRangeCents: [90, 200],
    adTemplates: [
      { headline: "{nome}: seleção exclusiva", body: "Atendimento personalizado pelo WhatsApp." },
      { headline: "Para quem aprecia o melhor", body: "Conheça a curadoria da {nome}." },
      { headline: "Novidades na {nome}", body: "Fale com um especialista e receba uma proposta." },
    ],
  },
};

export const NICHE_LIST = Object.values(NICHES);

export function isNicheId(value: string): value is NicheId {
  return value in NICHES;
}

export function getNiche(id: string): Niche {
  if (!isNicheId(id)) throw new Error(`Nicho desconhecido: ${id}`);
  return NICHES[id];
}

/** Valida se a área escolhida é permitida para o nicho. */
export function resolveArea(nicheId: NicheId, areaType: string, radiusKm?: number | null): AreaOption {
  const niche = NICHES[nicheId];
  const option = niche.areaOptions.find(
    (o) => o.type === areaType && (o.type !== "RADIUS" || o.radiusKm === radiusKm),
  );
  if (!option) {
    throw new Error(`Área "${areaType}${radiusKm ? ` ${radiusKm} km` : ""}" não é válida para ${niche.label}`);
  }
  return option;
}

export function describeArea(areaType: string, radiusKm?: number | null, neighborhood?: string, city?: string): string {
  switch (areaType) {
    case "RADIUS":
      return `raio de ${radiusKm} km`;
    case "NEIGHBORHOOD":
      return neighborhood ? `bairro ${neighborhood}` : "o bairro";
    case "NEARBY_NEIGHBORHOODS":
      return neighborhood ? `${neighborhood} e bairros vizinhos` : "bairros vizinhos";
    case "CITY":
      return city ? `${city} inteira` : "a cidade";
    case "CITY_AND_NEARBY":
      return city ? `${city} e cidades vizinhas` : "cidade e vizinhas";
    case "REGION":
      return `região de até ${radiusKm ?? 30} km`;
    case "STATE":
      return "o estado";
    case "COUNTRY":
      return "todo o Brasil";
    default:
      return areaType;
  }
}
