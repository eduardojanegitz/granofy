const D: Record<string, string> = {
  casa: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", cesta: "M3 9h18l-2 11H5zM8 9l3-5M16 9l-3-5M9 13v4M15 13v4", talher: "M7 3v7a2 2 0 01-4 0V3M5 12v9M17 21v-7h-3c0-6 1-10 5-11v18",
  carro: "M3 16v-4l3-6h12l3 6v4zM3 12h18M6 16v3M18 16v3", sacola: "M5 8h14l1 13H4zM8.500 8a3.500 3.500 0 017 0", coracao: "M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0112 7a4.500 4.500 0 019 1.500C21 12 19 15 12 20z",
  ingresso: "M3 7h18v3a2 2 0 000 4v3H3v-3a2 2 0 000-4zM14 7v10", repetir: "M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5",
  inicio: "M4 11l8-7 8 7v9H4z", lista: "M4 6h16M4 12h16M4 18h10", limite: "M4 18a8 8 0 1116 0M12 18l4-6", futuro: "M3 18l6-6 4 3 8-9M15 6h6v6", meta: "M6 21V4M6 5h12l-3 4 3 4H6", mais: "M12 5v14M5 12h14",
  olho: "M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9.500a2.500 2.500 0 110 5 2.500 2.500 0 010-5z", olhoFechado: "M3 9c3 4 6 5 9 5s6-1 9-5M12 14v4M5.500 12.500L3.500 16M18.500 12.500l2 3.500",
  alerta: "M12 4l9 16H3zM12 10v4M12 17v.1", interrogacao: "M8.500 9a3.500 3.500 0 117 0c0 2.500-3.500 2.500-3.500 5M12 18v.1", certo: "M5 12l5 5 9-10", fechar: "M6 6l12 12M18 6L6 18", seta: "M9 5l7 7-7 7", busca: "M11 4a7 7 0 110 14 7 7 0 010-14zM16 16l5 5",
  entrou: "M12 19V5M6 11l6-6 6 6", saiu: "M12 5v14M6 13l6 6 6-6", calendario: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", filme: "M5 4h14v16H5zM10 9l5 3-5 3z", pausa: "M8 5v14M16 5v14", tocar: "M8 5l11 7-11 7z", ajustes: "M4 8h10M18 8h2M4 16h2M10 16h10M16 6v4M8 14v4", pata: "M12 12c3 0 5 3 5 5s-2 3-5 3-5-1-5-3 2-5 5-5zM5 10v.1M9.500 6v.1M14.500 6v.1M19 10v.1",
};
export function Icone({ nome, className = "size-6", cor }: { nome: string; className?: string; cor?: string }) {
  return <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke={cor ?? "currentColor"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={D[nome] ?? D.interrogacao} /></svg>;
}
