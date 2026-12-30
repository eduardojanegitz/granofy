import type { Metadata } from "next";
import { Capivara, HUMORES, type Humor } from "@/ui/Capivara";

export const metadata: Metadata = { title: "Mascote" };

export default function Mascote() {
  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight">A capivara</h1>
      <p className="mt-2 max-w-[60ch] text-nevoa">Sete estados, com olhos, orelhas, corpo e acessórios em camadas separadas. Esta página existe só para você avaliar o desenho.</p>
      <ul className="mt-8 grid grid-cols-1 gap-x-8 gap-y-10 min-[520px]:grid-cols-2 xl:grid-cols-3">
        {(Object.keys(HUMORES) as Humor[]).map((h) => (
          <li key={h}>
            <Capivara humor={h} className="w-full max-w-72" />
            <h2 className="mt-2 text-2xl font-bold">{HUMORES[h].nome}</h2>
            <p className="text-nevoa">{HUMORES[h].quando}</p>
          </li>
        ))}
        <li className="placa em-creme rounded-[28px] p-5">
          <Capivara humor="tranquila" gorro className="w-full max-w-72" />
          <h2 className="mt-2 text-2xl font-bold">Com acessório</h2>
          <p>Exemplo de evolução: o gorro chega depois de quatro revisões semanais.</p>
        </li>
      </ul>
    </div>
  );
}
