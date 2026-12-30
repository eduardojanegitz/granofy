"use client";
import { Capybara } from "@/ui/Capybara";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-4 px-5">
      <Capybara mood="thinking" className="w-56" />
      <h1 className="text-4xl font-extrabold tracking-tighter">Algo falhou do nosso lado</h1>
      <p className="text-lg text-mist">Seus dados continuam salvos. Tente abrir de novo em instantes.</p>
      <button type="button" className="btn justify-self-start" onClick={reset}>Tentar de novo</button>
    </main>
  );
}
