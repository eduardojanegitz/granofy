import Link from "next/link";
import { Capivara } from "@/ui/Capivara";
export default function NaoEncontrada() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-4 px-5">
      <Capivara humor="sem-dados" className="w-56" />
      <h1 className="text-4xl font-extrabold tracking-tighter">Esta página não existe</h1>
      <Link href="/" className="botao justify-self-start">Ir para o início</Link>
    </main>
  );
}
