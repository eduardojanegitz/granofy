import Link from "next/link";
import { Capybara } from "@/ui/Capybara";
export default function NotFoundPage() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-4 px-5">
      <Capybara mood="no-data" className="w-56" />
      <h1 className="text-4xl font-extrabold tracking-tighter">Esta página não existe</h1>
      <Link href="/" className="btn justify-self-start">Ir para o início</Link>
    </main>
  );
}
