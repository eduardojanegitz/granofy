export const normalizeText = (s: string): string =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Chave do estabelecimento: sem números, símbolos e espaços sobrando. */
export const merchantKey = (s: string): string =>
  normalizeText(s).replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();

export interface Rule { contains: string; categoryId: string }
export interface Decision { categoryId: string | null; reason: string }

const DEFAULT_RULES: Record<string, string[]> = {
  groceries: ["mercado", "supermercado", "hortifruti", "padaria", "feira", "acougue"],
  restaurants: ["restaurante", "lanche", "pizza", "pizzaria", "almoco", "jantar", "cafe", "delivery", "ifood", "bar"],
  transport: ["uber", "99", "taxi", "onibus", "metro", "gasolina", "posto", "estacionamento", "pedagio"],
  housing: ["aluguel", "condominio", "energia", "luz", "agua", "internet", "gas"],
  subscriptions: ["streaming", "assinatura", "musica", "nuvem"],
  health: ["farmacia", "academia", "medico", "dentista", "consulta"],
  leisure: ["cinema", "show", "jogo", "viagem", "livro"],
  shopping: ["tenis", "roupa", "camiseta", "presente", "celular", "fone", "notebook"],
};

/** Ordem: regra do usuário, estabelecimento já corrigido, regra padrão, sem categoria. */
export function categorize(description: string, rules: Rule[] = [], corrections: Record<string, string> = {}): Decision {
  const n = normalizeText(description);
  const rule = n && rules.find((r) => n.includes(normalizeText(r.contains)));
  if (rule) return { categoryId: rule.categoryId, reason: `Sua regra: contém "${rule.contains}"` };
  const corrected = corrections[merchantKey(description)];
  if (corrected) return { categoryId: corrected, reason: "Você já corrigiu este estabelecimento" };
  const words = n.split(/[^a-z0-9]+/);
  for (const [categoryId, terms] of Object.entries(DEFAULT_RULES)) {
    const term = terms.find((t) => words.includes(t));
    if (term) return { categoryId, reason: `Regra padrão: contém "${term}"` };
  }
  return { categoryId: null, reason: "Nenhuma regra reconheceu esta descrição" };
}
