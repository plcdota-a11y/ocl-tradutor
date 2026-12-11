import { ExternalLink, FileJson } from 'lucide-react';
import type { OclMeta } from '../ocl/types';
import type { PortalSectionId } from './Navbar';

interface FooterProps {
  meta: OclMeta;
  entryCount: number;
  onNavigate: (section: PortalSectionId) => void;
}

export function Footer({ meta, entryCount, onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#E2E8F0] bg-white text-[#475569] dark:border-[#1E293B] dark:bg-[#0F172A] dark:text-[#94A3B8]">
      <div className="mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Institutional Imprint */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <div
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-sm border border-[#B48A3E]/50 bg-[#0F172A] text-[#B48A3E] shrink-0 dark:bg-[#111827]"
              >
                <svg
                  viewBox="0 0 36 36"
                  fill="none"
                  className="h-5 w-5"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <polygon
                    points="18,3 32,11 32,25 18,33 4,25 4,11"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <circle cx="18" cy="18" r="5" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="18" cy="18" r="1.5" fill="currentColor" />
                </svg>
              </div>
              <span className="font-serif text-base font-bold text-[#0F172A] dark:text-white">
                {meta.instituicao}
              </span>
            </div>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              Autoridade normativa oficial responsável pela preservação, codificação morfológica e
              distribuição aberta do léxico da {meta.lingua}. Motor de tradução determinístico
              baseado em regras formais e arquivo JSON estático.
            </p>
            <p className="mt-3 font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {meta.licenca}
            </p>
          </div>

          {/* Portal Sections */}
          <div className="md:col-span-3">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0F172A] dark:text-white">
              Seções do Portal
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              {(
                [
                  ['tradutor', 'Tradutor Oficial'],
                  ['dicionario', 'Dicionário Normativo'],
                  ['morfologia', 'Morfologia & Honoríficos'],
                  ['fonetica', 'Fonética & Diacríticos'],
                  ['variacoes', 'Variações Linguísticas'],
                ] as Array<[PortalSectionId, string]>
              ).map(([id, label]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(id);
                    }}
                    className="transition-colors hover:text-[#B48A3E]"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Repository & Lexicon Metadata */}
          <div className="md:col-span-4">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0F172A] dark:text-white">
              Repositório e Metadados do Léxico
            </h3>
            <div className="mt-3 space-y-2 text-xs">
              <a
                href={meta.repositorioUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#0F172A] transition-colors hover:text-[#B48A3E] dark:text-[#F8FAFC]"
              >
                <span>Repositório GitHub do Léxico OCL</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <div>
                <a
                  href={meta.caminhoArquivo}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#B48A3E] hover:underline"
                >
                  <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{meta.caminhoArquivo}</span>
                </a>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 rounded-sm border border-[#E2E8F0] bg-[#F8F9FA] p-3 font-mono text-[11px] dark:border-[#1E293B] dark:bg-[#0B1120]">
                <div>
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Norma</dt>
                  <dd className="font-semibold text-[#0F172A] dark:text-white">{meta.normaBadge}</dd>
                </div>
                <div>
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Última atualização</dt>
                  <dd
                    data-testid="lexicon-updated-at"
                    className="font-semibold text-[#0F172A] tabular-nums dark:text-white"
                  >
                    {meta.atualizadoEm}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Verbetes</dt>
                  <dd className="font-semibold text-[#0F172A] tabular-nums dark:text-white">
                    {entryCount} entradas
                  </dd>
                </div>
                <div>
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Versão JSON</dt>
                  <dd className="font-semibold text-[#0F172A] tabular-nums dark:text-white">
                    v{meta.versao}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-[#E2E8F0] pt-5 text-xs text-[#64748B] sm:flex-row sm:items-center dark:border-[#1E293B] dark:text-[#94A3B8]">
          <span>
            © 2026 {meta.instituicao}. Portal Oficial da {meta.lingua}.
          </span>
          <span className="font-mono text-[11px]">
            Arquitetura Jamstack Estática · Pronto para GitHub + Vercel
          </span>
        </div>
      </div>
    </footer>
  );
}
