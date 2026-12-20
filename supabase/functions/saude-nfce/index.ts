// saude-nfce — Saúde Repositório (dentro do projeto gerenciador-casa).
//
// Recebe a nota fiscal (NFC-e) da farmácia mandada pelo atalho do iPhone "Enviar ao Saúde".
// A Sefaz bloqueia servidores de nuvem: quem abre a página da nota é o celular.
// O atalho escaneia o QR, baixa a página no próprio iPhone e manda para cá:
//   POST { k: chave pessoal, u: link da nota, t: texto da página }
// → tira o CPF, grava a nota em saude_notas (origem "qr", leitura "lendo"), responde na
//   hora e lê com o Claude em segundo plano (mesma leitura de nota do saude-documento).
//   O texto da nota fica em saude-inbox como .txt; o "pendentes" do saude-documento
//   manda ao Drive (ou apaga, para quem não usa o Drive).
// Sem login (vem do atalho): a chave em saude_chaves identifica a pessoa.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ANTHROPIC_KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const MODELO = Deno.env.get("SAUDE_MODELO") || "claude-sonnet-5-5";
const INBOX = "saude-inbox";
const MAX_TEXTO = 40_000;
const POR_HORA = 20;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
const erroMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));
const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown) => {
  if (typeof v === "number") return Number.isFinite(v) ? Math.round(v * 100) / 100 : null;
  let t = String(v ?? "").replace(/[^0-9.,-]/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  const n = parseFloat(t);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
};

/** Tira CPF e nome do consumidor antes de guardar e de mandar para a IA. */
function semConsumidor(t: string): string {
  return t
    .replace(/CPF\s*:?\s*[\d.\-/*]{11,18}/gi, "CPF: (omitido)")
    .replace(/(Consumidor[\s\S]{0,40}?Nome\s*:?)[^\n]*/i, "$1 (omitido)");
}
/** Link de NFC-e de qualquer Sefaz (só esses ficam guardados). */
function sefaz(u: string): boolean {
  try {
    const h = new URL(u.replace(/\|/g, "%7C")).hostname;
    return /(^|\.)fazenda\.[a-z]{2}\.gov\.br$/i.test(h) || /(^|\.)sefaz\.[a-z]{2}\.gov\.br$/i.test(h) || /(^|\.)sef\.sc\.gov\.br$/i.test(h);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Leitura com o Claude (mesma instrução de nota do saude-documento, via ferramenta)

const INSTRUCAO = `Você lê notas fiscais e cupons de farmácia brasileiros (aqui, o texto da página oficial da NFC-e), para o arquivo pessoal de saúde do cliente.
Os campos (exemplo de formato):
{"farmacia":"","cnpj":"","data":"AAAA-MM-DD","valor_total":0,"itens":[{"nome":"","qtd":1,"valor":0}]}
Regras:
- farmacia: nome fantasia da farmácia (ex.: "Drogasil", "Droga Raia", "Pague Menos"); se não houver, a razão social.
- cnpj: CNPJ do emitente, com pontuação.
- data: data da emissão, formato AAAA-MM-DD.
- valor_total: valor total pago, número com ponto decimal (ex.: 154.90).
- itens: cada produto comprado; nome curto e legível (ex.: "Losartana 50 mg 30 comp."); qtd = quantidade; valor = valor total do item já com desconto.
- Deixe "", 0 ou [] o que não conseguir ler com segurança. Não invente nada.
- Responda chamando a ferramenta registrar_nota.`;

const FERRAMENTA = {
  name: "registrar_nota",
  description: "Registra os dados lidos da nota da farmácia.",
  input_schema: {
    type: "object",
    properties: {
      farmacia: { type: "string" }, cnpj: { type: "string" }, data: { type: "string", description: "AAAA-MM-DD" },
      valor_total: { type: "number" },
      itens: { type: "array", items: { type: "object", properties: { nome: { type: "string" }, qtd: { type: "number" }, valor: { type: "number" } }, required: ["nome", "valor"] } },
    },
    required: ["farmacia", "valor_total", "itens"],
  },
};

type Lido = { farmacia?: string; cnpj?: string; data?: string; valor_total?: unknown; itens?: Array<Record<string, unknown>> };

async function perguntar(texto: string): Promise<Lido> {
  if (!ANTHROPIC_KEY) throw new Error("ANTHROPIC_API_KEY ausente");
  const conteudo = [{ type: "text", text: "Texto da página oficial da nota fiscal da farmácia (NFC-e), lida pelo QR code:\n\n" + texto + "\n\nLeia esta nota." }];
  let ultimoErro = "";
  for (let tentativa = 1; tentativa <= 2; tentativa++) {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": ANTHROPIC_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: MODELO, max_tokens: 16000, system: INSTRUCAO,
        tools: [FERRAMENTA], tool_choice: { type: "auto" },
        messages: [{ role: "user", content: conteudo }],
      }),
    });
    const txt = await r.text();
    if (!r.ok) { ultimoErro = `claude ${r.status}: ${txt.slice(0, 300)}`; if (r.status >= 500 || r.status === 429) continue; break; }
    const resp = JSON.parse(txt);
    const uso = (resp.content ?? []).find((c: { type: string }) => c.type === "tool_use");
    if (uso?.input && Array.isArray(uso.input.itens)) return uso.input as Lido;
    const t = (resp.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
    const ini = t.indexOf("{"), fim = t.lastIndexOf("}");
    if (ini >= 0 && fim > ini) { try { const j = JSON.parse(t.slice(ini, fim + 1)); if (Array.isArray(j.itens)) return j as Lido; } catch { /* tenta de novo */ } }
    ultimoErro = `sem tool_use (stop ${resp.stop_reason})`;
  }
  throw new Error(ultimoErro || "leitura falhou");
}

// ---------------------------------------------------------------------------

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método não permitido" }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const k = s(body?.k);
    const u = typeof body?.u === "string" ? body.u.slice(0, 2000) : "";
    const t = typeof body?.t === "string" ? semConsumidor(body.t).slice(0, MAX_TEXTO) : "";
    if (!/^[A-Za-z0-9_-]{24,64}$/.test(k)) return json({ ok: false, error: "Chave inválida" }, 401);
    if (t.length < 50) return json({ ok: false, error: "Nota vazia" }, 400);

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: dono } = await admin.from("saude_chaves").select("user_id").eq("key", k).maybeSingle();
    if (!dono?.user_id) return json({ ok: false, error: "Chave inválida" }, 401);
    const userId = dono.user_id as string;

    const umaHora = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await admin.from("saude_notas").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("origem", "qr").gte("created_at", umaHora);
    if ((count ?? 0) >= POR_HORA) return json({ ok: false, error: "Muitas notas na última hora" }, 429);

    // Mesma nota mandada duas vezes (link igual, ainda não confirmada): devolve a que já existe.
    const link = sefaz(u) ? u : null;
    if (link) {
      const { data: igual } = await admin.from("saude_notas").select("id,valor_total,farmacia").eq("user_id", userId).eq("qr_link", link).maybeSingle();
      if (igual) return json({ ok: true, repetida: true, id: igual.id, status: "Esta nota já está no Saúde." });
    }

    console.log(`[saude-nfce] user=${userId} sefaz=${!!link} texto=${t.length}`);
    const id = crypto.randomUUID();
    const hoje = new Date().toISOString().slice(0, 10);
    // O texto da nota vira o "original" (vai para o Drive como .txt quando a nota é salva).
    const original_path = `${userId}/${id}.txt`;
    const cabecalho = link ? `Nota fiscal lida pelo QR code em ${new Date().toISOString()}\n${link}\n\n` : "";
    const up = await admin.storage.from(INBOX).upload(original_path, new Blob([cabecalho + t], { type: "text/plain" }), { contentType: "text/plain; charset=utf-8" });
    if (up.error) throw up.error;

    // Grava a nota já ("lendo") e responde na hora: o atalho termina em ~1 s e volta ao app,
    // que mostra "Lendo a nota…" na lista enquanto o Claude lê em segundo plano.
    const ins = await admin.from("saude_notas").insert({
      id, user_id: userId, origem: "qr", qr_link: link,
      original_path, arquivo_tipo: "txt", arquivo_mime: "text/plain", leitura: "lendo",
    });
    if (ins.error) { await admin.storage.from(INBOX).remove([original_path]); throw ins.error; }

    const lerDepois = async () => {
      try {
        const l = await perguntar(t);
        const itens = (Array.isArray(l.itens) ? l.itens : []).map((i) => ({ nome: s(i?.nome), qtd: num(i?.qtd) ?? 1, valor: num(i?.valor) })).filter((i) => i.nome);
        let valor_total = num(l.valor_total);
        if (!valor_total && itens.length) valor_total = Math.round(itens.reduce((a, i) => a + (i.valor || 0), 0) * 100) / 100;
        if (!itens.length && !valor_total) throw new Error("não parece uma nota");
        await admin.from("saude_notas").update({
          farmacia: s(l.farmacia), cnpj: s(l.cnpj),
          data: /^\d{4}-\d{2}-\d{2}$/.test(s(l.data)) ? s(l.data) : hoje,
          valor_total: valor_total || null, itens, leitura: "pronto",
        }).eq("id", id);
      } catch (e) {
        console.error("saude-nfce ler:", erroMsg(e));
        await admin.from("saude_notas").update({ leitura: "erro" }).eq("id", id);
      }
    };
    // deno-lint-ignore no-explicit-any
    const rt = (globalThis as any).EdgeRuntime;
    if (rt?.waitUntil) rt.waitUntil(lerDepois()); else await lerDepois();
    return json({ ok: true, id, status: "Nota recebida. Abra o Saúde." });
  } catch (e) {
    console.error("saude-nfce:", erroMsg(e));
    return json({ ok: false, error: "Erro interno" }, 500);
  }
});
