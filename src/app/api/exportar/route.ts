import { exportarTudo } from "@/servidor/dados";
import { sessaoAtual } from "@/servidor/sessao";

export async function GET() {
  const s = await sessaoAtual();
  if (!s) return new Response(null, { status: 401 });
  return new Response(JSON.stringify(await exportarTudo(s.user.id), null, 2), {
    headers: { "content-type": "application/json; charset=utf-8", "content-disposition": 'attachment; filename="meus-dados.json"', "cache-control": "no-store" },
  });
}
