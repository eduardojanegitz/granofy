import type { ReactNode } from "react";
import { Provedor } from "@/estado/loja";
import { lerPreferencia } from "@/servidor/dados";
import { sessaoAtual } from "@/servidor/sessao";
import { Casca } from "@/ui/Casca";

/** Público, com dados fictícios. Se houver sessão, respeita a preferência de valores ocultos. */
export default async function LayoutDemo({ children }: { children: ReactNode }) {
  const s = await sessaoAtual();
  const oculto = s ? (await lerPreferencia(s.user.id)).valoresOcultos : false;
  return <Provedor ocultoInicial={oculto}><Casca>{children}</Casca></Provedor>;
}
