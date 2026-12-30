export const normalizar = (s: string): string =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Chave do estabelecimento: sem números, símbolos e espaços sobrando. */
export const chaveEstabelecimento = (s: string): string =>
  normalizar(s).replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();

export interface Regra { contem: string; categoriaId: string }
export interface Decisao { categoriaId: string | null; motivo: string }

const PADRAO: Record<string, string[]> = {
  mercado: ["mercado", "supermercado", "hortifruti", "padaria", "feira", "acougue"],
  restaurantes: ["restaurante", "lanche", "pizza", "pizzaria", "almoco", "jantar", "cafe", "delivery", "ifood", "bar"],
  transporte: ["uber", "99", "taxi", "onibus", "metro", "gasolina", "posto", "estacionamento", "pedagio"],
  moradia: ["aluguel", "condominio", "energia", "luz", "agua", "internet", "gas"],
  assinaturas: ["streaming", "assinatura", "musica", "nuvem"],
  saude: ["farmacia", "academia", "medico", "dentista", "consulta"],
  lazer: ["cinema", "show", "jogo", "viagem", "livro"],
  compras: ["tenis", "roupa", "camiseta", "presente", "celular", "fone", "notebook"],
};

/** Ordem: regra do usuário, estabelecimento já corrigido, regra padrão, sem categoria. */
export function categorizar(descricao: string, regras: Regra[] = [], corrigidos: Record<string, string> = {}): Decisao {
  const n = normalizar(descricao);
  const regra = n && regras.find((r) => n.includes(normalizar(r.contem)));
  if (regra) return { categoriaId: regra.categoriaId, motivo: `Sua regra: contém "${regra.contem}"` };
  const corrigido = corrigidos[chaveEstabelecimento(descricao)];
  if (corrigido) return { categoriaId: corrigido, motivo: "Você já corrigiu este estabelecimento" };
  const palavras = n.split(/[^a-z0-9]+/);
  for (const [categoriaId, termos] of Object.entries(PADRAO)) {
    const termo = termos.find((t) => palavras.includes(t));
    if (termo) return { categoriaId, motivo: `Regra padrão: contém "${termo}"` };
  }
  return { categoriaId: null, motivo: "Nenhuma regra reconheceu esta descrição" };
}
