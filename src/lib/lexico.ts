import rawLexico from "../../data/ocl-lexico.json";
import type { OclLexico, PalavraLexico } from "@/types/ocl";

export const oclLexico: OclLexico = rawLexico as OclLexico;

export function normalizarTexto(texto: string): string {
  return texto.trim().normalize("NFC");
}

export function removerDiacriticos(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function buscarNoDicionario(termo: string): PalavraLexico[] {
  const consulta = removerDiacriticos(normalizarTexto(termo));
  if (!consulta) return [];

  return oclLexico.dicionario.filter((item) => {
    const bateLema = removerDiacriticos(item.lema).includes(consulta);
    const batePt = item.entradas.some((entrada) =>
      entrada.pt.some((trad) => removerDiacriticos(trad).includes(consulta))
    );
    const bateDerivacao =
      item.derivacoes?.some(
        (d) =>
          removerDiacriticos(d.forma).includes(consulta) ||
          d.pt.some((trad) => removerDiacriticos(trad).includes(consulta))
      ) ?? false;

    return bateLema || batePt || bateDerivacao;
  });
}