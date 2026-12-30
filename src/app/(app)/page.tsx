import Link from "next/link";
import { getAuthDb } from "@/server/db";
import { requireUser } from "@/server/session";
import { Capybara } from "@/ui/Capybara";

export default async function Home() {
  const u = await requireUser();
  const passkeys = await getAuthDb().passkey.count({ where: { userId: u.id } });
  return (
    <div className="grid max-w-xl gap-4">
      <Capybara mood="welcome" className="w-64" />
      <h1 className="text-5xl font-extrabold tracking-tighter">Oi, {u.name.split(" ")[0]}</h1>
      <p className="text-lg text-mist">Sua conta está pronta. Lançar gastos e importar extratos ainda está em construção. Por enquanto, conheça o app com dados de exemplo.</p>
      <div className="mt-2 flex flex-wrap gap-4">
        {passkeys === 0 && <Link href="/account" className="btn">Criar uma passkey</Link>}
        <Link href="/demo" className={passkeys === 0 ? "btn-quiet min-h-12" : "btn"}>Ver o exemplo</Link>
      </div>
      {passkeys === 0 && <p className="text-sm text-mist">Com a passkey, você entra usando a digital, o rosto ou o PIN do aparelho.</p>}
    </div>
  );
}
