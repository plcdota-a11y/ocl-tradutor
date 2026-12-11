import { useEffect, useMemo, useState } from 'react';
import { Footer } from './components/Footer';
import { GrammarXRay } from './components/GrammarXRay';
import { Navbar, type PortalSectionId } from './components/Navbar';
import { QuickReference } from './components/QuickReference';
import { TranslatorWorkspace } from './components/TranslatorWorkspace';
import { translateOcl } from './ocl/engine';
import type {
  LinguisticVariationId,
  OclLexiconData,
  TranslationDirection,
} from './ocl/types';

const FALLBACK_LEXICON = {
  meta: {
    instituicao: 'OCL — Organização Carneniana de Línguas',
    lingua: 'Língua Lírica-Carneniana (LC)',
    normaBadge: 'Norma v1.1 · JSON',
    versao: '1.1.0',
    atualizadoEm: '2026-12-11',
    repositorioUrl: 'https://github.com/plcdota-a11y/ocl-tradutor',
    caminhoArquivo: '/data/ocl-lexico.json',
    licenca: 'Domínio Normativo Aberto OCL',
  },
  variacoes: [
    {
      id: 'padrao',
      nome: 'Padrão OCL',
      codigo: 'LC-STD',
      resumo: 'Carregando léxico oficial da OCL...',
      traco: 'Ordem SVO, tempos absolutos (-em / -ra) e marcadores neutros Ni/Sen.',
    },
  ],
  honorificos: [],
  particulas: [],
  exemplos: [
    {
      id: 'ex-natureza-passado',
      titulo: 'Lobo e Água (Passado + Natureza)',
      direcao: 'pt-to-lc',
      texto: 'O lobo viu a água fria.',
    },
  ],
  lexico: [],
} as unknown as OclLexiconData;

export default function App() {
  const [lexiconData, setLexiconData] = useState<OclLexiconData>(FALLBACK_LEXICON);
  const [direction, setDirection] = useState<TranslationDirection>('pt-to-lc');
  const [variation, setVariation] = useState<LinguisticVariationId>('padrao');
  const [showXRay, setShowXRay] = useState<boolean>(true);
  const [sourceText, setSourceText] = useState<string>(
    FALLBACK_LEXICON.exemplos[0]?.texto ?? 'O lobo viu a água fria.',
  );
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<PortalSectionId>('tradutor');

  // Consume static /data/ocl-lexico.json at runtime (Jamstack-ready for GitHub + Vercel)
  useEffect(() => {
    let active = true;
    fetch('/data/ocl-lexico.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: OclLexiconData | null) => {
        if (active && json && Array.isArray(json.lexico)) {
          setLexiconData(json);
        }
      })
      .catch(() => {
        // Retain bundled fallback lexicon silently when offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync Tailwind v4 class-based dark mode on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const translationResult = useMemo(
    () => translateOcl(sourceText, direction, variation, lexiconData),
    [sourceText, direction, variation, lexiconData],
  );

  const handleNavigate = (section: PortalSectionId) => {
    setActiveSection(section);
    const el = document.getElementById(section);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleLoadIntoTranslator = (text: string, dir: TranslationDirection) => {
    setDirection(dir);
    setSourceText(text);
    handleNavigate('tradutor');
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0F172A] antialiased transition-colors dark:bg-[#0B1120] dark:text-[#F8FAFC]">
      <Navbar
        activeSection={activeSection}
        normaBadge={lexiconData.meta.normaBadge}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onNavigate={handleNavigate}
      />

      <main>
        <TranslatorWorkspace
          lexiconData={lexiconData}
          sourceText={sourceText}
          direction={direction}
          variation={variation}
          showXRay={showXRay}
          result={translationResult}
          onSourceChange={setSourceText}
          onDirectionChange={setDirection}
          onVariationChange={setVariation}
          onToggleXRay={() => setShowXRay((prev) => !prev)}
        />

        <GrammarXRay visible={showXRay} result={translationResult} />

        <QuickReference
          lexiconData={lexiconData}
          activeVariation={variation}
          onNavigate={handleNavigate}
          onSelectVariation={setVariation}
          onLoadIntoTranslator={handleLoadIntoTranslator}
        />
      </main>

      <Footer
        meta={lexiconData.meta}
        entryCount={lexiconData.lexico.length}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
