# Pipeline de vídeo com IA

Landing page + fluxo interativo: cole a URL de um produto, a IA pesquisa
na web e escreve um roteiro real (via API da Anthropic); as demais etapas
(narração, storyboard, renderização, thumbnail final) são simuladas — não
existe, hoje, uma API pública de síntese de vídeo plugada aqui.

## Estrutura

```
├── api/analyze.js      # função serverless: guarda a ANTHROPIC_API_KEY e chama a API
├── src/App.jsx          # componente principal
├── src/main.jsx         # ponto de entrada
├── src/index.css        # Tailwind + fontes + animações
└── index.html
```

## 1. Pré-requisitos

- Node.js 18 ou mais recente
- Uma chave de API da Anthropic, gerada em https://console.anthropic.com
- Conta na Vercel (gratuita) para publicar

## 2. Instalar

```bash
npm install
```

## 3. Configurar a chave localmente

```bash
cp .env.example .env.local
# edite .env.local e cole sua ANTHROPIC_API_KEY
```

## 4. Rodar localmente

O comando `npm run dev` sobe só o front-end (Vite) — ótimo para mexer em
layout, mas a rota `/api/analyze` não existe nesse modo, então o botão
"Gerar vídeo" vai sempre cair no roteiro de exemplo.

Para testar o fluxo completo, use a CLI da Vercel, que emula as funções
serverless localmente:

```bash
npm install -g vercel
vercel login
vercel dev
```

## 5. Publicar na Vercel

**Opção A — pela CLI**

```bash
vercel        # cria um deploy de preview e guia a configuração inicial
vercel --prod # publica em produção depois de revisar
```

**Opção B — pelo GitHub**

1. Suba este projeto para um repositório no GitHub.
2. Em https://vercel.com/new, importe o repositório (a Vercel detecta Vite
   automaticamente, não precisa configurar nada).
3. Antes do primeiro deploy de produção, adicione a variável de ambiente:
   **Project Settings → Environment Variables**
   `ANTHROPIC_API_KEY` = sua chave

Depois do deploy, o site fica em algo como `seu-projeto.vercel.app`.

## Notas

- O modelo usado em `api/analyze.js` é `claude-sonnet-5`. Para reduzir custo,
  pode trocar por um modelo mais leve — confira os modelos disponíveis em
  https://docs.claude.com.
- Se a pesquisa na web falhar ou a chave não estiver configurada, a rota
  devolve um roteiro de exemplo (`usedFallback: true`) em vez de quebrar a
  página — o aviso amarelo aparece automaticamente na interface.
