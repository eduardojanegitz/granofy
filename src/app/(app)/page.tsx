import Link from "next/link";
import { bancoDeLogin } from "@/servidor/banco";
import { exigirUsuario } from "@/servidor/sessao";
import { Capivara } from "@/ui/Capivara";

export default async function Inicio() {
  const u = await exigirUsuario();
  const passkeys = await bancoDeLogin().passkey.count({ where: { userId: u.id } });
  return (
    <div className="grid max-w-xl gap-4">
      <Capivara humor="boas-vindas" className="w-64" />
      <h1 className="text-5xl font-extrabold tracking-tighter">Oi, {u.name.split(" ")[0]}</h1>
      <p className="text-lg text-nevoa">Sua conta está pronta. Lançar gastos e importar extratos ainda está em construção. Por enquanto, conheça o app com dados de exemplo.</p>
      <div className="mt-2 flex flex-wrap gap-4">
        {passkeys === 0 && <Link href="/conta" className="botao">Criar uma passkey</Link>}
        <Link href="/demo" className={passkeys === 0 ? "botao-quieto min-h-12" : "botao"}>Ver o exemplo</Link>
      </div>
      {passkeys === 0 && <p className="text-sm text-nevoa">Com a passkey, você entra usando a digital, o rosto ou o PIN do aparelho.</p>}
    </div>
  );
}
