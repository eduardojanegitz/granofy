"use client";
import { Capivara } from "@/ui/Capivara";
export default function Erro({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-4 px-5">
      <Capivara humor="pensativa" className="w-56" />
      <h1 className="text-4xl font-extrabold tracking-tighter">Algo falhou do nosso lado</h1>
      <p className="text-lg text-nevoa">Seus dados continuam salvos. Tente abrir de novo em instantes.</p>
      <button type="button" className="botao justify-self-start" onClick={reset}>Tentar de novo</button>
    </main>
  );
}
