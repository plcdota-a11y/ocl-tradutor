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

const FALLBACK_LEXICON: OclLexiconData = {
  meta: {
    instituicao: 'OCL — Organização Carneniana de Línguas',
    lingua: 'Língua Lírica-Carneniana (LC)',
    normaBadge: 'Norma v1.0 · JSON',
    versao: '1.0.0',
    atualizadoEm: '2026-12-13',
    repositorioUrl: 'https://github.com/ocl-lingua/ocl-lexico',
    caminhoArquivo: '/data/ocl-lexico.json',
    licenca: 'Domínio Normativo Aberto OCL',
  },
  variacoes: [
    {
      id: 'padrao',
      nome: 'Padrão OCL',
      codigo: 'LC-STD',
      resumo: 'Norma oficial da academia: ordem SVO rigorosa, artigos Pe/Te/Ne/Ni/Un/Han e tempos absolutos.',
      traco: 'Preserva a grafia normativa completa, Regra da Natureza Ni e tempos absolutos (-em / -ra).',
    },
    {
      id: 'lirico',
      nome: 'Registro Lírico',
      codigo: 'LC-LIR',
      resumo: 'Variante poética e cantada com alongamento por mácron e cadência solene.',
      traco: 'Converte vogais tônicas abertas em vogais longas (ā, ē, ō) preservando a morfologia OCL.',
    },
    {
      id: 'arcaico',
      nome: 'Variante Arcaica',
      codigo: 'LC-ARC',
      resumo: 'Registro histórico dos códices clássicos, preservando tremas de hiato e vocativo cerimonial Ha.',
      traco: 'Mantém encontros vocálicos com trema (ä, ë, ö) e sufixação formal intensificada.',
    },
    {
      id: 'coloquial',
      nome: 'Coloquial',
      codigo: 'LC-COL',
      resumo: 'Uso cotidiano simplificado, com redução de diacríticos secundários e elisão suave.',
      traco: 'Simplifica mácrons e acentos graves mantendo intactas a ordem SVO e a trava por honorífico.',
    },
  ],
  honorificos: [
    { sufixo: '-ma', rotulo: 'Afeto', descricao: 'Ternura, vínculo familiar ou estima íntima.' },
    { sufixo: '-rê', rotulo: 'Grandeza', descricao: 'Majestade, solenidade ou importância elevada.' },
    { sufixo: '-li', rotulo: 'Diminutivo', descricao: 'Delicadeza, pequenez ou suavidade lírica.' },
    { sufixo: '-jo', rotulo: 'Maestria', descricao: 'Reconhecimento de ofício, arte ou sabedoria.' },
    { sufixo: '-nu', rotulo: 'Desprezo', descricao: 'Reprovação crítica, desdém ou distanciamento.' },
    { sufixo: '-k', rotulo: 'Respeito', descricao: 'Reverência civil, formalidade ou tratamento cortês.' },
  ],
  particulas: [
    { forma: 'an', rotulo: 'Negação', posicao: 'pré-verbal', exemplo: 'Ana an woma', descricao: 'Nega o núcleo verbal imediatamente posterior (Nia quando isolada).' },
    { forma: 'Ink', rotulo: 'Diminutivo', posicao: 'pré-nominal', exemplo: 'Pe Ink', descricao: 'Partícula analítica de atenuação ou pequenez.' },
    { forma: 'Mö', rotulo: 'Aumentativo', posicao: 'pré-nominal', exemplo: 'Ni Mö', descricao: 'Intensificador analítico de amplitude ou força.' },
    { forma: 'Ha', rotulo: 'Vocativo', posicao: 'inicial', exemplo: 'Ha Ento', descricao: 'Invocação lírica ou chamamento solene.' },
    { forma: 'Hena', rotulo: 'Companhia', posicao: 'preposição', exemplo: 'Henani / Hena', descricao: 'Preposição comitativa autônoma; funde-se em pronomes oblíquos (Henani, Henanti...).' },
  ],
  exemplos: [
    {
      id: 'ex-negacao-futuro',
      titulo: 'Negação e Futuro (-ra)',
      direcao: 'pt-to-lc',
      texto: 'Eu não vou te esquecer.',
    },
    {
      id: 'ex-nia-idiomatico',
      titulo: 'Nia e Estado Idiomático',
      direcao: 'pt-to-lc',
      texto: 'Não, eu estou com medo.',
    },
    {
      id: 'ex-vs-svo',
      titulo: 'Inversão VS → SVO',
      direcao: 'pt-to-lc',
      texto: 'Chegou a noite fria.',
    },
    {
      id: 'ex-diminutivo-hena',
      titulo: 'Diminutivo e Companhia',
      direcao: 'pt-to-lc',
      texto: 'O lobinho caminhou comigo na floresta.',
    },
  ],
  lexico: [],
};

export default function App() {
  const [lexiconData, setLexiconData] = useState<OclLexiconData>(FALLBACK_LEXICON);
  const [direction, setDirection] = useState<TranslationDirection>('pt-to-lc');
  const [variation, setVariation] = useState<LinguisticVariationId>('padrao');
  const [showXRay, setShowXRay] = useState<boolean>(true);
  const [sourceText, setSourceText] = useState<string>(
    FALLBACK_LEXICON.exemplos[0]?.texto ?? 'Eu não vou te esquecer.',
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
          if (
            Array.isArray(json.variacoes) &&
            json.variacoes.length > 0 &&
            !json.variacoes.some((v) => v.id === variation)
          ) {
            setVariation(json.variacoes[0].id);
          }
        }
      })
      .catch(() => {
        // Retain fallback lexicon structure silently when offline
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
