// Função serverless (Vercel). Roda no servidor, nunca no navegador,
// então a ANTHROPIC_API_KEY fica fora do alcance de quem visita o site.
//
// Configure a variável de ambiente ANTHROPIC_API_KEY:
//  - local: arquivo .env.local (veja .env.example) + `vercel dev`
//  - produção: Project Settings -> Environment Variables no painel da Vercel

const MODEL = "claude-sonnet-5";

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

function normalize(parsed, rawUrl) {
  const fb = fallbackAnalysis(rawUrl);
  return {
    title: String(parsed.title || fb.title).slice(0, 80),
    price: String(parsed.price || fb.price).slice(0, 40),
    audience: String(parsed.audience || fb.audience).slice(0, 80),
    benefits:
      Array.isArray(parsed.benefits) && parsed.benefits.length
        ? parsed.benefits.slice(0, 3).map((b) => String(b).slice(0, 60))
        : fb.benefits,
    hook: String(parsed.hook || fb.hook).slice(0, 140),
    body: String(parsed.body || fb.body).slice(0, 280),
    cta: String(parsed.cta || fb.cta).slice(0, 80),
    thumbnailHeadline: String(parsed.thumbnailHeadline || fb.thumbnailHeadline).slice(0, 60),
    narrationTone: String(parsed.narrationTone || fb.narrationTone).slice(0, 60),
  };
}

function buildPrompt(url) {
  return `Pesquise na web informações reais sobre o produto vendido nesta página: ${url}
Se não conseguir acessar a página exata, baseie-se no nome do produto na URL e em resultados de busca relacionados a ele.
Responda APENAS com um objeto JSON válido, sem markdown, sem crases, sem texto antes ou depois, exatamente neste formato:
{"title":"","price":"","audience":"","benefits":["","",""],"hook":"","body":"","cta":"","thumbnailHeadline":"","narrationTone":""}
Regras: todos os textos em português do Brasil, curtos e diretos, sem aspas dentro dos valores. "price" pode ser "não encontrado". "hook" é a primeira frase do roteiro (máx. 15 palavras). "body" resume os benefícios em até 3 frases curtas, com suas próprias palavras. "cta" é uma chamada para ação curta. "thumbnailHeadline" tem no máximo 6 palavras. "narrationTone" descreve o tom de voz em 3-4 palavras.`;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Método não permitido. Use POST." });
    return;
  }

  const { url } = req.body || {};
  if (!url || typeof url !== "string") {
    res.status(400).json({ error: "Informe um campo 'url' válido." });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    // Sem chave configurada: devolve o roteiro de exemplo em vez de derrubar a rota.
    res.status(200).json({ result: fallbackAnalysis(url), usedFallback: true });
    return;
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1000,
        messages: [{ role: "user", content: buildPrompt(url) }],
        tools: [{ type: "web_search_20250305", name: "web_search" }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Anthropic API respondeu ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const textBlocks = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n");
    const match = textBlocks.match(/\{[\s\S]*\}/);
    const jsonStr = match ? match[0] : textBlocks;
    const parsed = JSON.parse(jsonStr);

    res.status(200).json({ result: normalize(parsed, url), usedFallback: false });
  } catch (err) {
    console.error("Falha ao analisar produto:", err);
    res.status(200).json({ result: fallbackAnalysis(url), usedFallback: true });
  }
}
