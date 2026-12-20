// saude-documento — Saúde Repositório (dentro do projeto gerenciador-casa).
//
// Ações (POST JSON, com o JWT do dono no Authorization):
//   { action: "ler",   id }   → lê a foto/PDF com o Claude e preenche o documento
//   { action: "drive", id }   → manda o original para o Google Drive e limpa a caixa de entrada
//   { action: "anexo", id }   → lê valor/data da nota fiscal / comprovante e manda ao Drive (id = saude_anexos.id)
//   { action: "ler_remedio", path } → lê a foto da embalagem (saude-inbox/<user>/rm-*.jpg) e devolve nome/dose
//   { action: "remedio_drive", id } → manda a foto da embalagem ao Drive (id = saude_remedios.id)
//   { action: "ler_nota", id }  → lê a nota fiscal da farmácia (id = saude_notas.id)
//   { action: "nota_drive", id } → manda a nota da farmácia ao Drive
//   { action: "pendentes" }   → reenvia ao Drive o que ficou para trás
//   { action: "fitmass_email" } → compara o FitMass mais recente com o anterior e manda o e-mail (uma vez por medição)
//
// Arquivos: bucket privado `saude-inbox/<user>/<id>.<ext>` (original) e
// `saude-inbox/<user>/<id>-ler.jpg` (versão para leitura, só de fotos).
// Drive: "Saúde Repositório/<Receitas|Pedidos|Exames>/AAAA-MM-DD Tipo Nome id8.ext".

import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const ANTHROPIC_KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const RESEND_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const APP_URL = "https://saude.evoque.global";
const MODELO = Deno.env.get("SAUDE_MODELO") || "claude-sonnet-5-5";
const DONO = (Deno.env.get("SAUDE_DONO_EMAIL") ?? "fausto.moreira@gmail.com").trim().toLowerCase();
// Contas com acesso. Só o dono usa o Google Drive; as outras guardam só a miniatura
// (o original fica no aparelho da pessoa e é apagado daqui depois da leitura).
const CONTAS = new Set([DONO, ...(Deno.env.get("SAUDE_OUTRAS_CONTAS") ?? "guimaga@gmail.com").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean)]);
const DRIVE_CLIENT_ID = Deno.env.get("GOOGLE_DRIVE_CLIENT_ID") ?? "";
const DRIVE_CLIENT_SECRET = Deno.env.get("GOOGLE_DRIVE_CLIENT_SECRET") ?? "";
const DRIVE_REFRESH_TOKEN = Deno.env.get("GOOGLE_DRIVE_REFRESH_TOKEN") ?? "";
const INBOX = "saude-inbox";
const PASTA_RAIZ = "Saúde Repositório";
const SUBPASTA: Record<string, string> = { receita: "Receitas", pedido: "Pedidos de exame", exame: "Exames" };
const TIPO_NOME: Record<string, string> = { receita: "Receita", pedido: "Pedido", exame: "Exame" };
const FOLDER_MIME = "application/vnd.google-apps.folder";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
const erroMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));

// ---------------------------------------------------------------------------
// Leitura com o Claude

const INSTRUCAO = `Você lê documentos médicos brasileiros (foto ou PDF) do próprio paciente, para o arquivo pessoal de saúde dele.
Responda SOMENTE com um objeto JSON, sem texto antes ou depois, neste formato:
{"categoria":"receita"|"pedido"|"exame","medico":"","crm":"","especialidade":"","data":"AAAA-MM-DD","remedios":[{"nome":"","dose":"","horario":""}],"pedidos":[""],"exame":{"nome":"","local":"","tipo":"lab"|"img"|"fitmass"}}
Regras:
- categoria: "receita" = receita ou prescrição de remédios; "pedido" = pedido ou solicitação de exames; "exame" = resultado de exame, laudo de imagem ou documento de hospital.
- medico: nome do médico como está escrito, com "Dr." ou "Dra." se houver.
- crm: número do CRM com a UF, no formato "SP 123456".
- especialidade: só se estiver escrita no documento (cabeçalho, carimbo, RQE). Escreva como nome do especialista, curto: "Cardiologista", "Oftalmologista", "Dermatologista", "Clínico geral", "Ortopedista". Não deduza pelos remédios ou exames.
- data: data de emissão (para resultado de exame, a data da coleta ou do laudo), formato AAAA-MM-DD.
- remedios: só para receita. nome do remédio com a concentração (ex.: "Dipirona 1 g"); dose = quantidade por vez (ex.: "1 comprimido"); horario = posologia curta (ex.: "12 em 12 h", "Antes de dormir", "Se tiver dor").
- pedidos: nomes curtos dos exames pedidos.
- exame: só para resultado. nome curto do exame; local = laboratório, clínica ou hospital; tipo "img" para raio-X, ultrassom, tomografia, ressonância, ecocardiograma, endoscopia e similares; tipo "fitmass" para avaliação de composição corporal / bioimpedância (FitMass, InBody e similares: massa muscular, massa de gordura, % de gordura); senão "lab".
- Deixe "" ou [] o que não conseguir ler com segurança. Não invente nada.`;

type Lido = {
  categoria?: string; medico?: string; crm?: string; especialidade?: string; data?: string;
  remedios?: Array<{ nome?: string; dose?: string; horario?: string }>;
  pedidos?: string[]; exame?: { nome?: string; local?: string; tipo?: string };
  local?: string; medidas?: Array<{ chave?: string; nome?: string; valor?: unknown; unidade?: string }>;
};

// FitMass (bioimpedância): todas as medidas do relatório, com chaves padronizadas para comparar uma medição com a outra.
const INSTRUCAO_FITMASS = `Você lê o relatório de uma avaliação de composição corporal por bioimpedância (FitMass, InBody e similares) do próprio paciente, para o arquivo pessoal de saúde dele.
Responda SOMENTE com um objeto JSON, sem texto antes ou depois, neste formato:
{"data":"AAAA-MM-DD","local":"","medidas":[{"chave":"","nome":"","valor":0,"unidade":""}]}
Regras:
- data: data da avaliação. local: academia, clínica ou laboratório, se estiver escrito.
- medidas: TODAS as medidas numéricas do paciente que aparecem no relatório, inclusive as por segmento (braços, pernas, tronco). Não inclua faixas de referência, metas, ideais nem dados de avaliações anteriores.
- chave: use exatamente estas para as principais, quando existirem: peso, altura, imc, massa_muscular (massa muscular esquelética), massa_gordura, percentual_gordura, massa_magra (massa livre de gordura), agua_corporal, gordura_visceral, taxa_metabolica_basal, massa_ossea, proteina, minerais, relacao_cintura_quadril, idade_metabolica, pontuacao. Para as demais, crie uma chave curta em minúsculas, sem acento, com _ (ex.: "musculo_braco_direito", "gordura_tronco").
- nome: nome curto em português, como no relatório. valor: número (ponto como separador decimal). unidade: "kg", "%", "kcal", "cm", "L", "nível", "anos", "pontos" ou "".
- Não invente nada: só o que estiver escrito.`;

function b64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function lerComClaude(bytes: Uint8Array, mime: string, sistema: string = INSTRUCAO, maxTokens = 1500): Promise<Lido> {
  if (!ANTHROPIC_KEY) throw new Error("ANTHROPIC_API_KEY ausente");
  const bloco = mime === "application/pdf"
    ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: b64(bytes) } }
    : { type: "image", source: { type: "base64", media_type: mime, data: b64(bytes) } };
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": ANTHROPIC_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: MODELO,
      max_tokens: maxTokens,
      system: sistema,
      messages: [{ role: "user", content: [bloco, { type: "text", text: "Leia este documento e responda só com o JSON." }] }],
    }),
  });
  const txt = await r.text();
  if (!r.ok) throw new Error(`claude ${r.status}: ${txt.slice(0, 300)}`);
  const resp = JSON.parse(txt);
  const texto = (resp.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  const ini = texto.indexOf("{"), fim = texto.lastIndexOf("}");
  if (ini < 0 || fim <= ini) throw new Error("resposta sem JSON");
  return JSON.parse(texto.slice(ini, fim + 1));
}

const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown) => {
  let t = String(v ?? "").replace(/[^0-9.,-]/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  const n = typeof v === "number" ? v : parseFloat(t);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
};

const INSTRUCAO_REMEDIO = `Você lê a foto da embalagem (caixa, frasco ou cartela) de um remédio brasileiro, para a lista pessoal de remédios do paciente.
Responda SOMENTE com um objeto JSON, sem texto antes ou depois, neste formato:
{"nome":"","principio":"","dose":""}
Regras:
- nome: nome comercial como está na embalagem (ex.: "Aradois"). Se for genérico, o nome do princípio ativo (ex.: "Losartana potássica").
- principio: princípio(s) ativo(s), em minúsculas (ex.: "losartana potássica"). "" se for igual ao nome.
- dose: concentração e forma, curto (ex.: "50 mg · comprimido", "500 mg/5 mL · suspensão", "20 mg · cápsula").
- Deixe "" o que não conseguir ler com segurança. Não invente nada.`;

async function lerRemedio(admin: SupabaseClient, userId: string, caminho: string) {
  if (!caminho.startsWith(`${userId}/rm-`) || caminho.includes("..")) return json({ error: "caminho inválido" }, 400);
  if (!ANTHROPIC_KEY) return json({ ok: false, error: "sem chave" }, 200);
  const { data: blob, error } = await admin.storage.from(INBOX).download(caminho);
  if (error || !blob) return json({ ok: false, error: "Não consegui abrir a foto" }, 200);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": ANTHROPIC_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: MODELO, max_tokens: 400, system: INSTRUCAO_REMEDIO,
        messages: [{ role: "user", content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64(new Uint8Array(await blob.arrayBuffer())) } },
          { type: "text", text: "Leia esta embalagem e responda só com o JSON." }] }],
      }),
    });
    const txt = await r.text();
    if (!r.ok) throw new Error(`claude ${r.status}: ${txt.slice(0, 300)}`);
    const texto = (JSON.parse(txt).content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
    const ini = texto.indexOf("{"), fim = texto.lastIndexOf("}");
    if (ini < 0 || fim <= ini) throw new Error("resposta sem JSON");
    const l = JSON.parse(texto.slice(ini, fim + 1));
    const nome = s(l.nome), pr = s(l.principio);
    const nomeFinal = pr && nome && !nome.toLowerCase().includes(pr.toLowerCase()) ? `${nome} (${pr})` : (nome || pr);
    return json({ ok: true, remedio: { nome: nomeFinal, dose: s(l.dose) } });
  } catch (e) {
    console.error("saude-documento ler_remedio:", erroMsg(e));
    return json({ ok: false, error: "Não consegui ler a embalagem" }, 200);
  }
}

async function ler(admin: SupabaseClient, userId: string, id: string) {
  const { data: doc, error } = await admin.from("saude_documentos").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  if (error || !doc) return json({ error: "Documento não encontrado" }, 404);
  const caminho = doc.arquivo_tipo === "pdf" ? doc.original_path : (doc.leitura_path || doc.original_path);
  if (!caminho) return json({ error: "Arquivo não encontrado" }, 404);
  const { data: blob, error: dlErr } = await admin.storage.from(INBOX).download(caminho);
  if (dlErr || !blob) return json({ error: "Não consegui abrir o arquivo" }, 500);
  const mime = doc.arquivo_tipo === "pdf" ? "application/pdf" : (blob.type && blob.type.startsWith("image/") ? blob.type : "image/jpeg");

  let lido: Lido = {};
  let fit: Lido | null = null;
  try {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (doc.exame_tipo !== "fitmass") lido = await lerComClaude(bytes, mime);
    if (doc.exame_tipo === "fitmass" || s(lido.exame?.tipo) === "fitmass") fit = await lerComClaude(bytes, mime, INSTRUCAO_FITMASS, 6000);
  } catch (e) {
    console.error("saude-documento ler:", erroMsg(e));
    await admin.from("saude_documentos").update({ leitura: "erro" }).eq("id", id);
    return json({ ok: false, error: "Não consegui ler o documento" }, 200);
  }

  const categoria = ["receita", "pedido", "exame"].includes(s(lido.categoria)) ? s(lido.categoria) : doc.categoria;
  const data = /^\d{4}-\d{2}-\d{2}$/.test(s(lido.data)) ? s(lido.data) : null;
  const remedios = (Array.isArray(lido.remedios) ? lido.remedios : [])
    .filter((m) => s(m?.nome)).map((m) => ({ nome: s(m.nome), dose: s(m.dose), horario: s(m.horario) }));
  const pedidos = (Array.isArray(lido.pedidos) ? lido.pedidos : []).map(s).filter(Boolean);
  const ex = lido.exame ?? {};
  if (fit) {
    const medidas = (Array.isArray(fit.medidas) ? fit.medidas : [])
      .map((m) => ({ chave: s(m?.chave).toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 60), nome: s(m?.nome).slice(0, 80), valor: num(m?.valor), unidade: s(m?.unidade).slice(0, 12) }))
      .filter((m) => m.chave && m.nome && m.valor != null).slice(0, 80);
    const camposFit = {
      categoria: "exame", medico: "", crm: "", especialidade: "", remedios: [], pedidos: [],
      data: /^\d{4}-\d{2}-\d{2}$/.test(s(fit.data)) ? s(fit.data) : data,
      exame_nome: "FitMass", local: s(fit.local) || s(ex.local), exame_tipo: "fitmass", medidas, leitura: "pronto",
    };
    await admin.from("saude_documentos").update(camposFit).eq("id", id);
    if (doc.leitura_path) {
      await admin.storage.from(INBOX).remove([doc.leitura_path]);
      await admin.from("saude_documentos").update({ leitura_path: null }).eq("id", id);
    }
    return json({ ok: true, documento: camposFit });
  }
  const campos = {
    categoria,
    medico: s(lido.medico),
    crm: s(lido.crm),
    especialidade: categoria === "exame" ? "" : s(lido.especialidade),
    data,
    exame_nome: s(ex.nome),
    local: s(ex.local),
    exame_tipo: s(ex.tipo) === "img" ? "img" : "lab",
    remedios: categoria === "receita" ? remedios : [],
    pedidos: categoria === "pedido" ? pedidos : [],
    leitura: "pronto",
  };
  await admin.from("saude_documentos").update(campos).eq("id", id);
  if (doc.leitura_path) {
    await admin.storage.from(INBOX).remove([doc.leitura_path]);
    await admin.from("saude_documentos").update({ leitura_path: null }).eq("id", id);
  }
  return json({ ok: true, documento: { ...campos, remedios: categoria === "receita" ? remedios : [] } });
}

// ---------------------------------------------------------------------------
// FitMass: compara a medição mais recente com a anterior e manda o e-mail (uma vez por medição)

type Medida = { chave: string; nome: string; valor: number; unidade: string };
const FIT_ORDEM = ["peso", "massa_muscular", "massa_gordura", "percentual_gordura", "massa_magra", "gordura_visceral", "imc", "agua_corporal", "taxa_metabolica_basal", "idade_metabolica", "pontuacao"];
const FIT_SOBE_BOM = new Set(["massa_muscular", "massa_magra", "pontuacao", "taxa_metabolica_basal"]);
const FIT_DESCE_BOM = new Set(["massa_gordura", "percentual_gordura", "gordura_visceral", "idade_metabolica"]);
const esc = (v: unknown) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const nBr = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const dBr = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");
const diaDe = (d: { data?: string | null; created_at: string }) => d.data ?? String(d.created_at).slice(0, 10);

async function perguntarClaude(sistema: string, texto: string, maxTokens = 2000): Promise<string> {
  if (!ANTHROPIC_KEY) throw new Error("ANTHROPIC_API_KEY ausente");
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": ANTHROPIC_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: MODELO, max_tokens: maxTokens, system: sistema, messages: [{ role: "user", content: texto }] }),
  });
  const txt = await r.text();
  if (!r.ok) throw new Error(`claude ${r.status}: ${txt.slice(0, 300)}`);
  return (JSON.parse(txt).content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
}

const INSTRUCAO_FITMASS_ANALISE = `Você recebe as avaliações de composição corporal (bioimpedância FitMass) de uma pessoa, da mais antiga para a mais recente, e escreve para ela mesma uma comparação da mais recente com a anterior.
Responda SOMENTE com um objeto JSON, sem texto antes ou depois:
{"resumo":"","melhorou":[""],"atencao":[""],"sugestoes":[""]}
Regras:
- Português do Brasil, frases curtas e diretas, tratando a pessoa por "você". Sem alarmismo.
- resumo: 1 ou 2 frases com o principal que mudou (use os números).
- melhorou: o que evoluiu bem (até 4 itens, com os números). atencao: o que piorou ou merece cuidado (até 4 itens). Lista vazia se não houver.
- sugestoes: 3 a 5 coisas práticas para melhorar até a próxima medição (treino de força, proteína, sono, hidratação, constância da medição etc.), ligadas ao que os números mostram. Nada de remédios, suplementos com dose ou dietas restritivas.
- Diferenças muito pequenas (menos de 0,5 kg ou 0,5 ponto percentual) podem ser só variação da medição: diga isso em vez de tratar como mudança.
- Use só os números recebidos. Não invente medidas.`;

async function fitmassEmail(admin: SupabaseClient, userId: string, forcar = false): Promise<string> {
  const { data: docs } = await admin.from("saude_documentos").select("id, data, created_at, local, medidas, fitmass_email_em")
    .eq("user_id", userId).eq("confirmado", true).eq("categoria", "exame").eq("exame_tipo", "fitmass").eq("leitura", "pronto");
  const lista = (docs ?? []).filter((d) => Array.isArray(d.medidas) && d.medidas.length > 0)
    .sort((a, b) => diaDe(b).localeCompare(diaDe(a)) || String(b.created_at).localeCompare(String(a.created_at)));
  if (lista.length < 2) return "primeira";
  const [atual, anterior] = lista;
  if (atual.fitmass_email_em && !forcar) return "ja-enviado";
  if (!RESEND_KEY) return "sem-email";
  const { data: u } = await admin.auth.admin.getUserById(userId);
  const para = (u?.user?.email ?? "").toLowerCase();
  if (!para) return "sem-email";
  // Reserva o envio (duas chamadas ao mesmo tempo não mandam dois e-mails).
  if (!forcar) {
    const { data: res } = await admin.from("saude_documentos").update({ fitmass_email_em: new Date().toISOString() }).eq("id", atual.id).is("fitmass_email_em", null).select("id");
    if (!res?.length) return "ja-enviado";
  }
  try {
    const historico = lista.slice(0, 6).reverse().map((d) => ({ data: diaDe(d), medidas: (d.medidas as Medida[]).map((m) => ({ nome: m.nome, chave: m.chave, valor: m.valor, unidade: m.unidade })) }));
    let an: { resumo?: string; melhorou?: string[]; atencao?: string[]; sugestoes?: string[] } = {};
    const resp = await perguntarClaude(INSTRUCAO_FITMASS_ANALISE, JSON.stringify(historico));
    const ini = resp.indexOf("{"), fim = resp.lastIndexOf("}");
    if (ini >= 0 && fim > ini) an = JSON.parse(resp.slice(ini, fim + 1));
    const lst = (v: unknown) => (Array.isArray(v) ? v.map(s).filter(Boolean).slice(0, 6) : []);
    const analise = { resumo: s(an.resumo), melhorou: lst(an.melhorou), atencao: lst(an.atencao), sugestoes: lst(an.sugestoes), comparado_com: diaDe(anterior) };

    // Tabela feita com os números gravados (não pelo modelo).
    const antes = new Map((anterior.medidas as Medida[]).map((m) => [m.chave, m]));
    const ord = (k: string) => { const i = FIT_ORDEM.indexOf(k); return i < 0 ? 99 : i; };
    const linhas = (atual.medidas as Medida[]).filter((m) => antes.has(m.chave)).sort((a, b) => ord(a.chave) - ord(b.chave)).map((m) => {
      const a = antes.get(m.chave)!; const dif = Math.round((m.valor - a.valor) * 100) / 100;
      const bom = (dif > 0 && FIT_SOBE_BOM.has(m.chave)) || (dif < 0 && FIT_DESCE_BOM.has(m.chave));
      const ruim = (dif < 0 && FIT_SOBE_BOM.has(m.chave)) || (dif > 0 && FIT_DESCE_BOM.has(m.chave));
      const cor = dif === 0 ? "#4C5D6E" : bom ? "#1B7F4B" : ruim ? "#B42318" : "#4C5D6E";
      const un = m.unidade ? " " + esc(m.unidade) : "";
      return `<tr><td style="padding:8px 10px;border-bottom:1px solid #E6ECF2">${esc(m.nome)}</td><td style="padding:8px 10px;border-bottom:1px solid #E6ECF2;text-align:right;color:#4C5D6E">${nBr(a.valor)}${un}</td><td style="padding:8px 10px;border-bottom:1px solid #E6ECF2;text-align:right"><b>${nBr(m.valor)}${un}</b></td><td style="padding:8px 10px;border-bottom:1px solid #E6ECF2;text-align:right;color:${cor};white-space:nowrap"><b>${dif === 0 ? "=" : (dif > 0 ? "▲ +" : "▼ −") + nBr(Math.abs(dif))}</b></td></tr>`;
    });
    const bloco = (titulo: string, itens: string[], cor: string) => itens.length
      ? `<h3 style="margin:22px 0 6px;font-size:16px;color:${cor}">${titulo}</h3><ul style="margin:0;padding-left:20px">${itens.map((i) => `<li style="margin:4px 0">${esc(i)}</li>`).join("")}</ul>` : "";
    const html = `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;color:#0F2236;font-size:15px;line-height:1.45">
<h2 style="margin:0 0 4px;color:#0E7C86">FitMass · ${dBr(diaDe(atual))}</h2>
<p style="margin:0 0 14px;color:#4C5D6E">Comparado com a medição de ${dBr(diaDe(anterior))}</p>
${analise.resumo ? `<p style="margin:0 0 14px;font-size:16px"><b>${esc(analise.resumo)}</b></p>` : ""}
<table style="border-collapse:collapse;width:100%;font-size:14px"><tr style="background:#DDF3F4"><th style="padding:8px 10px;text-align:left">Medida</th><th style="padding:8px 10px;text-align:right">${dBr(diaDe(anterior))}</th><th style="padding:8px 10px;text-align:right">${dBr(diaDe(atual))}</th><th style="padding:8px 10px;text-align:right">Diferença</th></tr>${linhas.join("")}</table>
${bloco("O que melhorou", analise.melhorou, "#1B7F4B")}${bloco("Atenção", analise.atencao, "#B42318")}${bloco("O que melhorar até a próxima", analise.sugestoes, "#0B4F80")}
<p style="margin:24px 0 0"><a href="${APP_URL}" style="background:#0E7C86;color:#fff;text-decoration:none;padding:10px 18px;border-radius:10px;font-weight:700">Abrir o Saúde Repositório</a></p>
<p style="margin:18px 0 0;color:#4C5D6E;font-size:12px">Comparação e sugestões gerais feitas por inteligência artificial a partir dos seus números. Não substituem a avaliação do seu médico, nutricionista ou educador físico.</p></div>`;
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${RESEND_KEY}` },
      body: JSON.stringify({ from: "Saúde Repositório <nao-responda@mail.evoque.global>", to: [para], subject: `FitMass de ${dBr(diaDe(atual))}: comparação com ${dBr(diaDe(anterior))}`, html }),
    });
    if (!r.ok) throw new Error(`resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
    await admin.from("saude_documentos").update({ fitmass_email_em: new Date().toISOString(), fitmass_analise: JSON.stringify(analise) }).eq("id", atual.id);
    return "enviado";
  } catch (e) {
    if (!forcar) await admin.from("saude_documentos").update({ fitmass_email_em: null }).eq("id", atual.id);
    throw e;
  }
}

// ---------------------------------------------------------------------------
// Google Drive

let token: { v: string; ate: number } | null = null;
async function tokenDrive(): Promise<string> {
  if (token && token.ate > Date.now() + 60_000) return token.v;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: DRIVE_CLIENT_ID, client_secret: DRIVE_CLIENT_SECRET, refresh_token: DRIVE_REFRESH_TOKEN, grant_type: "refresh_token" }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw new Error(`google token ${r.status}${d?.error ? ` (${d.error})` : ""}`);
  token = { v: d.access_token, ate: Date.now() + (Number(d.expires_in) || 3000) * 1000 };
  return token.v;
}
const q = (v: string) => v.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
async function acharUm(t: string, busca: string): Promise<string | null> {
  const u = new URL("https://www.googleapis.com/drive/v3/files");
  u.searchParams.set("q", busca); u.searchParams.set("fields", "files(id)"); u.searchParams.set("pageSize", "1"); u.searchParams.set("spaces", "drive");
  const r = await fetch(u, { headers: { Authorization: `Bearer ${t}` } });
  if (!r.ok) throw new Error(`drive busca ${r.status}`);
  return (await r.json()).files?.[0]?.id ?? null;
}
const pastas = new Map<string, string>();
async function pasta(t: string, nome: string, pai: string): Promise<string> {
  const k = `${pai}/${nome}`;
  if (pastas.has(k)) return pastas.get(k)!;
  let id = await acharUm(t, `name='${q(nome)}' and mimeType='${FOLDER_MIME}' and '${q(pai)}' in parents and trashed=false`);
  if (!id) {
    const r = await fetch("https://www.googleapis.com/drive/v3/files?fields=id", {
      method: "POST",
      headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify({ name: nome, mimeType: FOLDER_MIME, parents: [pai] }),
    });
    if (!r.ok) throw new Error(`drive pasta ${r.status}`);
    id = (await r.json()).id as string;
  }
  pastas.set(k, id);
  return id;
}
async function enviar(t: string, meta: { name: string; parents: string[]; description: string }, corpo: Blob, mime: string): Promise<{ id: string; link: string }> {
  const ini = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,webViewLink", {
    method: "POST",
    headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": mime, "X-Upload-Content-Length": String(corpo.size) },
    body: JSON.stringify(meta),
  });
  if (!ini.ok) throw new Error(`drive início ${ini.status}`);
  const sessao = ini.headers.get("Location");
  await ini.body?.cancel();
  if (!sessao) throw new Error("drive sem sessão");
  const put = await fetch(sessao, { method: "PUT", headers: { "Content-Type": mime, "Content-Length": String(corpo.size) }, body: corpo });
  if (!put.ok) throw new Error(`drive envio ${put.status}`);
  const d = await put.json();
  return { id: d.id, link: d.webViewLink ?? `https://drive.google.com/file/d/${d.id}/view` };
}
// Para quem não usa o Drive: apaga o original (e a versão de leitura) da caixa de entrada.
async function descartar(admin: SupabaseClient, tabela: string, id: string, campos: Record<string, string | null | undefined>) {
  const paths = Object.values(campos).filter((x): x is string => !!x);
  if (paths.length) await admin.storage.from(INBOX).remove(paths);
  await admin.from(tabela).update(Object.fromEntries(Object.keys(campos).map((k) => [k, null]))).eq("id", id);
  return "sem-drive";
}
const limpar = (v: string) => v.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);

async function paraDrive(admin: SupabaseClient, userId: string, id: string, drive = true): Promise<string> {
  const { data: doc } = await admin.from("saude_documentos").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!doc) return "missing";
  if (doc.drive_file_id) return "already";
  if (!doc.original_path) return "missing";
  if (!drive) return await descartar(admin, "saude_documentos", id, { original_path: doc.original_path, leitura_path: doc.leitura_path });
  if (!(DRIVE_CLIENT_ID && DRIVE_CLIENT_SECRET && DRIVE_REFRESH_TOKEN)) return "sem-drive";
  const { data: blob, error } = await admin.storage.from(INBOX).download(doc.original_path);
  if (error || !blob) throw new Error("inbox download");
  const ext = (doc.original_path.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const mime = doc.arquivo_mime || blob.type || "application/octet-stream";
  const data = doc.data ?? String(doc.created_at).slice(0, 10);
  const quem = doc.categoria === "exame" ? doc.exame_nome : doc.medico;
  const nome = `${data} ${TIPO_NOME[doc.categoria] ?? "Documento"} ${limpar(quem || "sem nome")} ${String(doc.id).slice(0, 8)}.${ext}`;
  const t = await tokenDrive();
  const raiz = await pasta(t, PASTA_RAIZ, "root");
  const destino = await pasta(t, SUBPASTA[doc.categoria] ?? "Outros", raiz);
  const desc = [TIPO_NOME[doc.categoria], quem, doc.crm ? `CRM ${doc.crm}` : "", doc.local, data].filter(Boolean).join(" · ");
  const existe = await acharUm(t, `name='${q(nome)}' and '${q(destino)}' in parents and trashed=false`);
  const up = existe ? { id: existe, link: `https://drive.google.com/file/d/${existe}/view` } : await enviar(t, { name: nome, parents: [destino], description: desc }, blob, mime);
  await admin.from("saude_documentos").update({ drive_file_id: up.id, drive_link: up.link, original_path: null }).eq("id", id);
  await admin.storage.from(INBOX).remove([doc.original_path]);
  return "saved";
}

const INSTRUCAO_NOTA = `Você lê notas fiscais e cupons de farmácia brasileiros (foto ou PDF), para o arquivo pessoal de saúde do cliente.
Responda SOMENTE com um objeto JSON, sem texto antes ou depois, neste formato:
{"farmacia":"","cnpj":"","data":"AAAA-MM-DD","valor_total":0,"itens":[{"nome":"","qtd":1,"valor":0}]}
Regras:
- farmacia: nome fantasia da farmácia (ex.: "Drogasil", "Droga Raia", "Pague Menos"); se não houver, a razão social.
- cnpj: CNPJ do emitente, com pontuação.
- data: data da emissão, formato AAAA-MM-DD.
- valor_total: valor total pago, número com ponto decimal (ex.: 154.90).
- itens: cada produto comprado; nome curto e legível (ex.: "Losartana 50 mg 30 comp."); qtd = quantidade; valor = valor total do item já com desconto.
- Deixe "", 0 ou [] o que não conseguir ler com segurança. Não invente nada.`;


async function lerNota(admin: SupabaseClient, userId: string, id: string) {
  const { data: nt } = await admin.from("saude_notas").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!nt) return json({ error: "Nota não encontrada" }, 404);
  const caminho = nt.arquivo_tipo === "pdf" ? nt.original_path : (nt.leitura_path || nt.original_path);
  if (!caminho) return json({ error: "Arquivo não encontrado" }, 404);
  const { data: blob, error } = await admin.storage.from(INBOX).download(caminho);
  if (error || !blob) return json({ ok: false, error: "Não consegui abrir o arquivo" }, 200);
  const mime = nt.arquivo_tipo === "pdf" ? "application/pdf" : "image/jpeg";
  let l: Record<string, unknown>;
  try { l = await lerComClaude(new Uint8Array(await blob.arrayBuffer()), mime, INSTRUCAO_NOTA) as Record<string, unknown>; }
  catch (e) {
    console.error("saude-documento ler_nota:", erroMsg(e));
    await admin.from("saude_notas").update({ leitura: "erro" }).eq("id", id);
    return json({ ok: false, error: "Não consegui ler a nota" }, 200);
  }
  const itens = (Array.isArray(l.itens) ? l.itens : []).map((i: Record<string, unknown>) => ({ nome: s(i?.nome), qtd: num(i?.qtd) ?? 1, valor: num(i?.valor) })).filter((i) => i.nome);
  const campos = {
    farmacia: s(l.farmacia), cnpj: s(l.cnpj),
    data: /^\d{4}-\d{2}-\d{2}$/.test(s(l.data)) ? s(l.data) : null,
    valor_total: typeof l.valor_total === "number" ? Math.round(l.valor_total * 100) / 100 : num(l.valor_total),
    itens, leitura: "pronto",
  };
  if (campos.valor_total === 0) campos.valor_total = null;
  await admin.from("saude_notas").update(campos).eq("id", id);
  if (nt.leitura_path) {
    await admin.storage.from(INBOX).remove([nt.leitura_path]);
    await admin.from("saude_notas").update({ leitura_path: null }).eq("id", id);
  }
  return json({ ok: true, nota: campos });
}

async function notaParaDrive(admin: SupabaseClient, userId: string, id: string, drive = true): Promise<string> {
  const { data: nt } = await admin.from("saude_notas").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!nt) return "missing";
  if (nt.drive_file_id) return "already";
  if (!nt.original_path) return "missing";
  if (!drive) return await descartar(admin, "saude_notas", id, { original_path: nt.original_path, leitura_path: nt.leitura_path });
  if (!(DRIVE_CLIENT_ID && DRIVE_CLIENT_SECRET && DRIVE_REFRESH_TOKEN)) return "sem-drive";
  const { data: blob, error } = await admin.storage.from(INBOX).download(nt.original_path);
  if (error || !blob) throw new Error("inbox download");
  const ext = (nt.original_path.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const mime = nt.arquivo_mime || blob.type || "application/octet-stream";
  const data = nt.data ?? String(nt.created_at).slice(0, 10);
  const valor = nt.valor_total != null ? ` R$ ${Number(nt.valor_total).toFixed(2).replace(".", ",")}` : "";
  const nome = `${data} NF ${limpar(nt.farmacia || "Farmácia")}${valor} ${String(nt.id).slice(0, 8)}.${ext}`;
  const t = await tokenDrive();
  const raiz = await pasta(t, PASTA_RAIZ, "root");
  const destino = await pasta(t, "Notas fiscais farmácia", raiz);
  const existe = await acharUm(t, `name='${q(nome)}' and '${q(destino)}' in parents and trashed=false`);
  const desc = ["NF farmácia", nt.farmacia, nt.cnpj ? `CNPJ ${nt.cnpj}` : "", data, valor.trim()].filter(Boolean).join(" · ");
  const up = existe ? { id: existe, link: `https://drive.google.com/file/d/${existe}/view` } : await enviar(t, { name: nome, parents: [destino], description: desc }, blob, mime);
  await admin.from("saude_notas").update({ drive_file_id: up.id, drive_link: up.link, original_path: null }).eq("id", id);
  await admin.storage.from(INBOX).remove([nt.original_path]);
  return "saved";
}

async function remedioParaDrive(admin: SupabaseClient, userId: string, id: string, drive = true): Promise<string> {
  const { data: rm } = await admin.from("saude_remedios").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!rm) return "missing";
  if (rm.foto_drive_id) return "already";
  if (!rm.foto_original_path) return "missing";
  if (!drive) return await descartar(admin, "saude_remedios", id, { foto_original_path: rm.foto_original_path });
  if (!(DRIVE_CLIENT_ID && DRIVE_CLIENT_SECRET && DRIVE_REFRESH_TOKEN)) return "sem-drive";
  const { data: blob, error } = await admin.storage.from(INBOX).download(rm.foto_original_path);
  if (error || !blob) throw new Error("inbox download");
  const nome = `Remédio ${limpar(rm.nome || "sem nome")} ${String(rm.id).slice(0, 8)}.jpg`;
  const t = await tokenDrive();
  const raiz = await pasta(t, PASTA_RAIZ, "root");
  const destino = await pasta(t, "Remédios", raiz);
  const existe = await acharUm(t, `name='${q(nome)}' and '${q(destino)}' in parents and trashed=false`);
  const up = existe ? { id: existe, link: `https://drive.google.com/file/d/${existe}/view` } : await enviar(t, { name: nome, parents: [destino], description: ["Remédio", rm.nome, rm.dose].filter(Boolean).join(" · ") }, blob, "image/jpeg");
  await admin.from("saude_remedios").update({ foto_drive_id: up.id, foto_drive_link: up.link, foto_original_path: null }).eq("id", id);
  await admin.storage.from(INBOX).remove([rm.foto_original_path]);
  return "saved";
}

const INSTRUCAO_ANEXO = `Você lê notas fiscais, recibos e comprovantes de pagamento brasileiros (foto ou PDF) de consultas médicas, exames ou procedimentos, para o controle de gastos com saúde do paciente.
Responda SOMENTE com um objeto JSON, sem texto antes ou depois, neste formato:
{"emissor":"","data":"AAAA-MM-DD","valor":0}
Regras:
- emissor: quem recebeu o pagamento (médico, clínica, laboratório ou hospital), nome curto.
- data: data da emissão ou do pagamento, formato AAAA-MM-DD.
- valor: valor total pago, número com ponto decimal (ex.: 450.00).
- Deixe "" ou 0 o que não conseguir ler com segurança. Não invente nada.`;

// Baixa um arquivo do Drive do dono (para reler o que já saiu da caixa de entrada).
async function doDrive(fileId: string): Promise<Blob> {
  const t = await tokenDrive();
  const r = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, { headers: { Authorization: `Bearer ${t}` } });
  if (!r.ok) throw new Error(`drive baixar ${r.status}`);
  return await r.blob();
}

async function lerAnexo(admin: SupabaseClient, ax: Record<string, any>, drive = true) {
  const ehPdf = (ax.arquivo_mime || "").includes("pdf");
  const caminho = ehPdf ? ax.original_path : (ax.leitura_path || ax.original_path);
  const peloDrive = !caminho && drive && ax.drive_file_id && DRIVE_REFRESH_TOKEN;
  if (!caminho && !peloDrive) {
    // Sem arquivo para ler: não deixa o app esperando para sempre.
    await admin.from("saude_anexos").update({ leitura: "erro" }).eq("id", ax.id);
    ax.leitura = "erro";
    return;
  }
  try {
    let blob: Blob | null;
    if (peloDrive) {
      blob = await doDrive(ax.drive_file_id);
      // Foto grande demais para a leitura (limite de 5 MB): usa a miniatura de 1200 px.
      if (!ehPdf && blob.size > 3_700_000 && ax.miniatura_path) {
        const m = await admin.storage.from("saude-miniaturas").download(ax.miniatura_path);
        if (m.data) blob = m.data;
      }
    }
    else { const r = await admin.storage.from(INBOX).download(caminho); if (r.error) throw new Error("download"); blob = r.data; }
    if (!blob) throw new Error("download");
    const mime = ehPdf ? "application/pdf" : "image/jpeg";
    const l = await lerComClaude(new Uint8Array(await blob.arrayBuffer()), mime, INSTRUCAO_ANEXO) as Record<string, unknown>;
    const v = typeof l.valor === "number" ? Math.round(l.valor * 100) / 100 : num(l.valor);
    const campos = { emissor: s(l.emissor), data: /^\d{4}-\d{2}-\d{2}$/.test(s(l.data)) ? s(l.data) : null, valor: v && v > 0 ? v : null, leitura: "pronto" };
    await admin.from("saude_anexos").update(campos).eq("id", ax.id);
    Object.assign(ax, campos);
  } catch (e) {
    console.error("saude-documento ler anexo:", ax.id, erroMsg(e));
    await admin.from("saude_anexos").update({ leitura: "erro" }).eq("id", ax.id);
  }
  if (ax.leitura_path) {
    await admin.storage.from(INBOX).remove([ax.leitura_path]);
    await admin.from("saude_anexos").update({ leitura_path: null }).eq("id", ax.id);
  }
}

const ANEXO_PASTA: Record<string, string> = { nf: "Notas fiscais", pagamento: "Comprovantes de pagamento" };
const ANEXO_NOME: Record<string, string> = { nf: "NF", pagamento: "Comprovante" };
async function anexoParaDrive(admin: SupabaseClient, userId: string, id: string, drive = true): Promise<string> {
  const { data: ax } = await admin.from("saude_anexos").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!ax) return "missing";
  if (ax.leitura === "lendo") await lerAnexo(admin, ax, drive);
  if (ax.drive_file_id) return "already";
  if (!ax.original_path) return "missing";
  if (!drive) return await descartar(admin, "saude_anexos", id, { original_path: ax.original_path, leitura_path: ax.leitura_path });
  if (!(DRIVE_CLIENT_ID && DRIVE_CLIENT_SECRET && DRIVE_REFRESH_TOKEN)) return "sem-drive";
  const { data: doc } = await admin.from("saude_documentos").select("*").eq("id", ax.documento_id).maybeSingle();
  const { data: blob, error } = await admin.storage.from(INBOX).download(ax.original_path);
  if (error || !blob) throw new Error("inbox download");
  const ext = (ax.original_path.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const mime = ax.arquivo_mime || blob.type || "application/octet-stream";
  const data = ax.data ?? doc?.data ?? String(ax.created_at).slice(0, 10);
  const quem = (doc ? (doc.categoria === "exame" ? doc.exame_nome : doc.medico) : "") || ax.emissor;
  const valor = ax.valor != null ? ` R$ ${Number(ax.valor).toFixed(2).replace(".", ",")}` : "";
  const nome = `${data} ${ANEXO_NOME[ax.tipo] ?? "Anexo"} ${limpar(quem || "sem nome")}${valor} ${String(ax.documento_id).slice(0, 8)}.${ext}`;
  const t = await tokenDrive();
  const raiz = await pasta(t, PASTA_RAIZ, "root");
  const destino = await pasta(t, ANEXO_PASTA[ax.tipo] ?? "Anexos", raiz);
  const desc = [ANEXO_NOME[ax.tipo], TIPO_NOME[doc?.categoria ?? ""], quem, data].filter(Boolean).join(" · ");
  const existe = await acharUm(t, `name='${q(nome)}' and '${q(destino)}' in parents and trashed=false`);
  const up = existe ? { id: existe, link: `https://drive.google.com/file/d/${existe}/view` } : await enviar(t, { name: nome, parents: [destino], description: desc }, blob, mime);
  await admin.from("saude_anexos").update({ drive_file_id: up.id, drive_link: up.link, original_path: null }).eq("id", id);
  await admin.storage.from(INBOX).remove([ax.original_path]);
  return "saved";
}

// ---------------------------------------------------------------------------

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido" }, 405);
  let body: { action?: string; id?: string; user_id?: string; path?: string } = {};
  try { body = await req.json(); } catch { return json({ error: "JSON inválido" }, 400); }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return json({ error: "Login necessário" }, 401);

  let userId: string;
  let drive = true;
  const TESTE = Deno.env.get("SAUDE_TESTE") ?? "";
  if (TESTE.length >= 32 && req.headers.get("x-saude-teste") === TESTE && body.user_id) {
    userId = body.user_id; // só para testes; o segredo SAUDE_TESTE é apagado depois
  } else {
    const userClient = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: `Bearer ${jwt}` } } });
    const { data: { user }, error } = await userClient.auth.getUser(jwt);
    if (error || !user) return json({ error: "Login inválido" }, 401);
    const email = (user.email ?? "").toLowerCase();
    if (!CONTAS.has(email)) return json({ error: "Sem acesso" }, 403);
    userId = user.id;
    drive = email === DONO;
  }

  const id = body.id;
  if (id !== undefined && (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id))) return json({ error: "id inválido" }, 400);

  try {
    if (body.action === "ler" && id) return await ler(admin, userId, id);
    if (body.action === "drive" && id) return json({ ok: true, status: await paraDrive(admin, userId, id, drive) });
    if (body.action === "ler_nota" && id) return await lerNota(admin, userId, id);
    if (body.action === "nota_drive" && id) return json({ ok: true, status: await notaParaDrive(admin, userId, id, drive) });
    if (body.action === "ler_remedio" && typeof body.path === "string") return await lerRemedio(admin, userId, body.path);
    if (body.action === "remedio_drive" && id) return json({ ok: true, status: await remedioParaDrive(admin, userId, id, drive) });
    if (body.action === "anexo" && id) return json({ ok: true, status: await anexoParaDrive(admin, userId, id, drive) });
    if (body.action === "fitmass_email") return json({ ok: true, status: await fitmassEmail(admin, userId, (body as { forcar?: boolean }).forcar === true) });
    if (body.action === "pendentes") {
      const { data } = await admin.from("saude_documentos").select("id").eq("user_id", userId).eq("confirmado", true)
        .not("original_path", "is", null).is("drive_file_id", null).limit(10);
      const res: Record<string, number> = {};
      for (const d of data ?? []) {
        try { const st = await paraDrive(admin, userId, d.id, drive); res[st] = (res[st] ?? 0) + 1; }
        catch (e) { console.error("saude-documento drive:", d.id, erroMsg(e)); res.error = (res.error ?? 0) + 1; }
      }
      const { data: axs } = await admin.from("saude_anexos").select("id").eq("user_id", userId)
        .not("original_path", "is", null).is("drive_file_id", null).limit(10);
      for (const a of axs ?? []) {
        try { const st = await anexoParaDrive(admin, userId, a.id, drive); res[st] = (res[st] ?? 0) + 1; }
        catch (e) { console.error("saude-documento anexo:", a.id, erroMsg(e)); res.error = (res.error ?? 0) + 1; }
      }
      // Anexos que ficaram em "lendo" (por exemplo, o original já tinha ido para o Drive): relê.
      const limiteLendo = new Date(Date.now() - 120_000).toISOString();
      const { data: travados } = await admin.from("saude_anexos").select("*").eq("user_id", userId).eq("leitura", "lendo").lt("created_at", limiteLendo).limit(10);
      for (const a of travados ?? []) {
        try { await lerAnexo(admin, a, drive); res.relidos = (res.relidos ?? 0) + 1; }
        catch (e) { console.error("saude-documento reler anexo:", a.id, erroMsg(e)); }
      }
      const { data: nts } = await admin.from("saude_notas").select("id").eq("user_id", userId)
        .not("original_path", "is", null).is("drive_file_id", null).neq("leitura", "lendo").limit(10);
      for (const n of nts ?? []) {
        try { const st = await notaParaDrive(admin, userId, n.id, drive); res[st] = (res[st] ?? 0) + 1; }
        catch (e) { console.error("saude-documento nota:", n.id, erroMsg(e)); res.error = (res.error ?? 0) + 1; }
      }
      const { data: rms } = await admin.from("saude_remedios").select("id").eq("user_id", userId)
        .not("foto_original_path", "is", null).is("foto_drive_id", null).limit(10);
      for (const m of rms ?? []) {
        try { const st = await remedioParaDrive(admin, userId, m.id, drive); res[st] = (res[st] ?? 0) + 1; }
        catch (e) { console.error("saude-documento remedio:", m.id, erroMsg(e)); res.error = (res.error ?? 0) + 1; }
      }
      return json({ ok: true, ...res });
    }
    return json({ error: "Ação desconhecida" }, 400);
  } catch (e) {
    console.error("saude-documento:", erroMsg(e));
    return json({ ok: false, error: "Erro interno" }, 500);
  }
});
