import { useState, useEffect, useRef } from "react";
import {
  Play,
  Loader2,
  Link2,
  Sparkles,
  FileText,
  Mic,
  Type,
  Clapperboard,
  Film,
  Image as ImageIcon,
  CalendarClock,
  ChevronRight,
  Check,
  Download,
  AlertTriangle,
} from "lucide-react";

const STEPS = [
  {
    title: "Link do produto",
    desc: "Cole a URL de qualquer loja ou marketplace.",
    log: "Lendo a estrutura da página…",
    Icon: Link2,
  },
  {
    title: "Análise por IA",
    desc: "Busca na web fotos, preço, especificações e avaliações reais.",
    log: "Pesquisando o produto na web…",
    Icon: Sparkles,
  },
  {
    title: "Roteiro",
    desc: "Escreve um roteiro com gancho, benefícios e CTA.",
    log: "Escrevendo roteiro — gancho, benefícios, CTA…",
    Icon: FileText,
  },
  {
    title: "Narração",
    desc: "Gera a voz em português com ritmo natural.",
    log: "Sintetizando narração em pt-BR…",
    Icon: Mic,
  },
  {
    title: "Legendas",
    desc: "Sincroniza legendas com a narração, palavra por palavra.",
    log: "Sincronizando legendas…",
    Icon: Type,
  },
  {
    title: "Storyboard",
    desc: "Organiza cada cena com as imagens do produto.",
    log: "Montando storyboard das cenas…",
    Icon: Clapperboard,
  },
  {
    title: "Vídeo",
    desc: "Renderiza cortes, transições e trilha sonora.",
    log: "Renderizando vídeo final…",
    Icon: Film,
  },
  {
    title: "Thumbnail",
    desc: "Cria a capa com maior taxa de clique prevista.",
    log: "Gerando variações de thumbnail…",
    Icon: ImageIcon,
  },
  {
    title: "Agendamento",
    desc: "Publica no horário de pico do seu público.",
    log: "Agendando publicação…",
    Icon: CalendarClock,
  },
];

// Steps 3-8 (Narração em diante) não têm uma API real plugada aqui
// (síntese de voz, renderização de vídeo, etc.), então permanecem uma
// simulação cronometrada. Steps 1-2 chamam /api/analyze de verdade.
const SIMULATED_DURATIONS = [450, null, 650, 550, 700, 950, 600, 500, 700];

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function deriveTitle(rawUrl) {
  try {
    const clean = rawUrl.split("?")[0].split("#")[0];
    const parts = clean.split("/").filter(Boolean);
    const last = parts[parts.length - 1] || "";
    const words = last
      .replace(/\.(html?|php|aspx?)$/i, "")
      .replace(/[-_]+/g, " ")
      .trim();
    if (!words || /^(www\.)?[a-z0-9.]+$/i.test(words)) return "Produto sem título";
    return words.replace(/\b\w/g, (c) => c.toUpperCase());
  } catch {
    return "Produto sem título";
  }
}

// Usado apenas se a chamada a /api/analyze falhar completamente
// (ex: sem rede). O mesmo formato é gerado no servidor em api/analyze.js.
function fallbackAnalysis(rawUrl) {
  const title = deriveTitle(rawUrl);
  return {
    title,
    price: "não encontrado",
    audience: "compradores online",
    benefits: ["Qualidade percebida", "Boa relação custo-benefício", "Entrega rápida"],
    hook: `Você já viu ${title}?`,
    body: "Um produto pensado para o dia a dia, com boa avaliação de quem já comprou.",
    cta: "Toque no link e confira agora.",
    thumbnailHeadline: title,
    narrationTone: "confiante e direto",
  };
}

async function analyzeProduct(targetUrl) {
  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: targetUrl }),
    });
    if (!res.ok) throw new Error(`Falha na API: ${res.status}`);
    const data = await res.json();
    return { result: data.result, usedFallback: Boolean(data.usedFallback) };
  } catch (err) {
    console.error("Falha ao chamar /api/analyze:", err);
    return { result: fallbackAnalysis(targetUrl), usedFallback: true };
  }
}

function nextSlot() {
  const now = new Date();
  const candidates = [
    [12, 0],
    [19, 30],
  ];
  for (const [h, m] of candidates) {
    const slot = new Date(now);
    slot.setHours(h, m, 0, 0);
    if (slot > now) {
      return `Hoje, ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }
  }
  return "Amanhã, 12:00";
}

export default function App() {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("idle"); // idle | running | done
  const [activeIndex, setActiveIndex] = useState(0);
  const [shake, setShake] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [usedFallback, setUsedFallback] = useState(false);
  const scrollerRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  function focusStep(i) {
    setActiveIndex(i);
    requestAnimationFrame(() => {
      document.getElementById(`step-${i}`)?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        inline: "center",
        block: "nearest",
      });
    });
  }

  async function runPipeline(targetUrl) {
    setStatus("running");
    setAnalysis(null);
    setUsedFallback(false);

    focusStep(0);
    await wait(SIMULATED_DURATIONS[0]);

    focusStep(1);
    const { result, usedFallback: fellBack } = await analyzeProduct(targetUrl);
    setAnalysis(result);
    setUsedFallback(fellBack);

    for (let i = 2; i < STEPS.length; i++) {
      focusStep(i);
      await wait(SIMULATED_DURATIONS[i]);
    }

    setActiveIndex(STEPS.length);
    setStatus("done");
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (status === "running") return;
    if (status === "done") {
      setStatus("idle");
      setActiveIndex(0);
      setUrl("");
      setAnalysis(null);
      return;
    }
    if (!url.trim()) {
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }
    runPipeline(url.trim());
  }

  const currentLog =
    status === "running"
      ? STEPS[activeIndex]?.log
      : status === "done"
      ? "Vídeo pronto para publicação."
      : "Aguardando o link do produto.";

  return (
    <div className="ff-body min-h-screen bg-neutral-950 text-neutral-100">
      <div className="mx-auto max-w-6xl px-6 sm:px-8">
        {/* Top bar */}
        <header className="flex items-center justify-between py-6">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
            <span className="ff-mono text-xs tracking-widest text-neutral-400">TAKE</span>
          </div>
          <span className="ff-mono text-[11px] text-neutral-600">v1 · beta</span>
        </header>

        {/* Hero */}
        <section className="pt-10 pb-16 sm:pt-16 sm:pb-24">
          <div className="mb-5 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            <span className="ff-mono text-xs tracking-widest text-amber-400/90 uppercase">
              Produção automatizada de vídeo
            </span>
          </div>

          <h1 className="ff-display max-w-3xl text-4xl leading-[1.08] font-semibold sm:text-6xl sm:leading-[1.05]">
            Do link do produto
            <br />
            <span className="text-violet-400">ao vídeo agendado.</span>
          </h1>

          <p className="mt-6 max-w-xl text-base text-neutral-400 sm:text-lg">
            Cole a URL de qualquer produto. A IA pesquisa na web, escreve o roteiro,
            narra, monta o storyboard, gera a thumbnail e prepara o agendamento — sem
            editor de vídeo.
          </p>

          <form onSubmit={handleSubmit} className={`mt-8 flex flex-col gap-3 sm:flex-row ${shake ? "shake" : ""}`}>
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
              <input
                type="text"
                value={url}
                onChange={(ev) => setUrl(ev.target.value)}
                disabled={status !== "idle"}
                placeholder="https://sualoja.com/produto"
                className="ff-mono w-full rounded-xl border border-neutral-800 bg-neutral-900 py-4 pl-11 pr-4 text-sm text-neutral-100 placeholder-neutral-600 outline-none transition-colors focus-visible:border-amber-400/60 focus-visible:ring-2 focus-visible:ring-amber-400/30 disabled:opacity-60"
              />
            </div>
            <button
              type="submit"
              disabled={status === "running"}
              className="ff-body inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-4 text-sm font-semibold text-neutral-950 transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {status === "running" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Gerando…
                </>
              ) : status === "done" ? (
                <>Gerar outro vídeo</>
              ) : (
                <>
                  <Play className="h-4 w-4" /> Gerar vídeo
                </>
              )}
            </button>
          </form>

          <p className="mt-4 text-xs text-neutral-600">
            Funciona com Shopify, Amazon, Mercado Livre e qualquer loja própria.
          </p>
        </section>

        {/* Pipeline */}
        <section className="pb-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <span className="ff-mono text-xs tracking-widest text-neutral-500 uppercase">
                09 etapas
              </span>
              <h2 className="ff-display mt-2 text-2xl font-medium sm:text-3xl">
                O pipeline
              </h2>
            </div>
            <p className="hidden max-w-xs text-right text-sm text-neutral-500 sm:block">
              Cada etapa entrega o material para a próxima — do link ao vídeo pronto.
            </p>
          </div>

          <p className="mb-3 text-xs text-neutral-600 sm:hidden">
            Arraste para ver todas as etapas →
          </p>

          <div
            className="h-2 rounded-t-md"
            style={{
              backgroundImage:
                "radial-gradient(circle, rgba(255,255,255,0.10) 1.5px, transparent 1.5px)",
              backgroundSize: "18px 100%",
              backgroundRepeat: "repeat-x",
              backgroundPosition: "center",
            }}
          />

          <div
            ref={scrollerRef}
            className="no-scrollbar flex gap-4 overflow-x-auto border-y border-neutral-800 bg-neutral-900/40 px-2 py-5 sm:gap-6 sm:px-3"
            style={{ scrollSnapType: "x mandatory" }}
          >
            {STEPS.map((step, i) => {
              const isDone = i < activeIndex;
              const isActive = i === activeIndex && status === "running";
              const { Icon } = step;
              return (
                <div key={step.title} className="flex items-stretch">
                  <div
                    id={`step-${i}`}
                    style={{ scrollSnapAlign: "center" }}
                    className={`flex w-60 flex-shrink-0 flex-col gap-3 rounded-xl border p-5 transition-colors duration-300 sm:w-64 ${
                      isActive
                        ? "border-amber-400/60 bg-amber-400/5"
                        : isDone
                        ? "border-violet-400/40 bg-violet-400/5"
                        : "border-neutral-800 bg-neutral-900/60"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="ff-mono text-xs text-neutral-500">
                        00:{String(i + 1).padStart(2, "0")}
                      </span>
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                          isActive
                            ? "border-amber-400 text-amber-400"
                            : isDone
                            ? "border-violet-400 text-violet-400"
                            : "border-neutral-700 text-neutral-500"
                        }`}
                      >
                        {isDone ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Icon className={`h-4 w-4 ${isActive ? "animate-pulse" : ""}`} />
                        )}
                      </div>
                    </div>
                    <h3 className="ff-body text-sm font-semibold text-neutral-100">
                      {step.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-neutral-500">{step.desc}</p>
                    {isActive && (
                      <span className="ff-mono text-[11px] text-amber-400">
                        {i === 1 ? "pesquisando na web…" : "processando…"}
                      </span>
                    )}
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className="flex items-center px-1 text-neutral-700">
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div
            className="h-2 rounded-b-md"
            style={{
              backgroundImage:
                "radial-gradient(circle, rgba(255,255,255,0.10) 1.5px, transparent 1.5px)",
              backgroundSize: "18px 100%",
              backgroundRepeat: "repeat-x",
              backgroundPosition: "center",
            }}
          />

          <div className="mt-4 flex items-center gap-2 ff-mono text-xs text-neutral-500">
            <span className={status === "running" ? "text-amber-400" : "text-neutral-600"}>
              &gt;
            </span>
            <span>{currentLog}</span>
          </div>
        </section>

        {/* Output panel */}
        {status === "done" && analysis && (
          <section className="pb-20">
            {usedFallback && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-400/5 px-4 py-3 text-xs text-amber-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <span>
                  Não foi possível pesquisar esse link na web agora — o roteiro abaixo é um
                  exemplo genérico baseado no nome do produto na URL.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-8 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 sm:p-8 md:grid-cols-2">
              <div>
                <div className="relative aspect-video overflow-hidden rounded-xl border border-neutral-800 bg-gradient-to-br from-amber-500/20 via-neutral-900 to-violet-600/20">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 backdrop-blur">
                      <Play className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <span className="ff-mono absolute right-3 top-3 rounded bg-black/50 px-2 py-1 text-[11px] text-neutral-200">
                    0:38
                  </span>
                  <span className="ff-mono absolute bottom-3 left-3 right-3 truncate text-xs uppercase tracking-wide text-neutral-200">
                    {analysis.thumbnailHeadline}
                  </span>
                  <div className="absolute bottom-0 left-0 h-1 w-2/3 bg-amber-400" />
                  <div className="absolute bottom-0 left-0 h-1 w-full bg-white/10" />
                </div>

                <div className="mt-4 rounded-xl border border-neutral-800 bg-neutral-950/60 p-4">
                  <span className="ff-mono text-xs uppercase tracking-widest text-neutral-500">
                    Roteiro gerado
                  </span>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-200">
                    <span className="text-amber-400">Gancho:</span> {analysis.hook}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-300">{analysis.body}</p>
                  <p className="mt-2 text-sm leading-relaxed text-violet-300">
                    <span className="text-violet-400">CTA:</span> {analysis.cta}
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-center">
                <h3 className="ff-display text-xl font-medium text-neutral-100">
                  {analysis.title}
                </h3>
                <p className="mt-1 text-sm text-neutral-500">
                  {analysis.price !== "não encontrado" ? analysis.price : "Preço não encontrado"} ·{" "}
                  {analysis.audience}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {analysis.benefits.map((b) => (
                    <span
                      key={b}
                      className="rounded-full border border-neutral-700 px-3 py-1 text-xs text-neutral-300"
                    >
                      {b}
                    </span>
                  ))}
                </div>

                <div className="mt-4 divide-y divide-neutral-800">
                  <div className="flex items-center justify-between py-3">
                    <span className="ff-mono text-xs uppercase text-neutral-500">Narração</span>
                    <span className="text-sm text-neutral-200">pt-BR · {analysis.narrationTone}</span>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <span className="ff-mono text-xs uppercase text-neutral-500">Formato</span>
                    <span className="text-sm text-neutral-200">9:16 · Reels, TikTok e Shorts</span>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <span className="ff-mono text-xs uppercase text-neutral-500">Agendamento</span>
                    <span className="text-sm text-neutral-200">{nextSlot()} · horário de pico</span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button className="inline-flex items-center gap-2 rounded-lg bg-violet-500 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-violet-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950">
                    <Download className="h-4 w-4" /> Baixar vídeo
                  </button>
                  <button className="inline-flex items-center gap-2 rounded-lg border border-neutral-700 px-4 py-2.5 text-sm font-medium text-neutral-300 transition-colors hover:border-neutral-500 hover:text-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950">
                    Ajustar roteiro
                  </button>
                </div>
              </div>
            </div>
            <p className="mt-4 text-xs text-neutral-600">
              Análise e roteiro pesquisados e escritos por IA em tempo real. Narração,
              storyboard, renderização e thumbnail final continuam ilustrativos nesta
              demonstração — não há voz, vídeo ou imagem real gerados.
            </p>
          </section>
        )}

        <footer className="border-t border-neutral-900 py-8 text-center">
          <span className="ff-mono text-xs tracking-widest text-neutral-700">
            TAKE — PIPELINE DE VÍDEO COM IA
          </span>
        </footer>
      </div>
    </div>
  );
}
