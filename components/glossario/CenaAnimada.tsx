"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { AnimacaoId } from "@/lib/glossario/termos";
import type { ControleCena, CriarCena, EstadoCena, EtapaCena, FaseAno, ValorCena } from "@/lib/cenas/tipos";
import { HTML_LANG, readSiteLocale } from "@/lib/locale";
import BotaoEtapa from "./painel/BotaoEtapa";
import BotaoReproduzir from "./painel/BotaoReproduzir";
import Regua from "./painel/Regua";
import styles from "./CenaAnimada.module.css";

// Each scene is its own chunk (about 100 KB), loaded only when its block comes
// near the screen.
const CENAS: Record<AnimacaoId, () => Promise<{ criarCena: CriarCena }>> = {
  cicloAnual: () => import("@/lib/cenas/gerado/cicloAnual"),
  torreFluxo: () => import("@/lib/cenas/gerado/torreFluxo"),
  estoques: () => import("@/lib/cenas/gerado/estoques"),
  cisterna: () => import("@/lib/cenas/gerado/cisterna"),
  fluxos: () => import("@/lib/cenas/gerado/fluxos"),
  cue: () => import("@/lib/cenas/gerado/cue"),
  degradacao: () => import("@/lib/cenas/gerado/degradacao"),
  agroecologia: () => import("@/lib/cenas/gerado/agroecologia"),
  medirCarbono: () => import("@/lib/cenas/gerado/medirCarbono"),
  unidadesCarbono: () => import("@/lib/cenas/gerado/unidadesCarbono"),
};

// Rows of controls the page draws for each scene, known before its chunk
// arrives so the panel does not grow when it does: one for steps (etapas()),
// one for the value the reader sets (valor()), one for time (tempo()).
const LINHAS: Record<AnimacaoId, number> = {
  cicloAnual: 1,
  torreFluxo: 1,
  estoques: 1,
  cisterna: 1,
  fluxos: 2,
  cue: 2,
  degradacao: 1,
  agroecologia: 1,
  medirCarbono: 2,
  unidadesCarbono: 2,
};

// Extra lines the step buttons wrap to in the Glossário's 1057px column
// (Figma 19507:12478), on top of their row in LINHAS: seven buttons need two
// lines there, six still fit on one (CenaAnimada.module.css, .etapas).
const QUEBRAS: Partial<Record<AnimacaoId, number>> = {
  estoques: 1,
  cisterna: 1,
  medirCarbono: 1,
};

// One glossary animation with its control panel, which lives outside the
// canvas (Figma "Painel de controle glossário", 19401:22996): a row of step
// buttons for a scene told in steps, a row with presets and a slider for a
// scene with a value the reader sets (the CUE), a row of time controls for a
// scene that plays a year. The scene pauses drawing while off screen or in a
// hidden tab. It speaks the reader's language (opcoes.idioma), and a change of
// language starts it again, since a scene draws its texts as it is built.
export default function CenaAnimada({ id, titulo, descricao }: { id: AnimacaoId; titulo: string; descricao: string }) {
  const t = useTranslations("CenaAnimada");
  const idioma = readSiteLocale(useLocale());
  const formatar = (n: number) => n.toLocaleString(HTML_LANG[idioma]);
  const caixa = useRef<HTMLElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const controle = useRef<ControleCena | null>(null);
  const [estado, setEstado] = useState<EstadoCena | null>(null);
  const [etapas, setEtapas] = useState<EtapaCena[] | null>(null);
  const [valor, setValor] = useState<ValorCena | null>(null);
  const [tempo, setTempo] = useState(false);
  const [fases, setFases] = useState<FaseAno[]>([]);
  // Whether the reader has chosen a step or a value. Until then the scene tours
  // its steps on its own, and reading each one aloud would talk over a reader
  // still on the term's paragraphs. Only those choices stop a tour: the time
  // controls leave Fluxos touring its steps, so they don't count.
  const [interagiu, setInteragiu] = useState(false);

  useEffect(() => {
    const box = caixa.current;
    const canvas = tela.current;
    const cenaPainel = painel.current;
    if (!box || !canvas) return;
    let cancelado = false;
    let naTela = false;
    // Set before the chunk arrives: a block that leaves and comes back while it
    // loads would otherwise start a second scene on the same canvas, which
    // nothing would ever end. A failed load clears it, so the next time the
    // block comes into view asks for the chunk again; Turbopack keeps the
    // first failure, though, so for now only a reload brings the scene back.
    let iniciada = false;

    const aplicarVisibilidade = () => controle.current?.visivel(naTela && !document.hidden);
    const observer = new IntersectionObserver(
      (entries) => {
        // One callback may carry several changes (the block leaving and coming
        // back); the last one is where it is now.
        naTela = entries[entries.length - 1].isIntersecting;
        if (naTela && !iniciada) {
          iniciada = true;
          // The second handler takes only the chunk's failure: an error thrown
          // while building the scene still surfaces, and does not let a second
          // scene start on a canvas the first may already be drawing on.
          void CENAS[id]().then(
            ({ criarCena }) => {
              if (cancelado) return;
              controle.current = criarCena(canvas, {
                fonte: getComputedStyle(canvas).fontFamily,
                idioma,
                aoMudar: setEstado,
                painel: cenaPainel ?? undefined,
              });
              setEstado(controle.current.estado());
              setEtapas(controle.current.etapas());
              setValor(controle.current.valor());
              setTempo(controle.current.tempo());
              setFases(controle.current.fases());
              aplicarVisibilidade();
            },
            () => {
              iniciada = false;
            },
          );
        }
        aplicarVisibilidade();
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(box);
    document.addEventListener("visibilitychange", aplicarVisibilidade);

    return () => {
      cancelado = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", aplicarVisibilidade);
      controle.current?.encerrar();
      controle.current = null;
      // Glossario remounts this component for each term (key), so this only
      // matters if `id` ever changes in place: what the scene wrote in its
      // element is not React's, and the old scene's texts would otherwise stay
      // up while the next chunk loads.
      cenaPainel?.replaceChildren();
      setEstado(null);
      setEtapas(null);
      setValor(null);
      setTempo(false);
      setFases([]);
      setInteragiu(false);
    };
  }, [id, idioma]);

  const valorAtual = estado?.valor ?? null;
  const agir = (comando: (cena: ControleCena) => void) => {
    setInteragiu(true);
    if (controle.current) comando(controle.current);
  };

  return (
    <figure className={styles.figura} ref={caixa}>
      <canvas ref={tela} className={styles.tela} width={960} height={540} role="img" aria-label={descricao} />
      {/* The design shows no caption under the animation. */}
      <figcaption className="sr-only">{titulo}</figcaption>
      <div className={styles.caixa} style={{ "--linhas": LINHAS[id], "--quebras": QUEBRAS[id] ?? 0 } as CSSProperties}>
        {estado && etapas && (
          <div className={`${styles.linha} ${styles.etapas}`} role="group" aria-label={t("etapas", { titulo })}>
            {etapas.map((etapa, i) => (
              <BotaoEtapa
                key={etapa.nome}
                rotulo={etapa.nome}
                cor={etapa.cor}
                selecionado={estado.etapa === i}
                onClick={() => agir((cena) => cena.etapa(i))}
              />
            ))}
          </div>
        )}
        {estado && valor && valorAtual !== null && (
          <div className={styles.linha}>
            <div className={`${styles.linha} ${styles.predefinidos}`} role="group" aria-label={t("valores", { titulo })}>
              {valor.predefinidos.map((p) => (
                <BotaoEtapa
                  key={p.rotulo}
                  rotulo={p.rotulo}
                  selecionado={Math.abs(valorAtual - p.valor) < valor.passo / 2}
                  onClick={() => agir((cena) => cena.definirValor(p.valor))}
                />
              ))}
            </div>
            <Regua
              rotulo={valor.rotulo}
              min={valor.min}
              max={valor.max}
              passo={valor.passo}
              valor={valorAtual}
              onChange={(v) => agir((cena) => cena.definirValor(v))}
              textoValor={estado.textoValor ?? formatar(valorAtual)}
              descricaoValor={estado.descricaoValor ?? undefined}
            />
          </div>
        )}
        {estado && tempo && (
          <div className={styles.linha}>
            <BotaoReproduzir tocando={estado.tocando} onClick={() => controle.current?.tocar(!estado.tocando)} />
            <Regua
              rotulo={t("velocidade")}
              min={0.25}
              max={3}
              passo={0.25}
              valor={estado.velocidade}
              onChange={(v) => controle.current?.velocidade(v)}
              textoValor={`${formatar(estado.velocidade)}×`}
            />
            {/* One step per day, the unit of the date the scene reports (day d
                is floor(posicao × 365)): a finer step could land on the same
                day, which the scene does not report, and the slider would snap
                back. Mid-day keeps the position clear of the day's edges. */}
            <Regua
              rotulo={t("epoca")}
              min={0}
              max={364}
              passo={1}
              valor={Math.floor(estado.posicao * 365)}
              onChange={(v) => controle.current?.posicao((v + 0.5) / 365)}
              textoValor={estado.fase}
              faixas={fases}
            />
          </div>
        )}
        {/* Live from the start and empty until the reader acts: a region that
            turns live in the same render as its first text is often not read. */}
        {etapas && (
          <p className="sr-only" aria-live="polite">
            {interagiu ? (estado?.textoEtapa ?? "") : ""}
          </p>
        )}
      </div>
      {/* Text a scene writes itself, under the panel: the Manejo agroecológico's
          legend and the texts of each stage, with their sources. */}
      <div ref={painel} className={styles.painel} />
    </figure>
  );
}
