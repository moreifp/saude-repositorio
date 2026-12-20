import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase, CONTAS, usaDrive } from "./supabase.js";

/* ---------------- ícones ---------------- */
const P = {
  home: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  doc: <><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5" /><path d="M9 13h6M9 17h4" /></>,
  pill: <><rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)" /><path d="M8.5 8.5l7 7" /></>,
  flask: <><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3" /><path d="M7.5 15h9" /></>,
  heart: <path d="M20.8 8.6a5 5 0 0 0-8.8-3.2 5 5 0 0 0-8.8 3.2c0 5.4 8.8 11.4 8.8 11.4s8.8-6 8.8-11.4z" />,
  camera: <><path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" /><circle cx="12" cy="13" r="4" /></>,
  upload: <><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></>,
  print: <><path d="M6 9V3h12v6" /><rect x="3" y="9" width="18" height="8" rx="1.5" /><path d="M6 14h12v7H6z" /></>,
  qr: <><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" /><path d="M7 7h.01M17 7h.01M7 17h.01" /><path d="M14 14h2v2h-2zM18 14h2M14 18h2M18 18h2v2" /></>,
  copiar: <><path d="M9 9h10v12H9z" /><path d="M5 15V3h10" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  back: <path d="M15 5l-7 7 7 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M5 12l5 5 9-10" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  edit: <path d="M4 20h4L19 9l-4-4L4 16z" />,
  ext: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>,
  nf: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
  card: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M2.5 10h19M6 15h4" /></>,
  baixar: <><path d="M12 4v11M7 10l5 5 5-5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></>,
  atualizar: <><path d="M20 11a8 8 0 0 0-14.6-4.5L4 8" /><path d="M4 4v4h4" /><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16" /><path d="M20 20v-4h-4" /></>,
  logout: <><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" /><path d="M10 17l-5-5 5-5M5 12h11" /></>,
  fitmass: <><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><path d="M7.5 11a4.5 4.5 0 0 1 9 0z" /><path d="M12 11l1.6-2.4" /><path d="M9 16.5h6" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3.5 7l8.5 6 8.5-6" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
};
const Ic = ({ n, s = 28, w = 2 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[n]}</svg>
);
const Google = () => (
  <svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
);

/* ---------------- utilidades ---------------- */
const pad = (n) => String(n).padStart(2, "0");
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
/* ---------- nota da farmácia pelo QR code (atalho do iPhone "Enviar ao Saúde") ---------- */
const ATALHO = "Enviar ao Saúde";
const ATALHO_URL = `shortcuts://run-shortcut?name=${encodeURIComponent(ATALHO)}`;
const NFCE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/saude-nfce`;
const ehIphone = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const novaChave = () => { const b = new Uint8Array(24); crypto.getRandomValues(b); return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
async function chaveEnvio(userId, trocar = false) {
  if (!trocar) {
    const { data } = await supabase.from("saude_chaves").select("key").eq("user_id", userId).maybeSingle();
    if (data?.key) return data.key;
  }
  const key = novaChave();
  const { error } = await supabase.from("saude_chaves").upsert({ user_id: userId, key });
  if (error) throw error;
  return key;
}
const fmtData = (iso) => (/^\d{4}-\d{2}-\d{2}/.test(iso || "") ? iso.slice(0, 10).split("-").reverse().join("/") : "");
const TIPO = { receita: "Receita", pedido: "Pedido de exame", exame: "Exame" };
const HORARIOS = ["Manhã", "Tarde", "Noite", "Antes de dormir", "12 em 12 h", "8 em 8 h", "Se tiver dor"];
const ESPECIALIDADES = ["Cardiologista", "Clínico geral", "Dermatologista", "Endocrinologista", "Gastroenterologista", "Geriatra", "Ginecologista", "Neurologista", "Nutricionista", "Oftalmologista", "Ortopedista", "Otorrino", "Pneumologista", "Psiquiatra", "Reumatologista", "Urologista", "Dentista"];
const semTitulo = (n) => (n || "").replace(/^\s*(dra?\.?|doutora?)\s+/i, "").trim();
const mesmoMedico = (a, b) => semTitulo(a).toLowerCase() === semTitulo(b).toLowerCase() && semTitulo(a) !== "";
// Especialidade já usada para o mesmo médico (preenche sozinho nas próximas receitas).
const espDoMedico = (docs, medico) => (docs.find((d) => d.especialidade && mesmoMedico(d.medico, medico)) || {}).especialidade || "";
/* ---------- FitMass (bioimpedância: massa muscular, gordura etc.) ---------- */
const ehFit = (d) => d.categoria === "exame" && d.exame_tipo === "fitmass";
const FIT_PRINCIPAIS = [["peso", "Peso"], ["massa_muscular", "Músculo"], ["massa_gordura", "Gordura"], ["percentual_gordura", "% de gordura"], ["gordura_visceral", "Gordura visceral"], ["imc", "IMC"]];
const FIT_BOM = { massa_muscular: 1, massa_magra: 1, massa_gordura: -1, percentual_gordura: -1, gordura_visceral: -1 }; // 1 = subir é bom; -1 = descer é bom
const fitMedida = (d, k) => (Array.isArray(d?.medidas) ? d.medidas : []).find((m) => m.chave === k);
const fitNum = (v) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const fitValor = (m) => `${fitNum(m.valor)}${m.unidade ? (m.unidade === "%" ? "%" : ` ${m.unidade}`) : ""}`;
const MINI = 1200; // lado maior da miniatura guardada no app (dá para ler letra pequena)
const porData = (a, b) => (b.data || "").localeCompare(a.data || "") || (b.created_at || "").localeCompare(a.created_at || "");

async function paraJpeg(file, max, qualidade = 0.86) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/jpeg", qualidade));
  } finally { URL.revokeObjectURL(url); }
}
async function capaDoPdf(file, max) {
  const pdfjs = await import("pdfjs-dist");
  const worker = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const page = await pdf.getPage(1);
  const v0 = page.getViewport({ scale: 1 });
  const vp = page.getViewport({ scale: max / Math.max(v0.width, v0.height) });
  const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/jpeg", 0.85));
}
// Várias fotos (receita de 3 páginas, por exemplo) viram UM PDF, uma página por foto.
// Assim o documento continua sendo um só: uma leitura, um original no Drive.
async function fotosParaPdf(files) {
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  for (const f of files) {
    const jpeg = await paraJpeg(f, 2000);
    const img = await pdf.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
    const page = pdf.addPage([img.width, img.height]);
    page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
  }
  const bytes = await pdf.save();
  return new File([bytes], `documento-${files.length}-paginas.pdf`, { type: "application/pdf" });
}
const ehImgFile = (file) => (file.type || "").startsWith("image/") || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name || "");
const extDe = (file) => {
  const m = /\.([a-z0-9]{2,5})$/i.exec(file.name || "");
  if (m) return m[1].toLowerCase();
  return ({ "image/jpeg": "jpg", "image/png": "png", "image/heic": "heic", "image/heif": "heif", "image/webp": "webp", "application/pdf": "pdf" })[file.type] || "jpg";
};

/* ---------------- aviso de versão nova ---------------- */
// Confere /version.json ao abrir, ao voltar para o app e a cada 5 minutos.
export function AvisoVersao() {
  const [nova, setNova] = useState(false);
  useEffect(() => {
    if (typeof __VERSAO__ === "undefined") return;
    let vivo = true;
    const checar = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const r = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
        if (!r.ok) return;
        const { versao } = await r.json();
        if (vivo && versao && versao !== __VERSAO__) setNova(true);
      } catch (e) { /* sem internet: tenta depois */ }
    };
    checar();
    const t = setInterval(checar, 5 * 60_000);
    document.addEventListener("visibilitychange", checar);
    window.addEventListener("focus", checar);
    return () => { vivo = false; clearInterval(t); document.removeEventListener("visibilitychange", checar); window.removeEventListener("focus", checar); };
  }, []);
  if (!nova) return null;
  return (
    <button className="aviso-versao no-print" onClick={() => window.location.reload()}>
      <Ic n="atualizar" s={26} w={2.2} /> Nova versão · Atualizar
    </button>
  );
}

/* ---------------- app ---------------- */
export default function App() {
  const [sessao, setSessao] = useState(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessao(data.session ?? null));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  if (sessao === undefined) return <p className="loading">Abrindo…</p>;
  if (!sessao) return <Entrar />;
  if (!CONTAS.includes((sessao.user.email || "").toLowerCase())) return <SemAcesso email={sessao.user.email} />;
  return <Principal user={sessao.user} />;
}

function Entrar() {
  const [busy, setBusy] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState("");
  const google = async () => {
    setBusy("google");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
    if (error) setBusy("");
  };
  const comSenha = async (e) => {
    e.preventDefault();
    setErro("");
    const em = email.trim().toLowerCase();
    if (!em || !senha) { setErro("Escreva o e-mail e a senha."); return; }
    setBusy("senha");
    const { error } = await supabase.auth.signInWithPassword({ email: em, password: senha });
    setBusy("");
    if (error) setErro(/invalid/i.test(error.message) ? "E-mail ou senha errados." : "Não deu para entrar. Tente de novo.");
  };
  return (
    <div className="login s-rec">
      <img src="/logo.png" alt="Saúde Repositório" />
      <button className="primary" onClick={google} disabled={!!busy} style={{ background: "var(--card)", color: "var(--ink)", border: "1.5px solid var(--line)" }}>
        <Google /> {busy === "google" ? "Abrindo o Google…" : "Entrar com Google"}
      </button>
      <div className="ou"><span>ou</span></div>
      <form className="login-form" onSubmit={comSenha}>
        <input type="email" inputMode="email" autoComplete="username" autoCapitalize="none" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
        <div className="senha-campo">
          <input type={ver ? "text" : "password"} autoComplete="current-password" placeholder="Senha" value={senha} onChange={(e) => setSenha(e.target.value)} />
          <button type="button" className="ver" onClick={() => setVer(!ver)}>{ver ? "Ocultar" : "Ver"}</button>
        </div>
        {erro && <p className="note erro">{erro}</p>}
        <button className="primary" type="submit" disabled={!!busy}><Ic n="lock" s={24} /> {busy === "senha" ? "Entrando…" : "Entrar"}</button>
      </form>
      <p className="note">Esqueceu a senha? Peça ao Fausto.</p>
    </div>
  );
}
function TrocarSenha() {
  const [aberto, setAberto] = useState(false);
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const salvar = async (e) => {
    e.preventDefault();
    if (senha.length < 6) { setMsg("A senha precisa de 6 letras ou números."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setBusy(false);
    if (error) { setMsg("Não deu para salvar. Tente outra senha."); return; }
    setSenha(""); setAberto(false); setMsg("Senha salva ✓");
  };
  if (!aberto) return <button className="ghost no-print" onClick={() => { setAberto(true); setMsg(""); }}><Ic n="lock" s={22} /> {msg || "Criar ou trocar senha"}</button>;
  return (
    <form className="login-form no-print" style={{ maxWidth: "none" }} onSubmit={salvar}>
      <input type="password" autoComplete="new-password" placeholder="Nova senha" value={senha} onChange={(e) => setSenha(e.target.value)} autoFocus />
      {msg && <p className="note erro">{msg}</p>}
      <button className="primary" type="submit" disabled={busy}><Ic n="check" s={24} /> {busy ? "Salvando…" : "Salvar senha"}</button>
      <button type="button" className="ghost" onClick={() => { setAberto(false); setSenha(""); setMsg(""); }}>Cancelar</button>
    </form>
  );
}
function SemAcesso({ email }) {
  return (
    <div className="login">
      <img src="/logo.png" alt="Saúde Repositório" />
      <p className="note">A conta {email} não tem acesso a este app.</p>
      <button className="ghost" style={{ maxWidth: 360 }} onClick={() => supabase.auth.signOut()}><Ic n="logout" s={22} /> Sair e usar outra conta</button>
    </div>
  );
}

function Principal({ user }) {
  const [view, setView] = useState("home");
  const [prev, setPrev] = useState("home");
  const [dados, setDados] = useState({ docs: [], remedios: [], doencas: [], cirurgias: [], perfil: null, anexos: [], notas: [], ok: false });
  const [urls, setUrls] = useState({});
  const [filtro, setFiltro] = useState({ rec: "todos", ord: "data", med: "uso", exa: "todos" });
  const [detalhe, setDetalhe] = useState(null);
  const [folha, setFolha] = useState(null);
  const [novo, setNovo] = useState(null);
  const [toastMsg, setToastMsg] = useState("");
  const pickRef = useRef(null);
  const pickFor = useRef("auto");
  const [lote, setLote] = useState(null);   // vários arquivos: lidos e salvos sozinhos
  const toastT = useRef(0);

  const toast = useCallback((m) => { setToastMsg(m); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToastMsg(""), 3000); }, []);

  const carregar = useCallback(async () => {
    const [d, r, dz, cz, pf, ax, nt] = await Promise.all([
      supabase.from("saude_documentos").select("*").eq("confirmado", true).order("created_at", { ascending: false }),
      supabase.from("saude_remedios").select("*").order("nome"),
      supabase.from("saude_doencas").select("*").order("nome"),
      supabase.from("saude_cirurgias").select("*").order("ano", { ascending: false }),
      supabase.from("saude_perfil").select("*").maybeSingle(),
      supabase.from("saude_anexos").select("*"),
      supabase.from("saude_notas").select("*").order("data", { ascending: false, nullsFirst: true }).order("created_at", { ascending: false }),
    ]);
    if (d.error) { toast("Não consegui carregar os dados. Puxe para atualizar."); return; }
    setDados({ docs: d.data || [], remedios: r.data || [], doencas: dz.data || [], cirurgias: cz.data || [], perfil: pf.data || null, anexos: ax.data || [], notas: nt.data || [], ok: true });
  }, [toast]);

  useEffect(() => {
    carregar();
    supabase.functions.invoke("saude-documento", { body: { action: "pendentes" } }).then(() => carregar()).catch(() => {});
    // Limpa rascunhos abandonados (foto enviada mas não salva) com mais de 1 hora.
    (async () => {
      const limite = new Date(Date.now() - 3600_000).toISOString();
      const { data } = await supabase.from("saude_documentos").select("id, miniatura_path, original_path, leitura_path").eq("confirmado", false).lt("created_at", limite);
      for (const d of data || []) await apagarDoc(d, true);
    })();
  }, [carregar]);

  // Nota da farmácia pelo QR code: o atalho "Enviar ao Saúde" manda a nota para a função saude-nfce,
  // que grava a nota como "lendo" e lê em segundo plano. Enquanto espera (ou enquanto há nota "lendo"),
  // o app recarrega a lista a cada 4 s; quando a leitura termina, manda o original ao Drive ("pendentes").
  const [esperandoQr, setEsperandoQr] = useState(0); // quando abriu o atalho (0 = não está esperando)
  const lendoAntes = useRef(0);
  useEffect(() => {
    const lendo = dados.notas.filter((n) => n.leitura === "lendo").length;
    if (lendoAntes.current > lendo) { // uma leitura terminou
      supabase.functions.invoke("saude-documento", { body: { action: "pendentes" } }).then(() => carregar()).catch(() => {});
      if (esperandoQr) { setEsperandoQr(0); toast("Nota da farmácia salva"); }
    }
    lendoAntes.current = lendo;
    const ativo = esperandoQr !== 0 && Date.now() - esperandoQr < 4 * 60_000;
    if (!ativo && !lendo) return;
    const t = setInterval(() => { if (document.visibilityState !== "hidden") carregar(); }, 4000);
    return () => clearInterval(t);
  }, [dados.notas, esperandoQr, carregar, toast]);
  useEffect(() => {
    const volta = () => { if (document.visibilityState === "visible") carregar(); };
    document.addEventListener("visibilitychange", volta); window.addEventListener("focus", volta);
    return () => { document.removeEventListener("visibilitychange", volta); window.removeEventListener("focus", volta); };
  }, [carregar]);
  const lerQr = () => {
    if (!ehIphone()) { ir("atalhoqr"); return; }
    setEsperandoQr(Date.now());
    toast("Escaneie o QR code da nota");
    window.location.href = ATALHO_URL;
  };

  // Miniaturas privadas: URL assinada por 12 horas. Renova sozinho quando o app volta à tela
  // depois de 6 h (o iPhone deixa o app aberto por dias) e quando uma imagem falha.
  const assinadoEm = useRef(0);
  const [renovar, setRenovar] = useState(0);
  useEffect(() => {
    const voltar = () => { if (document.visibilityState === "visible" && Date.now() - assinadoEm.current > 6 * 3600_000) { setUrls({}); setRenovar((x) => x + 1); } };
    document.addEventListener("visibilitychange", voltar); window.addEventListener("focus", voltar);
    const t = setInterval(voltar, 30 * 60_000);
    return () => { document.removeEventListener("visibilitychange", voltar); window.removeEventListener("focus", voltar); clearInterval(t); };
  }, []);
  useEffect(() => {
    const todos = [...dados.docs.map((d) => d.miniatura_path), ...dados.anexos.map((d) => d.miniatura_path), ...dados.remedios.map((d) => d.foto_miniatura_path), ...dados.notas.map((d) => d.miniatura_path)].filter(Boolean);
    const faltam = [...new Set(todos)].filter((p) => !urls[p]);
    if (!faltam.length) return;
    (async () => {
      const novos = {};
      for (let i = 0; i < faltam.length; i += 40) {
        const { data } = await supabase.storage.from("saude-miniaturas").createSignedUrls(faltam.slice(i, i + 40), 12 * 3600);
        (data || []).forEach((x) => { if (x.signedUrl && x.path) novos[x.path] = x.signedUrl; });
      }
      if (!Object.keys(novos).length) return;
      if (!assinadoEm.current || Object.keys(urls).length === 0) assinadoEm.current = Date.now();
      setUrls((u) => ({ ...u, ...novos }));
    })();
  }, [dados.docs, dados.anexos, dados.remedios, dados.notas, renovar]); // eslint-disable-line
  // Se alguma miniatura não carregar (link vencido), renova todas.
  useEffect(() => {
    const erro = (e) => {
      const el = e.target;
      if (el && el.tagName === "IMG" && /saude-miniaturas/.test(el.src || "") && Date.now() - assinadoEm.current > 60_000) { assinadoEm.current = Date.now(); setUrls({}); setRenovar((x) => x + 1); }
    };
    document.addEventListener("error", erro, true);
    return () => document.removeEventListener("error", erro, true);
  }, []);

  const ir = (v) => { if (view !== "novo") setPrev(view); setView(v); setDetalhe(null); setFolha(null); window.scrollTo(0, 0); };

  /* ---------- novo documento ---------- */
  const escolher = (para) => { pickFor.current = para; if (pickRef.current) { pickRef.current.value = ""; pickRef.current.click(); } };

  // 1 arquivo: tela de conferir. Vários: lê e salva todos sozinho.
  function receber(lista, preset) {
    const arr = [...(lista || [])];
    if (preset === "nota") return enviarNotas(arr);
    if (preset === "fitmass") return arr.length ? salvarVarios(arr, preset) : undefined; // cada arquivo é uma medição: lê e salva sozinho
    if (arr.length === 1) return comecar(arr[0], preset);
    // Várias fotos = páginas de UM documento (receita de 3 páginas). Vários PDFs = vários documentos.
    if (arr.length > 1 && arr.length <= 20 && arr.every(ehImgFile)) return comecar(arr, preset);
    if (arr.length > 1) salvarVarios(arr, preset);
  }

  async function salvarVarios(arquivos, preset) {
    const itens = arquivos.map((file) => ({ id: crypto.randomUUID(), nome: (file.name || "Arquivo").replace(/\.[a-z0-9]{2,5}$/i, ""), status: "fila", titulo: "", previewUrl: "" }));
    setLote({ itens, destino: preset === "fitmass" ? "fitmass" : preset === "exame" ? "exames" : "receitas" });
    if (view !== "lote") setPrev(view); setView("lote"); setDetalhe(null); window.scrollTo(0, 0);
    const muda = (id, m) => setLote((l) => l && { ...l, itens: l.itens.map((x) => (x.id === id ? { ...x, ...m } : x)) });
    const um = async (file, it) => {
      const id = it.id;
      const ehPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
      const ehImg = (file.type || "").startsWith("image/") || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name || "");
      if (!ehPdf && !ehImg) return muda(id, { status: "erro", motivo: "Não é foto nem PDF" });
      if (file.size > 30 * 1024 * 1024) return muda(id, { status: "erro", motivo: "Maior que 30 MB" });
      let paths = null;
      try {
        muda(id, { status: "enviando" });
        const uid = user.id;
        const miniatura = ehPdf ? await capaDoPdf(file, MINI) : await paraJpeg(file, MINI, 0.8);
        const leitura = ehPdf ? null : await paraJpeg(file, 2000);
        const ext = ehPdf ? "pdf" : extDe(file);
        paths = { miniatura_path: `${uid}/${id}.jpg`, original_path: `${uid}/${id}.${ext}`, leitura_path: leitura ? `${uid}/${id}-ler.jpg` : null };
        muda(id, { previewUrl: URL.createObjectURL(miniatura) });
        const up1 = await supabase.storage.from("saude-miniaturas").upload(paths.miniatura_path, miniatura, { contentType: "image/jpeg" });
        const up2 = await supabase.storage.from("saude-inbox").upload(paths.original_path, file, { contentType: ehPdf ? "application/pdf" : (file.type || "image/jpeg") });
        const up3 = leitura ? await supabase.storage.from("saude-inbox").upload(paths.leitura_path, leitura, { contentType: "image/jpeg" }) : { error: null };
        if (up1.error || up2.error || up3.error) throw new Error("upload");
        const fit = preset === "fitmass";
        const cat0 = preset === "exame" || fit ? "exame" : "receita";
        const ins = await supabase.from("saude_documentos").insert({ id, categoria: cat0, ...(fit ? { exame_tipo: "fitmass", exame_nome: "FitMass" } : {}), arquivo_tipo: ehPdf ? "pdf" : "img", arquivo_mime: ehPdf ? "application/pdf" : (file.type || "image/jpeg"), ...paths, leitura: "lendo" });
        if (ins.error) throw new Error("insert");
        muda(id, { status: "lendo" });
        const { data, error } = await supabase.functions.invoke("saude-documento", { body: { action: "ler", id } });
        const lido = !error && data?.ok ? data.documento : null;
        const esp = lido && lido.categoria !== "exame" && !lido.especialidade ? espDoMedico(dados.docs, lido.medico) : "";
        const up = await supabase.from("saude_documentos").update({ confirmado: true, ...(esp ? { especialidade: esp } : {}), ...(lido ? {} : { exame_nome: fit ? "FitMass" : cat0 === "exame" ? it.nome : "" }) }).eq("id", id);
        if (up.error) throw new Error("salvar");
        const rem = lido && lido.categoria === "receita" ? (lido.remedios || []).filter((m) => m.nome) : [];
        if (rem.length) await supabase.from("saude_remedios").insert(rem.map((m) => ({ nome: m.nome, dose: m.dose, horario: m.horario, inicio: lido.data || hoje(), documento_id: id })));
        await supabase.functions.invoke("saude-documento", { body: { action: "drive", id } }).catch(() => {});
        const titulo = lido ? (lido.exame_nome || lido.medico || TIPO[lido.categoria] || it.nome) : it.nome;
        muda(id, { status: lido ? "salvo" : "sem-leitura", titulo, data: lido?.data || "" });
      } catch (e) {
        if (paths) apagarDoc({ id, ...paths }, true);
        muda(id, { status: "erro", motivo: "Falha no envio" });
      }
    };
    // 3 de cada vez
    let i = 0;
    const trabalhador = async () => { while (i < arquivos.length) { const k = i++; await um(arquivos[k], itens[k]); } };
    await Promise.all([trabalhador(), trabalhador(), trabalhador()]);
    await carregar();
    fitmassEmail();
  }

  // FitMass novo: a função compara a medição mais recente com a anterior e manda o e-mail (só uma vez por medição).
  function fitmassEmail() {
    supabase.functions.invoke("saude-documento", { body: { action: "fitmass_email" } })
      .then(({ data }) => { if (data?.status === "enviado") { toast("Comparação do FitMass enviada por e-mail"); carregar(); } }).catch(() => {});
  }

  // Notas fiscais da farmácia: envia, lê e salva sozinho (uma de cada vez).
  async function enviarNotas(arquivos) {
    if (!arquivos.length) return;
    toast(arquivos.length > 1 ? `Lendo ${arquivos.length} notas…` : "Lendo a nota…");
    let ok = 0;
    for (const file of arquivos) {
      const ehPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
      const ehImg = (file.type || "").startsWith("image/") || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name || "");
      if (!ehPdf && !ehImg) { toast(`${file.name || "Arquivo"}: envie uma foto ou um PDF.`); continue; }
      if (file.size > 30 * 1024 * 1024) { toast(`${file.name || "Arquivo"}: grande demais.`); continue; }
      const id = crypto.randomUUID(), uid = user.id;
      let paths = null;
      try {
        const mini = ehPdf ? await capaDoPdf(file, MINI) : await paraJpeg(file, MINI, 0.8);
        const leitura = ehPdf ? null : await paraJpeg(file, 2000);
        const ext = ehPdf ? "pdf" : extDe(file);
        const mime = ehPdf ? "application/pdf" : (file.type || "image/jpeg");
        paths = { miniatura_path: `${uid}/nf-${id}.jpg`, original_path: `${uid}/nf-${id}.${ext}`, leitura_path: leitura ? `${uid}/nf-${id}-ler.jpg` : null };
        const u1 = await supabase.storage.from("saude-miniaturas").upload(paths.miniatura_path, mini, { contentType: "image/jpeg" });
        const u2 = await supabase.storage.from("saude-inbox").upload(paths.original_path, file, { contentType: mime });
        const u3 = leitura ? await supabase.storage.from("saude-inbox").upload(paths.leitura_path, leitura, { contentType: "image/jpeg" }) : { error: null };
        if (u1.error || u2.error || u3.error) throw new Error("upload");
        const ins = await supabase.from("saude_notas").insert({ id, arquivo_tipo: ehPdf ? "pdf" : "img", arquivo_mime: mime, ...paths, leitura: "lendo" });
        if (ins.error) throw new Error("insert");
        carregar();
        await supabase.functions.invoke("saude-documento", { body: { action: "ler_nota", id } }).catch(() => {});
        ok++;
        carregar();
        supabase.functions.invoke("saude-documento", { body: { action: "nota_drive", id } }).then(() => carregar()).catch(() => {});
      } catch (e) {
        if (paths) {
          const inbox = [paths.original_path, paths.leitura_path].filter(Boolean);
          supabase.storage.from("saude-inbox").remove(inbox);
          supabase.storage.from("saude-miniaturas").remove([paths.miniatura_path]);
          supabase.from("saude_notas").delete().eq("id", id);
        }
        toast("Não consegui enviar uma nota. Tente de novo.");
      }
    }
    if (ok) toast(ok > 1 ? `${ok} notas salvas` : "Nota salva");
    carregar();
  }

  function fecharLote() {
    const destino = lote?.destino || "home";
    (lote?.itens || []).forEach((x) => x.previewUrl && URL.revokeObjectURL(x.previewUrl));
    setLote(null); setFiltro((x) => ({ ...x, rec: "todos", exa: "todos" })); ir(destino); carregar();
  }

  async function comecar(entrada, preset) {
    if (!entrada) return;
    const paginas = Array.isArray(entrada) ? entrada : null; // várias fotos → um PDF
    let file = paginas ? null : entrada;
    const ehPdf = paginas ? true : file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
    const ehImg = paginas ? true : ehImgFile(file);
    if (!ehPdf && !ehImg) { toast("Envie uma foto ou um PDF."); return; }
    if ((paginas || [file]).some((f) => f.size > 30 * 1024 * 1024)) { toast("Arquivo grande demais (máximo 30 MB)."); return; }
    const id = crypto.randomUUID();
    const n = { id, ehPdf, paginas: paginas ? paginas.length : 1, previewUrl: "", status: "preparando", erro: "", salvando: false,
      form: { categoria: preset === "exame" ? "exame" : "receita", medico: "", crm: "", especialidade: "", data: "", exame_nome: "", local: "", exame_tipo: "lab" },
      remedios: [], pedidos: [], paths: {}, file: !ehPdf && !usaDrive(user.email) ? file : null, noIphone: false };
    setNovo(n); if (view !== "novo") setPrev(view); setView("novo"); setDetalhe(null); window.scrollTo(0, 0);
    try {
      const uid = user.id;
      if (paginas) file = await fotosParaPdf(paginas);
      const miniatura = paginas ? await paraJpeg(paginas[0], MINI, 0.8) : ehPdf ? await capaDoPdf(file, MINI) : await paraJpeg(file, MINI, 0.8);
      const leitura = ehPdf ? null : await paraJpeg(file, 2000);
      const original = file;
      const ext = ehPdf ? "pdf" : extDe(file);
      const paths = { miniatura_path: `${uid}/${id}.jpg`, original_path: `${uid}/${id}.${ext}`, leitura_path: leitura ? `${uid}/${id}-ler.jpg` : null };
      setNovo((x) => x && x.id === id ? { ...x, previewUrl: URL.createObjectURL(miniatura), status: "enviando", paths } : x);
      const up1 = await supabase.storage.from("saude-miniaturas").upload(paths.miniatura_path, miniatura, { contentType: "image/jpeg" });
      const up2 = await supabase.storage.from("saude-inbox").upload(paths.original_path, original, { contentType: ehPdf ? "application/pdf" : (file.type || "image/jpeg") });
      const up3 = leitura ? await supabase.storage.from("saude-inbox").upload(paths.leitura_path, leitura, { contentType: "image/jpeg" }) : { error: null };
      if (up1.error || up2.error || up3.error) throw new Error("upload");
      const ins = await supabase.from("saude_documentos").insert({ id, categoria: n.form.categoria, arquivo_tipo: ehPdf ? "pdf" : "img", arquivo_mime: ehPdf ? "application/pdf" : (file.type || "image/jpeg"), ...paths, leitura: "lendo" });
      if (ins.error) throw new Error("insert");
      setNovo((x) => x && x.id === id ? { ...x, status: "lendo" } : x);
      const { data, error } = await supabase.functions.invoke("saude-documento", { body: { action: "ler", id } });
      if (error || !data?.ok) { setNovo((x) => x && x.id === id ? { ...x, status: "manual" } : x); return; }
      const d = data.documento;
      setNovo((x) => {
        if (!x || x.id !== id) return x;
        const f = { ...x.form };
        for (const k of ["categoria", "medico", "crm", "especialidade", "exame_nome", "local", "exame_tipo"]) if (d[k] && !f[k + "_tocado"]) f[k] = d[k];
        if (!f.especialidade && f.medico) f.especialidade = espDoMedico(dados.docs, f.medico);
        if (d.data) f.data = d.data;
        return { ...x, form: f, status: "pronto", remedios: (d.remedios || []).map((m) => ({ ...m, add: true })), pedidos: d.pedidos || [] };
      });
    } catch (e) {
      setNovo((x) => x && x.id === id ? { ...x, status: "erro", erro: "Não consegui enviar o arquivo. Confira a internet e tente de novo." } : x);
    }
  }

  async function salvarNovo() {
    const n = novo; if (!n || n.salvando) return;
    const f = n.form;
    setNovo({ ...n, salvando: true });
    const patch = { categoria: f.categoria, medico: f.medico.trim(), crm: f.crm.trim(), especialidade: f.categoria === "exame" ? "" : (f.especialidade || "").trim(), data: f.data || null,
      exame_nome: f.exame_nome.trim(), local: f.local.trim(), exame_tipo: f.exame_tipo,
      remedios: f.categoria === "receita" ? n.remedios.map(({ nome, dose, horario }) => ({ nome, dose, horario })) : [],
      pedidos: f.categoria === "pedido" ? n.pedidos : [], confirmado: true };
    const { error } = await supabase.from("saude_documentos").update(patch).eq("id", n.id);
    if (error) { setNovo({ ...n, salvando: false }); toast("Não deu para salvar. Tente de novo."); return; }
    const add = f.categoria === "receita" ? n.remedios.filter((m) => m.add && m.nome) : [];
    if (add.length) await supabase.from("saude_remedios").insert(add.map((m) => ({ nome: m.nome, dose: m.dose, horario: m.horario, inicio: f.data || hoje(), documento_id: n.id })));
    supabase.functions.invoke("saude-documento", { body: { action: "drive", id: n.id } }).catch(() => {});
    if (n.previewUrl) URL.revokeObjectURL(n.previewUrl);
    setNovo(null);
    setFiltro((x) => ({ ...x, rec: "todos", exa: "todos" }));
    setView(f.categoria === "exame" ? (f.exame_tipo === "fitmass" ? "fitmass" : "exames") : "receitas");
    if (f.categoria === "exame" && f.exame_tipo === "fitmass") setTimeout(fitmassEmail, 500);
    toast(add.length ? `Salvo. ${add.length} remédio${add.length > 1 ? "s" : ""} na sua lista.` : "Salvo");
    carregar();
  }

  async function apagarDoc(d, silencioso) {
    const inbox = [d.original_path, d.leitura_path].filter(Boolean);
    if (inbox.length) await supabase.storage.from("saude-inbox").remove(inbox);
    if (d.miniatura_path) await supabase.storage.from("saude-miniaturas").remove([d.miniatura_path]);
    await supabase.from("saude_documentos").delete().eq("id", d.id);
    if (!silencioso) { toast("Apagado"); carregar(); }
  }

  async function cancelarNovo() {
    const n = novo;
    setNovo(null); ir(prev && prev !== "novo" ? prev : "home");
    if (n && n.paths && n.paths.miniatura_path) apagarDoc({ id: n.id, ...n.paths }, true);
    if (n?.previewUrl) URL.revokeObjectURL(n.previewUrl);
  }

  // Arrastar arquivo (Mac): solta em qualquer lugar.
  useEffect(() => {
    let depth = 0;
    const tem = (e) => e.dataTransfer && [...e.dataTransfer.types].includes("Files");
    const enter = (e) => { if (tem(e)) { depth++; document.body.classList.add("dragging"); } };
    const leave = () => { depth = Math.max(0, depth - 1); if (!depth) document.body.classList.remove("dragging"); };
    const over = (e) => { if (tem(e)) e.preventDefault(); };
    const drop = (e) => { if (!e.dataTransfer?.files?.length) return; e.preventDefault(); depth = 0; document.body.classList.remove("dragging"); receber(e.dataTransfer.files, view === "remedios" && filtro.med === "notas" ? "nota" : view === "fitmass" ? "fitmass" : view === "exames" ? "exame" : "auto"); };
    document.addEventListener("dragenter", enter); document.addEventListener("dragleave", leave);
    document.addEventListener("dragover", over); document.addEventListener("drop", drop);
    return () => { document.removeEventListener("dragenter", enter); document.removeEventListener("dragleave", leave); document.removeEventListener("dragover", over); document.removeEventListener("drop", drop); };
  });

  /* ---------- remédios ---------- */
  const parar = async (r) => { await supabase.from("saude_remedios").update({ ativo: false, parou_em: hoje() }).eq("id", r.id); toast("Movido para “Já usei”"); carregar(); };
  const voltar = async (r) => { await supabase.from("saude_remedios").update({ ativo: true, parou_em: null }).eq("id", r.id); toast("De volta para “Em uso”"); carregar(); };

  const ctx = { user, dados, urls, filtro, setFiltro, ir, escolher, toast, carregar, setDetalhe, setFolha, parar, voltar, apagarDoc, lerQr, esperandoQr };

  let tela;
  if (view === "lote") tela = <Lote lote={lote} fechar={fecharLote} abrir={async (id) => { await carregar(); (lote?.itens || []).forEach((x) => x.previewUrl && URL.revokeObjectURL(x.previewUrl)); setLote(null); setView(lote?.destino || "exames"); setDetalhe(id); }} />;
  else if (view === "novo") tela = <Novo n={novo} setN={setNovo} salvar={salvarNovo} cancelar={cancelarNovo} escolher={escolher} toast={toast} />;
  else if (detalhe) tela = <Detalhe {...ctx} doc={dados.docs.find((d) => d.id === detalhe)} fechar={() => setDetalhe(null)} />;
  else if (view === "receitas") tela = <Receitas {...ctx} />;
  else if (view === "remedios") tela = <Remedios {...ctx} />;
  else if (view === "exames") tela = <Exames {...ctx} />;
  else if (view === "fitmass") tela = <FitMass {...ctx} />;
  else if (view === "historico") tela = <Historico {...ctx} />;
  else if (view === "atalhoqr") tela = <AtalhoQr user={user} ir={ir} toast={toast} />;
  else if (view === "resumo") tela = <Resumo {...ctx} voltarPara={prev === "resumo" ? "home" : prev} />;
  else tela = <Home {...ctx} />;

  return (
    <>
      <input ref={pickRef} type="file" accept="image/*,application/pdf" multiple className="sr" tabIndex={-1} aria-hidden="true"
        onChange={(e) => receber(e.target.files, pickFor.current)} />
      <datalist id="especialidades">{[...new Set([...dados.docs.map((d) => d.especialidade).filter(Boolean), ...ESPECIALIDADES])].map((e) => <option key={e} value={e} />)}</datalist>
      {tela}
      {view !== "novo" && view !== "lote" && <Abas view={detalhe ? "" : view} ir={ir} />}
      {folha && <Folha folha={folha} setFolha={setFolha} dados={dados} toast={toast} carregar={carregar} user={user} urls={urls} />}
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </>
  );
}

/* ---------------- componentes ---------------- */
/** Tela "Nota pelo QR code": endereço e chave para montar o atalho "Enviar ao Saúde" no app Atalhos. */
function AtalhoQr({ user, ir, toast }) {
  const [chave, setChave] = useState("");
  const [armado, setArmado] = useState(false);
  useEffect(() => { chaveEnvio(user.id).then(setChave).catch(() => toast("Não consegui criar a chave")); }, [user.id, toast]);
  useEffect(() => { if (!armado) return; const t = setTimeout(() => setArmado(false), 4000); return () => clearTimeout(t); }, [armado]);
  const copiar = async (txt, nome) => { try { await navigator.clipboard.writeText(txt); toast(`${nome} copiado`); } catch (e) { toast("Não consegui copiar"); } };
  const trocar = async () => { if (!armado) { setArmado(true); return; } try { setChave(await chaveEnvio(user.id, true)); setArmado(false); toast("Nova chave criada"); } catch (e) { toast("Não consegui trocar a chave"); } };
  return (
    <div className="wrap s-med">
      <Cab titulo="Nota pelo QR code" ir={ir} voltarPara="remedios" />
      <div className="item passos">
        <p>A Sefaz só abre a nota no celular. O atalho <b>"{ATALHO}"</b> do app Atalhos lê o QR code, pega a nota e manda para cá.</p>
        <ol>
          <li>No app <b>Atalhos</b>, duplique o atalho <b>"Enviar ao Despesas"</b> e renomeie para <b>"{ATALHO}"</b>.</li>
          <li>Na ação <b>"Obter conteúdo do URL"</b> que envia a nota (POST), troque o endereço e a chave <b>k</b> pelos de baixo.</li>
          <li>Volte aqui e toque em <b>QR code</b>.</li>
        </ol>
      </div>
      <div className="item passos">
        <div className="linha-h"><b>Endereço</b><button type="button" className="mini" onClick={() => copiar(NFCE_URL, "Endereço")}><Ic n="copiar" s={18} w={2.2} /> Copiar</button></div>
        <code className="chave">{NFCE_URL}</code>
      </div>
      <div className="item passos">
        <div className="linha-h"><b>Chave (k)</b><button type="button" className="mini" onClick={() => copiar(chave, "Chave")} disabled={!chave}><Ic n="copiar" s={18} w={2.2} /> Copiar</button></div>
        <code className="chave">{chave || "…"}</code>
      </div>
      <a className="ghost" href={ATALHO_URL}><Ic n="qr" s={22} /> Testar o atalho</a>
      <button className={"ghost danger" + (armado ? " armed" : "")} onClick={trocar}>{armado ? "Tocar de novo para confirmar" : "Nova chave"}</button>
    </div>
  );
}

function Cab({ titulo, ir, voltarPara = "home", direita, onVoltar, fechar }) {
  return (
    <header className="hdr">
      <button className="iconbtn" onClick={onVoltar || (() => ir(voltarPara))} aria-label="Voltar"><Ic n={fechar ? "close" : "back"} s={26} w={2.2} /></button>
      <h1 className="grow">{titulo}</h1>{direita}
    </header>
  );
}
function Chips({ k, filtro, setFiltro, opcoes }) {
  return <div className="chips" role="group">{opcoes.map(([v, l]) =>
    <button key={v} className="chip" aria-pressed={filtro[k] === v} onClick={() => setFiltro((x) => ({ ...x, [k]: v }))}>{l}</button>)}</div>;
}
function Vazio({ icon, titulo, texto, children }) {
  return <div className="empty"><div className="ico"><Ic n={icon} s={32} /></div><b>{titulo}</b><p>{texto}</p>{children}</div>;
}
function Miniatura({ doc, urls, icon }) {
  const u = doc.miniatura_path && urls[doc.miniatura_path];
  return <div className="thumb">{u ? <img src={u} alt="" loading="lazy" /> : <Ic n={icon} s={28} w={1.8} />}</div>;
}
function DocItem({ d, urls, abrir, anexos }) {
  const ex = d.categoria === "exame";
  const fit = ehFit(d);
  const fitResumo = fit ? [["massa_muscular", "Músculo"], ["percentual_gordura", "Gordura"]].map(([k, l]) => { const m = fitMedida(d, k); return m ? `${l} ${fitValor(m)}` : ""; }).filter(Boolean).join(" · ") : "";
  return (
    <button className={`item ${ex || d.categoria === "pedido" ? "s-exa" : "s-rec"}`} onClick={() => abrir(d.id)}>
      <Miniatura doc={d} urls={urls} icon={fit ? "fitmass" : ex ? "flask" : "doc"} />
      <div className="body">
        <span className="badge">{ex ? (fit ? "FitMass" : d.exame_tipo === "img" ? "Imagem" : "Laboratório") : TIPO[d.categoria]}</span>
        <span className="t1">{ex ? (d.exame_nome || "Exame") : (d.medico || "Médico não informado")}</span>
        {fitResumo && <span className="t2">{fitResumo}</span>}
        {ex ? (d.local && <span className="t2">{d.local}</span>) : ((d.especialidade || d.crm) && <span className="t2">{[d.especialidade, d.crm && `CRM ${d.crm}`].filter(Boolean).join(" · ")}</span>)}
        <span className="t2"><b>{fmtData(d.data) || "Sem data"}</b></span>
      </div>
      {anexos && anexos.some((a) => a.valor != null) && <span className="t2" style={{ alignSelf: "center", fontWeight: 800, whiteSpace: "nowrap" }}>{reais((anexos.find((a) => a.tipo === "nf" && a.valor != null) || anexos.find((a) => a.valor != null)).valor)}</span>}
      {anexos && anexos.length > 0 && <span className="axmarks" aria-label="Anexos">{anexos.some((a) => a.tipo === "nf") && <Ic n="nf" s={20} />}{anexos.some((a) => a.tipo === "pagamento") && <Ic n="card" s={20} />}</span>}
    </button>
  );
}
function Abas({ view, ir }) {
  const t = (v, icon, label, cls) => (
    <button key={v} className={`tab ${cls}`} onClick={() => ir(v)} aria-current={view === v || (v === "exames" && view === "fitmass") ? "page" : undefined}><Ic n={icon} s={28} />{label}</button>
  );
  return <nav className="tabs no-print" aria-label="Seções"><div className="in">
    {t("home", "home", "Início", "s-rec")}{t("receitas", "doc", "Receitas", "s-rec")}{t("remedios", "pill", "Remédios", "s-med")}{t("exames", "flask", "Exames", "s-exa")}{t("historico", "heart", "Histórico", "s-his")}
  </div></nav>;
}

function Home({ dados, urls, ir, escolher, setDetalhe, setFiltro }) {
  const nome = (dados.perfil?.nome || "").trim().split(/\s+/)[0];
  const receitas = dados.docs.filter((d) => d.categoria !== "exame");
  const exames = dados.docs.filter((d) => d.categoria === "exame");
  const ativos = dados.remedios.filter((r) => r.ativo).length;
  const ult = dados.docs[0];
  const tile = (cls, v, icon, n, t, s) => (
    <button className={`tile ${cls}`} onClick={() => ir(v)}>
      <div className="top"><div className="ico"><Ic n={icon} s={34} /></div><span className="count">{n}</span></div>
      <div><b>{t}</b><small>{s}</small></div>
    </button>
  );
  return (
    <div className="wrap">
      <header className="hdr">
        <img className="brand" src="/emblema.png" alt="Saúde Repositório" width="60" height="60" />
        <div className="grow"><div className="hello">{nome ? `Olá, ${nome}` : "Olá"}</div><h1>Minha saúde</h1></div>
        <button className="iconbtn" onClick={() => ir("resumo")} aria-label="Resumo para o médico"><Ic n="print" /></button>
      </header>
      <button className="big-add" onClick={() => escolher("auto")}>
        <span className="bx"><Ic n="camera" s={34} /></span>
        <span><b>Adicionar documento</b><span>Foto ou arquivo. O app lê sozinho.</span></span>
      </button>
      <div className="tiles">
        {tile("s-rec", "receitas", "doc", receitas.length, "Receitas", "e pedidos")}
        {tile("s-med", "remedios", "pill", ativos, "Remédios", "em uso")}
        {tile("s-exa", "exames", "flask", exames.length, "Exames", "labs e hospitais")}
        {tile("s-his", "historico", "heart", dados.doencas.length + dados.cirurgias.length, "Histórico", "doenças e cirurgias")}
      </div>
      {dados.ok && <Gastos dados={dados} ir={ir} setFiltro={setFiltro} />}
      {ult && <><h2>Último adicionado</h2><DocItem d={ult} urls={urls} abrir={setDetalhe} /></>}
    </div>
  );
}

function Receitas({ dados, urls, filtro, setFiltro, ir, escolher, setDetalhe }) {
  const f = filtro.rec;
  const ord = filtro.ord || "data";
  const chave = (d) => (ord === "esp" ? (d.especialidade || "") : ord === "med" ? semTitulo(d.medico) : "");
  const lista = dados.docs.filter((d) => d.categoria !== "exame" && (f === "todos" || d.categoria === f))
    .sort((a, b) => { const ka = chave(a), kb = chave(b); return (!ka - !kb) || ka.localeCompare(kb, "pt-BR", { sensitivity: "base" }) || porData(a, b); });
  // Agrupa por especialidade ou médico, com um título por grupo.
  const grupos = [];
  for (const d of lista) {
    const k = ord === "esp" ? (d.especialidade || "Sem especialidade") : ord === "med" ? (d.medico || "Médico não informado") : "";
    const g = grupos[grupos.length - 1];
    if (g && (ord === "data" || g.k.toLowerCase() === k.toLowerCase() || (ord === "med" && mesmoMedico(g.k, k)))) g.itens.push(d); else grupos.push({ k, itens: [d] });
  }
  const item = (d) => <DocItem key={d.id} d={d} urls={urls} abrir={setDetalhe} anexos={dados.anexos.filter((a) => a.documento_id === d.id)} />;
  return (
    <div className="wrap s-rec">
      <Cab titulo="Receitas" ir={ir} direita={<button className="iconbtn prim" onClick={() => escolher("auto")} aria-label="Adicionar receita ou pedido"><Ic n="plus" s={30} w={2.4} /></button>} />
      <Chips k="rec" filtro={filtro} setFiltro={setFiltro} opcoes={[["todos", "Todos"], ["receita", "Receitas"], ["pedido", "Pedidos"]]} />
      <div className="ordem"><span>Ordenar</span><Chips k="ord" filtro={{ ord }} setFiltro={setFiltro} opcoes={[["data", "Data"], ["esp", "Especialidade"], ["med", "Médico"]]} /></div>
      {!dados.ok ? <p className="loading">Carregando…</p> : lista.length
        ? (ord === "data" ? <div className="list">{lista.map(item)}</div>
          : grupos.map((g) => <section key={g.k} style={{ display: "grid", gap: 10 }}><h2>{g.k} · {g.itens.length}</h2><div className="list">{g.itens.map(item)}</div></section>))
        : <Vazio icon="doc" titulo="Nenhum documento" texto="Tire uma foto da receita ou do pedido (várias fotos = várias páginas). O app preenche médico, CRM e data.">
            <button className="primary" onClick={() => escolher("auto")}><Ic n="camera" s={24} /> Adicionar</button>
          </Vazio>}
    </div>
  );
}

function Exames({ dados, urls, filtro, setFiltro, ir, escolher, setDetalhe }) {
  const f = filtro.exa;
  const lista = dados.docs.filter((d) => d.categoria === "exame" && (f === "todos" || d.exame_tipo === f)).sort(porData);
  return (
    <div className="wrap s-exa">
      <Cab titulo="Exames" ir={ir} />
      <button className="drop" onClick={() => escolher("exame")}><Ic n="upload" s={30} /> Adicionar PDF ou foto do exame</button>
      <button className="item fit-atalho" onClick={() => ir("fitmass")}>
        <span className="ico"><Ic n="fitmass" s={36} /></span>
        <span className="body"><span className="t1">FitMass</span><span className="t2">Músculo e gordura</span></span>
        <span className="count">{dados.docs.filter(ehFit).length}</span>
      </button>
      <Chips k="exa" filtro={filtro} setFiltro={setFiltro} opcoes={[["todos", "Todos"], ["lab", "Laboratório"], ["img", "Imagem"]]} />
      {!dados.ok ? <p className="loading">Carregando…</p> : lista.length
        ? <div className="list">{lista.map((d) => <DocItem key={d.id} d={d} urls={urls} abrir={setDetalhe} />)}</div>
        : <Vazio icon="flask" titulo="Nenhum exame" texto="Envie o PDF do laboratório ou do hospital. No Mac, dá para arrastar o arquivo para cá." />}
    </div>
  );
}

function FitMass({ dados, urls, ir, escolher, setDetalhe, apagarDoc }) {
  const lista = dados.docs.filter(ehFit).sort(porData);
  const [armado, setArmado] = useState(""); // lixeira: o 1º toque arma, o 2º apaga
  const armT = useRef(0);
  const apagar = async (d) => {
    clearTimeout(armT.current);
    if (armado !== d.id) { setArmado(d.id); armT.current = setTimeout(() => setArmado(""), 4000); return; }
    setArmado("");
    // A comparação guardada (e o aviso de e-mail) que usou a medição apagada deixa de valer.
    for (const o of lista) {
      if (o.id === d.id || !o.fitmass_analise) continue;
      let c = ""; try { c = JSON.parse(o.fitmass_analise).comparado_com || ""; } catch { c = ""; }
      if (c && c === (d.data || (d.created_at || "").slice(0, 10))) await supabase.from("saude_documentos").update({ fitmass_analise: null, fitmass_email_em: null }).eq("id", o.id);
    }
    await apagarDoc(d);
  };
  const [a, b] = lista; // a = mais recente, b = anterior
  const linhas = a ? FIT_PRINCIPAIS.map(([k, nome]) => {
    const m = fitMedida(a, k); if (!m) return null;
    const ant = b && fitMedida(b, k);
    const dif = ant ? Math.round((m.valor - ant.valor) * 10) / 10 : null;
    const cls = !dif || !FIT_BOM[k] ? "" : dif * FIT_BOM[k] > 0 ? "ok" : "ruim";
    return { k, nome, m, dif, cls };
  }).filter(Boolean) : [];
  let an = null; try { an = a?.fitmass_analise ? JSON.parse(a.fitmass_analise) : null; } catch { an = null; }
  return (
    <div className="wrap s-exa">
      <Cab titulo="FitMass" ir={ir} voltarPara="exames" />
      <button className="drop" onClick={() => escolher("fitmass")}><Ic n="fitmass" s={32} /> Adicionar FitMass</button>
      {!dados.ok ? <p className="loading">Carregando…</p> : !lista.length
        ? <Vazio icon="fitmass" titulo="Nenhum FitMass" texto="Envie a foto ou o PDF da medição. O app lê músculo, gordura e o resto, e compara com a anterior." />
        : <>
          {linhas.length > 0 && <div className="fit">
            <div className="fit-h"><b>{fmtData(a.data) || "Sem data"}</b>{b && <span>antes: {fmtData(b.data) || "sem data"}</span>}</div>
            {linhas.map((l) => (
              <div key={l.k} className="fit-l">
                <span>{l.nome}</span>
                <b>{fitValor(l.m)}</b>
                <span className={`fit-d ${l.cls}`}>{l.dif == null ? "" : l.dif === 0 ? "=" : `${l.dif > 0 ? "▲" : "▼"} ${fitNum(Math.abs(l.dif))}`}</span>
              </div>))}
          </div>}
          {an && (an.sugestoes || []).length > 0 && <div className="fit">
            <div className="fit-h"><b>O que melhorar</b></div>
            <ul className="fit-ul">{an.sugestoes.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </div>}
          {a.fitmass_email_em && <p className="t2 fit-mail"><Ic n="mail" s={18} /> Comparação enviada por e-mail em {fmtData(a.fitmass_email_em)}</p>}
          <h2>Medições · {lista.length}</h2>
          <div className="list">{lista.map((d) => (
            <div key={d.id} className="fit-row">
              <DocItem d={d} urls={urls} abrir={setDetalhe} />
              <button className={`iconbtn fit-x ${armado === d.id ? "armed" : ""}`} onClick={() => apagar(d)} aria-label={armado === d.id ? "Toque de novo para apagar" : `Apagar a medição de ${fmtData(d.data) || "sem data"}`}>
                {armado === d.id ? <span>Apagar?</span> : <Ic n="trash" s={26} />}
              </button>
            </div>))}</div>
        </>}
    </div>
  );
}

const reais = (v) => (v == null || v === "" ? "" : `R$ ${Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
function Notas({ dados, urls, setFolha, escolher, lerQr, esperandoQr }) {
  const ano = String(new Date().getFullYear());
  const doAno = dados.notas.filter((n) => (n.data || "").startsWith(ano));
  const total = doAno.reduce((a, n) => a + (Number(n.valor_total) || 0), 0);
  return <>
    <div className="dois">
      <button className="drop s-med" style={{ background: "var(--cb)", color: "var(--c)", borderColor: "color-mix(in srgb, var(--c) 55%, transparent)" }} onClick={() => escolher("nota")}><Ic n="nf" s={30} /> Foto ou arquivo</button>
      <button className="drop s-med" style={{ background: "var(--cb)", color: "var(--c)", borderColor: "color-mix(in srgb, var(--c) 55%, transparent)" }} onClick={lerQr}><Ic n="qr" s={30} /> QR code</button>
    </div>
    {esperandoQr > 0 && !dados.notas.some((n) => n.leitura === "lendo") && (
      <div className="item s-med" style={{ alignItems: "center" }}>
        <span className="spin" />
        <div className="body"><span className="t1">Esperando a nota…</span><span className="t2">O atalho "{ATALHO}" lê o QR code e manda a nota para cá.</span></div>
        <a className="mini" href={ATALHO_URL} style={{ display: "flex", alignItems: "center" }}>De novo</a>
      </div>
    )}
    {doAno.length > 0 && <p className="t2" style={{ margin: "4px 4px 0" }}>Em {ano}: <b>{reais(total)}</b> em {doAno.length} nota{doAno.length > 1 ? "s" : ""}</p>}
    {!dados.ok ? <p className="loading">Carregando…</p> : dados.notas.length ? (
      <div className="list">{dados.notas.map((n) => (
        <button key={n.id} className="item s-med" onClick={() => setFolha({ k: "nota", item: n })}>
          <div className="thumb">{n.miniatura_path && urls[n.miniatura_path] ? <img src={urls[n.miniatura_path]} alt="" loading="lazy" /> : <Ic n="nf" s={28} w={1.8} />}</div>
          <div className="body">
            {n.leitura === "lendo" ? <span className="t2" style={{ display: "flex", gap: 6, alignItems: "center" }}><span className="spin" /> Lendo a nota…</span> : <>
              <span className="t1">{n.farmacia || "Farmácia"}</span>
              <span className="t2"><b>{fmtData(n.data) || "Sem data"}</b>{n.valor_total != null && <> · <b>{reais(n.valor_total)}</b></>}</span>
              {(n.itens || []).length > 0 && <span className="t2">{n.itens.map((i) => i.nome).slice(0, 3).join(", ")}{n.itens.length > 3 ? ` e mais ${n.itens.length - 3}` : ""}</span>}
              {n.leitura === "erro" && <span className="t2">Não consegui ler. Toque para preencher</span>}
            </>}
          </div>
        </button>))}</div>
    ) : <Vazio icon="nf" titulo="Nenhuma nota" texto="Tire uma foto do cupom da farmácia ou arraste o PDF. O app lê farmácia, data, valor e remédios." />}
  </>;
}

function Remedios({ dados, urls, filtro, setFiltro, ir, setFolha, parar, voltar, escolher, lerQr, esperandoQr }) {
  const uso = filtro.med === "uso";
  const notas = filtro.med === "notas";
  const lista = dados.remedios.filter((r) => r.ativo === uso);
  return (
    <div className="wrap s-med">
      <Cab titulo="Remédios" ir={ir} direita={<button className="iconbtn prim" onClick={() => (notas ? escolher("nota") : setFolha({ k: "remedio" }))} aria-label={notas ? "Adicionar nota da farmácia" : "Adicionar remédio"}><Ic n="plus" s={30} w={2.4} /></button>} />
      <Chips k="med" filtro={filtro} setFiltro={setFiltro} opcoes={[["uso", "Em uso"], ["antes", "Já usei"], ["notas", "Notas farmácia"]]} />
      {notas ? <Notas dados={dados} urls={urls} setFolha={setFolha} escolher={escolher} lerQr={lerQr} esperandoQr={esperandoQr} /> : !dados.ok ? <p className="loading">Carregando…</p> : lista.length ? (
        <div className="list">{lista.map((r) => (
          <div key={r.id} className="item s-med">
            {r.foto_miniatura_path && urls[r.foto_miniatura_path]
              ? <button className="thumb" style={{ border: 0, padding: 0, width: 64, height: 64 }} onClick={() => setFolha({ k: "remedio", item: r })} aria-label={`Editar ${r.nome}`}><img src={urls[r.foto_miniatura_path]} alt="" /></button>
              : <button className="ico md" onClick={() => setFolha({ k: "remedio", item: r })} aria-label={`Editar ${r.nome}`}><Ic n="pill" s={30} /></button>}
            <button className="body" onClick={() => setFolha({ k: "remedio", item: r })}>
              <span className="t1">{r.nome}</span>
              {r.dose && <span className="t2"><b>{r.dose}</b></span>}
              <span className="t2" style={{ display: "flex", gap: 6, alignItems: "center" }}><Ic n="clock" s={16} w={2.2} /> {r.ativo ? (r.horario || "Sem horário") : `Parou em ${fmtData(r.parou_em) || "—"}`}</span>
            </button>
            <button className="mini" onClick={() => (r.ativo ? parar(r) : voltar(r))}>{r.ativo ? "Parei" : "Voltei"}</button>
          </div>
        ))}</div>
      ) : uso ? (
        <Vazio icon="pill" titulo="Nenhum remédio em uso" texto="Adicione à mão ou salve uma receita: os remédios dela entram aqui.">
          <button className="primary" onClick={() => setFolha({ k: "remedio" })}><Ic n="plus" s={24} /> Adicionar remédio</button>
        </Vazio>
      ) : <Vazio icon="pill" titulo="Nada por aqui" texto="Quando você tocar em “Parei” num remédio, ele aparece aqui." />}
    </div>
  );
}

function Historico({ dados, ir, setFolha }) {
  const sec = (titulo, k, label) => (
    <div className="hdr" style={{ paddingTop: 4 }}><h2 className="grow">{titulo}</h2>
      <button className="iconbtn sm" onClick={() => setFolha({ k })} aria-label={label}><Ic n="plus" s={22} w={2.4} /></button></div>
  );
  return (
    <div className="wrap s-his">
      <Cab titulo="Histórico" ir={ir} />
      {sec("Doenças atuais", "doenca", "Adicionar doença")}
      {dados.doencas.length ? <div className="list">{dados.doencas.map((d) => (
        <button key={d.id} className="item" onClick={() => setFolha({ k: "doenca", item: d })}>
          <div className="ico md"><Ic n="heart" s={28} /></div>
          <div className="body"><span className="t1">{d.nome}</span>{d.desde && <span className="t2">Desde {d.desde}</span>}</div>
        </button>))}</div> : <p className="note">Nenhuma doença cadastrada.</p>}
      {sec("Operações", "cirurgia", "Adicionar operação")}
      {dados.cirurgias.length ? <div className="list">{dados.cirurgias.map((c) => (
        <button key={c.id} className="item" onClick={() => setFolha({ k: "cirurgia", item: c })}>
          <div className="yr">{c.ano || "—"}</div>
          <div className="body"><span className="t1">{c.nome}</span>{c.hospital && <span className="t2">{c.hospital}</span>}</div>
        </button>))}</div> : <p className="note">Nenhuma operação cadastrada.</p>}
      <button className="primary dark" style={{ marginTop: 8 }} onClick={() => ir("resumo")}><Ic n="print" s={26} /> Resumo para o médico</button>
    </div>
  );
}

// Quem não usa o Drive guarda a foto original no próprio iPhone (vai para o app Fotos).
async function salvarNoIphone(file) {
  const nome = /\.[a-z0-9]{2,5}$/i.test(file.name || "") ? file.name : `documento-${hoje()}.jpg`;
  const f = file.name === nome ? file : new File([file], nome, { type: file.type || "image/jpeg" });
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return true; } catch (e) { return false; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}

function Novo({ n, setN, salvar, cancelar, escolher, toast }) {
  if (!n) return null;
  const f = n.form, cat = f.categoria;
  const set = (k, v) => setN((x) => ({ ...x, form: { ...x.form, [k]: v, [k + "_tocado"]: true } }));
  const fld = (id, label, type = "text", ph = "") => (
    <div className="fld"><label htmlFor={`f-${id}`}>{label}</label>
      <input id={`f-${id}`} type={type} value={f[id] || ""} placeholder={ph} autoComplete="off" onChange={(e) => set(id, e.target.value)} /></div>
  );
  const seg = (k, v, l) => <button key={v} aria-pressed={f[k] === v} onClick={() => set(k, v)}>{l}</button>;
  let st = null;
  const pags = n.paginas > 1 ? ` (${n.paginas} páginas)` : "";
  if (n.status === "preparando" || n.status === "enviando") st = <span className="pill"><span className="spin" /> {n.paginas > 1 ? `Juntando ${n.paginas} páginas…` : "Enviando…"}</span>;
  else if (n.status === "lendo") st = <span className="pill"><span className="spin" /> Lendo o documento…</span>;
  else if (n.status === "pronto") st = <span className="pill"><Ic n="check" s={16} w={2.6} /> Lido automaticamente{pags}</span>;
  else if (n.status === "manual") st = <span className="pill"><Ic n="edit" s={16} w={2.2} /> Não consegui ler. Preencha</span>;
  const pronto = ["pronto", "manual"].includes(n.status);
  return (
    <div className={`wrap ${cat === "exame" ? "s-exa" : "s-rec"}`} style={{ paddingBottom: 40 }}>
      <Cab titulo="Novo documento" fechar onVoltar={cancelar} />
      {n.status === "erro" ? <>
        <div className="warnbox">{n.erro}</div>
        <button className="primary" onClick={() => escolher(cat === "exame" ? "exame" : "auto")}><Ic n="upload" s={24} /> Escolher de novo</button>
      </> : <>
        <div className="preview">{n.previewUrl ? <img src={n.previewUrl} alt="Documento enviado" /> : <Ic n={n.ehPdf ? "doc" : "camera"} s={48} w={1.6} />}<div className="status">{st}</div></div>
        {n.file && <button className="ghost" onClick={async () => { if (await salvarNoIphone(n.file)) { setN((x) => x && { ...x, noIphone: true }); toast("Foto guardada no iPhone"); } }}>
          <Ic n={n.noIphone ? "check" : "baixar"} s={24} w={2.2} /> {n.noIphone ? "Foto guardada no iPhone" : "Salvar foto no iPhone"}</button>}
        <div className="seg" role="group" aria-label="Tipo de documento">{seg("categoria", "receita", "Receita")}{seg("categoria", "pedido", "Pedido")}{seg("categoria", "exame", "Exame")}</div>
        <div className="form">
          {cat === "exame" ? <>
            {fld("exame_nome", "Nome do exame", "text", "Ex.: Hemograma completo")}
            {fld("local", "Laboratório ou hospital")}
            <div className="row2">{fld("data", "Data", "date")}
              <div className="fld"><label>Tipo</label><div className="seg" style={{ padding: 3 }}>{seg("exame_tipo", "lab", "Lab")}{seg("exame_tipo", "img", "Imagem")}</div></div></div>
          </> : <>
            {fld("medico", "Médico", "text", "Dr. ou Dra.")}
            <div className="fld"><label htmlFor="f-especialidade">Especialidade</label>
              <input id="f-especialidade" list="especialidades" value={f.especialidade || ""} placeholder="Ex.: Cardiologista" autoComplete="off" onChange={(e) => set("especialidade", e.target.value)} /></div>
            <div className="row2">{fld("crm", "CRM", "text", "UF 000000")}{fld("data", "Data", "date")}</div>
          </>}
        </div>
        {cat === "receita" && n.remedios.length > 0 && <>
          <h2>Adicionar à lista de remédios</h2>
          <div className="list s-med">{n.remedios.map((m, i) => (
            <button key={i} className="check" aria-pressed={m.add} onClick={() => setN((x) => ({ ...x, remedios: x.remedios.map((r, j) => (j === i ? { ...r, add: !r.add } : r)) }))}>
              <span className="box">{m.add && <Ic n="check" s={18} w={3} />}</span>
              <span style={{ display: "flex", flexDirection: "column" }}><span className="t1" style={{ fontSize: 16 }}>{m.nome}</span>
                <span className="t2">{[m.dose, m.horario].filter(Boolean).join(" · ")}</span></span>
            </button>))}</div>
        </>}
        {cat === "pedido" && n.pedidos.length > 0 && <><h2>Exames pedidos</h2>
          <div className="chips">{n.pedidos.map((p, i) => <span key={i} className="badge s-exa" style={{ fontSize: 14, padding: "6px 12px" }}>{p}</span>)}</div></>}
        <button className="primary" onClick={salvar} disabled={!pronto || n.salvando}>
          {n.salvando ? <><span className="spin" /> Salvando…</> : pronto ? <><Ic n="check" s={26} w={2.6} /> Salvar</> : <><span className="spin" /> Aguarde a leitura…</>}
        </button>
      </>}
    </div>
  );
}

function Lote({ lote, fechar, abrir }) {
  if (!lote) return null;
  const its = lote.itens, total = its.length;
  const feitos = its.filter((x) => ["salvo", "sem-leitura", "erro"].includes(x.status)).length;
  const acabou = feitos === total;
  const salvos = its.filter((x) => x.status !== "erro").length;
  const linha = (x) => {
    if (x.status === "salvo") return <><Ic n="check" s={16} w={2.6} /> Salvo{x.data ? ` · ${fmtData(x.data)}` : ""}</>;
    if (x.status === "sem-leitura") return <><Ic n="edit" s={16} w={2.2} /> Salvo, mas não consegui ler. Toque para preencher</>;
    if (x.status === "erro") return <>Não entrou: {x.motivo}</>;
    if (x.status === "fila") return <>Na fila</>;
    return <><span className="spin" /> {x.status === "lendo" ? "Lendo…" : "Enviando…"}</>;
  };
  return (
    <div className={`wrap ${lote.destino === "exames" || lote.destino === "fitmass" ? "s-exa" : "s-rec"}`} style={{ paddingBottom: 40 }}>
      <header className="hdr"><h1 className="grow">{acabou ? `${salvos} de ${total} salvos` : `Salvando ${feitos} de ${total}…`}</h1></header>
      <div className="list" style={{ marginTop: 16 }}>{its.map((x) => (
        <button key={x.id} className="item" disabled={x.status !== "sem-leitura" && x.status !== "salvo"} onClick={() => abrir(x.id)}>
          <div className="thumb">{x.previewUrl ? <img src={x.previewUrl} alt="" /> : <Ic n="doc" s={28} w={1.8} />}</div>
          <span className="body"><span className="t1">{x.titulo || x.nome}</span><span className="t2" style={{ display: "flex", alignItems: "center", gap: 6 }}>{linha(x)}</span></span>
        </button>))}</div>
      <button className="primary" style={{ marginTop: 20 }} onClick={fechar} disabled={!acabou}>
        {acabou ? <><Ic n="check" s={26} w={2.6} /> Pronto</> : <><span className="spin" /> Salvando…</>}
      </button>
    </div>
  );
}

/* Nota fiscal / comprovante: um quadrado grande. Vazio: toca (foto ou arquivo) ou arrasta. Cheio: toca para abrir. */
function Anexo({ tipo, rotulo, icon, doc, user, urls, toast, carregar, ax }) {
  const inp = useRef(null);
  const [ocupado, setOcupado] = useState(false);
  const [sobre, setSobre] = useState(false);
  const [armado, setArmado] = useState(false);
  async function remover(a) {
    const inbox = [a.original_path, a.leitura_path].filter(Boolean);
    if (inbox.length) await supabase.storage.from("saude-inbox").remove(inbox);
    if (a.miniatura_path) await supabase.storage.from("saude-miniaturas").remove([a.miniatura_path]);
    await supabase.from("saude_anexos").delete().eq("id", a.id);
  }
  async function enviarAnexo(file) {
    if (!file || ocupado) return;
    const ehPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
    const ehImg = (file.type || "").startsWith("image/") || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name || "");
    if (!ehPdf && !ehImg) { toast("Envie uma foto ou um PDF."); return; }
    if (file.size > 30 * 1024 * 1024) { toast("Arquivo grande demais (máximo 30 MB)."); return; }
    setOcupado(true);
    try {
      if (ax) await remover(ax);
      const id = crypto.randomUUID(), uid = user.id;
      const mini = ehPdf ? await capaDoPdf(file, MINI) : await paraJpeg(file, MINI, 0.8);
      const ext = ehPdf ? "pdf" : extDe(file);
      const mime = ehPdf ? "application/pdf" : (file.type || "image/jpeg");
      const ler = ehPdf ? null : await paraJpeg(file, 2000);
      const paths = { miniatura_path: `${uid}/ax-${id}.jpg`, original_path: `${uid}/ax-${id}.${ext}`, leitura_path: ler ? `${uid}/ax-${id}-ler.jpg` : null };
      const u1 = await supabase.storage.from("saude-miniaturas").upload(paths.miniatura_path, mini, { contentType: "image/jpeg" });
      const u2 = await supabase.storage.from("saude-inbox").upload(paths.original_path, file, { contentType: mime });
      const u3 = ler ? await supabase.storage.from("saude-inbox").upload(paths.leitura_path, ler, { contentType: "image/jpeg" }) : { error: null };
      if (u1.error || u2.error || u3.error) throw new Error("upload");
      const ins = await supabase.from("saude_anexos").insert({ id, documento_id: doc.id, tipo, arquivo_mime: mime, ...paths, leitura: "lendo" });
      if (ins.error) throw new Error("insert");
      await carregar();
      toast(`${rotulo} salva`);
      supabase.functions.invoke("saude-documento", { body: { action: "anexo", id } }).then(() => carregar()).catch(() => {});
    } catch (e) { toast("Não consegui enviar. Tente de novo."); }
    setOcupado(false);
  }
  async function abrir() {
    if (ax.drive_link) { window.open(ax.drive_link, "_blank", "noopener"); return; }
    if (!ax.original_path) return;
    const w = window.open("", "_blank");
    const { data } = await supabase.storage.from("saude-inbox").createSignedUrl(ax.original_path, 3600);
    if (data && w) w.location = data.signedUrl; else if (w) w.close();
  }
  const tirar = async (e) => { e.stopPropagation(); if (!armado) { setArmado(true); setTimeout(() => setArmado(false), 3000); return; } setOcupado(true); await remover(ax); await carregar(); setOcupado(false); setArmado(false); toast("Removido"); };
  const mini = ax?.miniatura_path && urls[ax.miniatura_path];
  const dnd = {
    onDragOver: (e) => { e.preventDefault(); e.stopPropagation(); setSobre(true); },
    onDragLeave: () => setSobre(false),
    onDrop: (e) => { e.preventDefault(); e.stopPropagation(); setSobre(false); document.body.classList.remove("dragging"); const f = e.dataTransfer?.files?.[0]; if (f) enviarAnexo(f); },
  };
  return (
    <div className={`anexo ${ax ? "cheio" : ""} ${sobre ? "sobre" : ""}`} {...dnd}>
      <input ref={inp} type="file" accept="image/*,application/pdf" className="sr" tabIndex={-1} aria-hidden="true" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; enviarAnexo(f); }} />
      <button className="anexo-btn" onClick={() => (ax ? abrir() : inp.current?.click())} disabled={ocupado} aria-label={ax ? `Abrir ${rotulo.toLowerCase()}` : `Adicionar ${rotulo.toLowerCase()}`}>
        {ocupado ? <span className="spin" /> : ax ? (mini ? <img src={mini} alt="" /> : <Ic n={icon} s={40} w={1.8} />) : <Ic n={icon} s={40} w={1.8} />}
        <span className="anexo-rot">{ax && !ocupado && <Ic n="check" s={16} w={3} />}{rotulo}</span>
      </button>
      {ax && <ValorAnexo ax={ax} toast={toast} carregar={carregar} />}
      {ax && !ocupado && <button className={`anexo-x ${armado ? "armed" : ""}`} onClick={tirar} aria-label={armado ? "Toque de novo para remover" : `Remover ${rotulo.toLowerCase()}`}><Ic n={armado ? "trash" : "close"} s={18} w={2.6} /></button>}
    </div>
  );
}

const paraNumero = (txt) => { const t = String(txt || "").replace(/[^0-9.,]/g, ""); const n = parseFloat(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t); return Number.isFinite(n) ? Math.round(n * 100) / 100 : null; };
function ValorAnexo({ ax, toast, carregar }) {
  const fmt = (v) => (v == null ? "" : Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const [v, setV] = useState(fmt(ax.valor));
  useEffect(() => setV(fmt(ax.valor)), [ax.valor]); // eslint-disable-line
  const salvar = async () => {
    const n = paraNumero(v);
    if (n === (ax.valor == null ? null : Number(ax.valor))) return;
    const { error } = await supabase.from("saude_anexos").update({ valor: n, leitura: "pronto" }).eq("id", ax.id);
    if (error) { toast("Não deu para salvar o valor."); return; }
    toast("Valor salvo"); carregar();
  };
  if (ax.leitura === "lendo") return <div className="valor-anexo lendo"><span className="spin" /> Lendo valor…</div>;
  return <label className="valor-anexo"><span>R$</span><input inputMode="decimal" value={v} placeholder="0,00" onChange={(e) => setV(e.target.value)} onBlur={salvar} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} aria-label="Valor pago" /></label>;
}

/* Gastos do ano: farmácia (notas), consultas (receitas) e exames (pedidos). NF vale mais que o comprovante para não contar duas vezes. */
function gastosDoAno(dados, ano) {
  const g = { farmacia: 0, consultas: 0, exames: 0 };
  for (const n of dados.notas) if ((n.data || String(n.created_at)).startsWith(ano)) g.farmacia += Number(n.valor_total) || 0;
  const porDoc = {};
  for (const a of dados.anexos) {
    if (a.valor == null) continue;
    const atual = porDoc[a.documento_id];
    if (!atual || (atual.tipo === "pagamento" && a.tipo === "nf")) porDoc[a.documento_id] = a;
  }
  for (const [docId, a] of Object.entries(porDoc)) {
    const d = dados.docs.find((x) => x.id === docId);
    if (!d) continue;
    if (!(a.data || d.data || String(a.created_at)).startsWith(ano)) continue;
    if (d.categoria === "pedido" || d.categoria === "exame") g.exames += Number(a.valor); else g.consultas += Number(a.valor);
  }
  return g;
}
function Gastos({ dados, ir, setFiltro }) {
  const ano = String(new Date().getFullYear());
  const g = gastosDoAno(dados, ano);
  const total = g.farmacia + g.consultas + g.exames;
  const linha = (icon, cls, label, v, onClick) => (
    <button className={`gasto ${cls}`} onClick={onClick}><span className="ico sm"><Ic n={icon} s={24} /></span><span className="grow">{label}</span><b>{reais(v)}</b></button>
  );
  return (
    <div className="gastos">
      <div className="gastos-top"><span>Gastos com saúde em {ano}</span><b>{reais(total)}</b></div>
      {linha("pill", "s-med", "Farmácia", g.farmacia, () => { setFiltro((x) => ({ ...x, med: "notas" })); ir("remedios"); })}
      {linha("doc", "s-rec", "Consultas", g.consultas, () => { setFiltro((x) => ({ ...x, rec: "receita" })); ir("receitas"); })}
      {linha("flask", "s-exa", "Exames", g.exames, () => { setFiltro((x) => ({ ...x, rec: "pedido" })); ir("receitas"); })}
    </div>
  );
}

function Detalhe({ doc, urls, fechar, toast, carregar, apagarDoc, dados, user }) {
  const [f, setF] = useState(() => doc ? { categoria: doc.categoria, medico: doc.medico, crm: doc.crm, especialidade: doc.especialidade || "", data: doc.data || "", exame_nome: doc.exame_nome, local: doc.local, exame_tipo: doc.exame_tipo } : null);
  const [armado, setArmado] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [original, setOriginal] = useState(doc?.drive_link || "");
  useEffect(() => {
    if (doc && !doc.drive_link && doc.original_path)
      supabase.storage.from("saude-inbox").createSignedUrl(doc.original_path, 3600).then(({ data }) => data && setOriginal(data.signedUrl));
  }, [doc]);
  if (!doc || !f) return <div className="wrap"><Cab titulo="Documento" onVoltar={fechar} /><p className="note">Este item foi apagado.</p></div>;
  const ex = f.categoria === "exame";
  const fit = ex && f.exame_tipo === "fitmass";
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const fld = (id, label, type = "text") => (
    <div className="fld"><label htmlFor={`d-${id}`}>{label}</label><input id={`d-${id}`} type={type} value={f[id] || ""} autoComplete="off" onChange={(e) => set(id, e.target.value)} /></div>
  );
  const seg = (k, v, l) => <button key={v} aria-pressed={f[k] === v} onClick={() => set(k, v)}>{l}</button>;
  const salvar = async () => {
    setSalvando(true);
    const { error } = await supabase.from("saude_documentos").update({ ...f, data: f.data || null, medico: f.medico.trim(), crm: f.crm.trim(), especialidade: f.categoria === "exame" ? "" : (f.especialidade || "").trim(), exame_nome: f.exame_nome.trim(), local: f.local.trim() }).eq("id", doc.id);
    setSalvando(false);
    if (error) { toast("Não deu para salvar. Tente de novo."); return; }
    toast("Alterações salvas"); fechar(); carregar();
  };
  const apagar = async () => { if (!armado) { setArmado(true); return; } await apagarDoc(doc); fechar(); };
  const mini = doc.miniatura_path && urls[doc.miniatura_path];
  return (
    <div className={`wrap ${ex || f.categoria === "pedido" ? "s-exa" : "s-rec"}`}>
      <Cab titulo={fit ? "FitMass" : ex ? "Exame" : TIPO[f.categoria]} onVoltar={fechar} />
      <div className="detail-img">{mini ? <a href={mini} target="_blank" rel="noopener" aria-label="Ver em tamanho grande" style={{ display: "block", width: "100%" }}><img src={mini} alt="Documento" /></a> : <Ic n="doc" s={48} w={1.6} />}</div>
      {original && <a className="linkbtn" href={original} target="_blank" rel="noopener"><Ic n="ext" s={20} /> {doc.drive_link ? "Abrir o original no Google Drive" : `Abrir ${doc.arquivo_tipo === "pdf" ? "o PDF" : "a foto"} original`}</a>}
      {!fit && <div className="seg">{seg("categoria", "receita", "Receita")}{seg("categoria", "pedido", "Pedido")}{seg("categoria", "exame", "Exame")}</div>}
      <div className="form">
        {fit ? <><div className="row2">{fld("data", "Data", "date")}{fld("local", "Local")}</div>
          {(doc.medidas || []).length > 0 && <div className="fit">{doc.medidas.map((m, i) => <div key={i} className="fit-l"><span>{m.nome}</span><b>{fitValor(m)}</b></div>)}</div>}</>
        : ex ? <>{fld("exame_nome", "Nome do exame")}{fld("local", "Laboratório ou hospital")}
          <div className="row2">{fld("data", "Data", "date")}<div className="fld"><label>Tipo</label><div className="seg" style={{ padding: 3 }}>{seg("exame_tipo", "lab", "Lab")}{seg("exame_tipo", "img", "Imagem")}</div></div></div></>
          : <>{fld("medico", "Médico")}
            <div className="fld"><label htmlFor="d-especialidade">Especialidade</label><input id="d-especialidade" list="especialidades" value={f.especialidade || ""} placeholder="Ex.: Cardiologista" autoComplete="off" onChange={(e) => set("especialidade", e.target.value)} /></div>
            <div className="row2">{fld("crm", "CRM")}{fld("data", "Data", "date")}</div></>}
      </div>
      {!ex && (doc.remedios || []).length > 0 && <><h2>Remédios desta receita</h2><ul style={{ margin: 0, paddingLeft: 20 }}>{doc.remedios.map((m, i) => <li key={i}><b>{m.nome}</b> {[m.dose, m.horario].filter(Boolean).join(" · ")}</li>)}</ul></>}
      {!ex && (doc.pedidos || []).length > 0 && <><h2>Exames pedidos</h2><div className="chips">{doc.pedidos.map((p, i) => <span key={i} className="badge s-exa" style={{ fontSize: 14, padding: "6px 12px" }}>{p}</span>)}</div></>}
      {!ex && <div className="anexos">
        <Anexo tipo="nf" rotulo="Nota fiscal" icon="nf" doc={doc} user={user} urls={urls} toast={toast} carregar={carregar} ax={dados.anexos.find((a) => a.documento_id === doc.id && a.tipo === "nf")} />
        <Anexo tipo="pagamento" rotulo="Pagamento" icon="card" doc={doc} user={user} urls={urls} toast={toast} carregar={carregar} ax={dados.anexos.find((a) => a.documento_id === doc.id && a.tipo === "pagamento")} />
      </div>}
      <button className="primary" onClick={salvar} disabled={salvando}><Ic n="check" s={26} w={2.6} /> Salvar alterações</button>
      <button className={`ghost danger ${armado ? "armed" : ""}`} onClick={apagar}><Ic n="trash" s={22} /> {armado ? "Toque de novo para apagar" : "Apagar"}</button>
      {doc.drive_file_id && <p className="note">Apagar aqui não apaga a cópia guardada no Google Drive.</p>}
    </div>
  );
}

function Resumo({ dados, ir, setFolha, voltarPara }) {
  const p = dados.perfil || {};
  const doencas = dados.doencas;
  const cir = dados.cirurgias;
  const rem = dados.remedios.filter((r) => r.ativo);
  const exames = dados.docs.filter((d) => d.categoria === "exame").sort(porData).slice(0, 8);
  const docs = dados.docs.filter((d) => d.categoria !== "exame").sort(porData).slice(0, 6);
  const ul = (arr, fn, none) => (arr.length ? <ul>{arr.map((x, i) => <li key={i}>{fn(x)}</li>)}</ul> : <p className="none">{none}</p>);
  return (
    <div className="wrap s-rec">
      <div className="no-print"><Cab titulo="Resumo" ir={ir} voltarPara={voltarPara || "home"} /></div>
      <div className="paper">
        <div className="hdr" style={{ padding: 0 }}>
          <img className="paper-logo" src="/emblema.png" alt="" width="56" height="56" />
          <div className="grow"><div className="t1" style={{ fontSize: 20 }}>{p.nome || "Seu nome"}</div><div className="t2">Resumo de saúde · {fmtData(hoje())}</div></div>
          <button className="iconbtn sm no-print" onClick={() => setFolha({ k: "perfil" })} aria-label="Editar seus dados"><Ic n="edit" s={22} /></button>
        </div>
        <dl className="kv"><dt>Nascimento</dt><dd>{fmtData(p.nascimento) || "—"}</dd><dt>Tipo sanguíneo</dt><dd>{p.sangue || "—"}</dd><dt>Alergias</dt><dd>{p.alergias || "—"}</dd></dl>
        <section><h3>Doenças atuais</h3>{ul(doencas, (d) => <><b>{d.nome}</b>{d.desde && ` · desde ${d.desde}`}</>, "Nenhuma cadastrada")}</section>
        <section><h3>Operações</h3>{ul(cir, (c) => <>{c.ano && `${c.ano} · `}<b>{c.nome}</b>{c.hospital && ` · ${c.hospital}`}</>, "Nenhuma cadastrada")}</section>
        <section><h3>Remédios em uso</h3>{ul(rem, (m) => <><b>{m.nome}</b>{m.dose && ` · ${m.dose}`}{m.horario && ` · ${m.horario}`}</>, "Nenhum")}</section>
        <section><h3>Últimos exames</h3>{ul(exames, (e) => <>{fmtData(e.data) || "s/ data"} · <b>{e.exame_nome || "Exame"}</b>{e.local && ` · ${e.local}`}</>, "Nenhum")}</section>
        <section><h3>Últimas receitas e pedidos</h3>{ul(docs, (d) => <>{fmtData(d.data) || "s/ data"} · {TIPO[d.categoria]} · <b>{d.medico || "—"}</b>{d.especialidade && ` (${d.especialidade})`}{d.crm && ` · CRM ${d.crm}`}</>, "Nenhum")}</section>
      </div>
      <button className="primary no-print" onClick={() => window.print()}><Ic n="print" s={26} /> Imprimir</button>
      <TrocarSenha />
      <button className="ghost no-print" onClick={() => supabase.auth.signOut()}><Ic n="logout" s={22} /> Sair da conta</button>
    </div>
  );
}

const FOLHAS = {
  remedio: { tabela: "saude_remedios", titulo: ["Novo remédio", "Editar remédio"], campos: [["nome", "Nome"], ["dose", "Dose", "Ex.: 50 mg · 1 comprimido"], ["horario", "Quando tomar"]], cls: "s-med" },
  doenca: { tabela: "saude_doencas", titulo: ["Nova doença", "Editar doença"], campos: [["nome", "Doença"], ["desde", "Desde (ano)", "Ex.: 2019", "numeric"]], cls: "s-his" },
  cirurgia: { tabela: "saude_cirurgias", titulo: ["Nova operação", "Editar operação"], campos: [["nome", "Operação"], ["ano", "Ano", "Ex.: 2015", "numeric"], ["hospital", "Hospital"]], cls: "s-his" },
  nota: { tabela: "saude_notas", titulo: ["Nota da farmácia", "Nota da farmácia"], campos: [["farmacia", "Farmácia"], ["data", "Data", "", "date"], ["valor_total", "Valor total (R$)", "Ex.: 154,90", "decimal"]], cls: "s-med" },
  perfil: { tabela: "saude_perfil", titulo: ["Seus dados", "Seus dados"], campos: [["nome", "Nome completo"], ["nascimento", "Nascimento", "", "date"], ["sangue", "Tipo sanguíneo", "Ex.: O+"], ["alergias", "Alergias", "Ex.: dipirona, ou nenhuma"]], cls: "s-rec" },
};
function Folha({ folha, setFolha, dados, toast, carregar, user, urls }) {
  const cfg = FOLHAS[folha.k];
  const fonte = folha.k === "perfil" ? (dados.perfil || {}) : (folha.item || {});
  const [f, setF] = useState(() => Object.fromEntries(cfg.campos.map(([id]) => [id, fonte[id] != null ? (folha.k === "nota" && id === "valor_total" ? String(fonte[id]).replace(".", ",") : String(fonte[id])) : ""])));
  const [armado, setArmado] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const editando = folha.k === "perfil" || !!folha.item;
  // Foto da embalagem (só remédio): { miniatura_path, original_path, url, status: "enviando"|"lendo"|"pronto"|"erro" }
  const [foto, setFoto] = useState(null);
  const fotoRef = useRef(null);
  const tocado = useRef({});
  const salvo = useRef(false);
  const descartarFoto = (ft) => {
    if (!ft) return;
    if (ft.original_path) supabase.storage.from("saude-inbox").remove([ft.original_path]);
    if (ft.miniatura_path) supabase.storage.from("saude-miniaturas").remove([ft.miniatura_path]);
    if (ft.url) URL.revokeObjectURL(ft.url);
  };
  const fechar = () => { if (!salvo.current) descartarFoto(foto); setFolha(null); };
  async function tirarFoto(file) {
    if (!file) return;
    const ehImg = (file.type || "").startsWith("image/") || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name || "");
    if (!ehImg) { toast("Envie uma foto."); return; }
    descartarFoto(foto);
    const k = crypto.randomUUID(), uid = user.id;
    const nv = { miniatura_path: `${uid}/rm-${k}.jpg`, original_path: `${uid}/rm-${k}.jpg`, status: "enviando", url: "" };
    setFoto(nv);
    try {
      const mini = await paraJpeg(file, MINI, 0.8);
      const grande = await paraJpeg(file, 2000);
      setFoto((x) => x && x.original_path === nv.original_path ? { ...x, url: URL.createObjectURL(mini) } : x);
      const u1 = await supabase.storage.from("saude-miniaturas").upload(nv.miniatura_path, mini, { contentType: "image/jpeg" });
      const u2 = await supabase.storage.from("saude-inbox").upload(nv.original_path, grande, { contentType: "image/jpeg" });
      if (u1.error || u2.error) throw new Error("upload");
      setFoto((x) => x && x.original_path === nv.original_path ? { ...x, status: "lendo" } : x);
      const { data, error } = await supabase.functions.invoke("saude-documento", { body: { action: "ler_remedio", path: nv.original_path } });
      const rm = !error && data?.ok ? data.remedio : null;
      if (rm) setF((x) => ({ ...x, nome: tocado.current.nome && x.nome ? x.nome : (rm.nome || x.nome), dose: tocado.current.dose && x.dose ? x.dose : (rm.dose || x.dose) }));
      setFoto((x) => x && x.original_path === nv.original_path ? { ...x, status: rm && rm.nome ? "pronto" : "manual" } : x);
    } catch (e) {
      setFoto((x) => x && x.original_path === nv.original_path ? { ...x, status: "erro" } : x);
      toast("Não consegui enviar a foto. Tente de novo.");
    }
  }
  useEffect(() => { const k = (e) => e.key === "Escape" && fechar(); document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); });
  const salvar = async () => {
    const v = Object.fromEntries(Object.entries(f).map(([k, x]) => [k, String(x || "").trim()]));
    if (folha.k !== "perfil" && folha.k !== "nota" && !v.nome) { toast("Preencha o nome."); return; }
    if (folha.k === "nota") {
      v.data = v.data || null;
      const t = v.valor_total.replace(/[^0-9.,]/g, "");
      const n = parseFloat(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
      v.valor_total = Number.isFinite(n) ? n : null;
      v.leitura = "pronto";
    }
    if (folha.k === "perfil") v.nascimento = v.nascimento || null;
    if (folha.k === "remedio" && foto && foto.status !== "enviando" && foto.status !== "erro") {
      if (foto.status === "lendo") { toast("Aguarde a leitura da foto."); return; }
      Object.assign(v, { foto_miniatura_path: foto.miniatura_path, foto_original_path: foto.original_path, foto_drive_id: null, foto_drive_link: null });
    }
    setSalvando(true);
    let r;
    if (folha.k === "perfil") {
      const { data: s } = await supabase.auth.getSession();
      r = await supabase.from("saude_perfil").upsert({ user_id: s.session.user.id, ...v, updated_at: new Date().toISOString() });
    }
    else if (folha.item) r = await supabase.from(cfg.tabela).update(v).eq("id", folha.item.id);
    else r = await supabase.from(cfg.tabela).insert(v).select("id").single();
    setSalvando(false);
    if (r.error) { toast("Não deu para salvar. Tente de novo."); return; }
    if (v.foto_original_path) {
      const old = folha.item;
      if (old?.foto_miniatura_path && old.foto_miniatura_path !== v.foto_miniatura_path) supabase.storage.from("saude-miniaturas").remove([old.foto_miniatura_path]);
      if (old?.foto_original_path) supabase.storage.from("saude-inbox").remove([old.foto_original_path]);
      const rid = folha.item ? folha.item.id : r.data?.id;
      if (rid) supabase.functions.invoke("saude-documento", { body: { action: "remedio_drive", id: rid } }).then(() => carregar()).catch(() => {});
    }
    salvo.current = true;
    toast("Salvo"); fechar(); carregar();
  };
  const apagar = async () => {
    if (!armado) { setArmado(true); return; }
    await supabase.from(cfg.tabela).delete().eq("id", folha.item.id);
    if (folha.k === "nota") {
      if (folha.item.miniatura_path) supabase.storage.from("saude-miniaturas").remove([folha.item.miniatura_path]);
      const inbox = [folha.item.original_path, folha.item.leitura_path].filter(Boolean);
      if (inbox.length) supabase.storage.from("saude-inbox").remove(inbox);
    }
    if (folha.k === "remedio") {
      if (folha.item.foto_miniatura_path) supabase.storage.from("saude-miniaturas").remove([folha.item.foto_miniatura_path]);
      if (folha.item.foto_original_path) supabase.storage.from("saude-inbox").remove([folha.item.foto_original_path]);
    }
    toast("Apagado"); fechar(); carregar();
  };
  return (
    <div className="overlay">
      <button className="backdrop" onClick={fechar} aria-label="Fechar" />
      <div className={`sheet ${cfg.cls}`} role="dialog" aria-modal="true" aria-label={cfg.titulo[editando ? 1 : 0]}>
        <div className="grab" />
        <div className="hdr" style={{ padding: 0 }}><h1 className="grow" style={{ fontSize: 24 }}>{cfg.titulo[editando ? 1 : 0]}</h1>
          <button className="iconbtn sm" onClick={fechar} aria-label="Fechar"><Ic n="close" s={22} w={2.2} /></button></div>
        {folha.k === "remedio" && (() => {
          const fotoUrl = foto?.url || (folha.item?.foto_miniatura_path && urls[folha.item.foto_miniatura_path]) || "";
          const link = !foto && folha.item?.foto_drive_link;
          const st = foto?.status;
          return <div className="embalagem">
            <input ref={fotoRef} type="file" accept="image/*" className="sr" tabIndex={-1} aria-hidden="true" onChange={(e) => { const fl = e.target.files?.[0]; e.target.value = ""; tirarFoto(fl); }} />
            <button className={`embalagem-btn ${fotoUrl ? "cheio" : ""}`} onClick={() => fotoRef.current?.click()} aria-label={fotoUrl ? "Trocar foto da embalagem" : "Foto da embalagem"}>
              {fotoUrl ? <img src={fotoUrl} alt="Embalagem" /> : <Ic n="camera" s={44} w={1.8} />}
              <span className="embalagem-rot">
                {st === "enviando" ? <><span className="spin" /> Enviando…</>
                  : st === "lendo" ? <><span className="spin" /> Lendo a embalagem…</>
                  : st === "pronto" ? <><Ic n="check" s={16} w={3} /> Lido. Confira</>
                  : st === "manual" ? <><Ic n="edit" s={16} w={2.2} /> Não consegui ler. Preencha</>
                  : fotoUrl ? <><Ic n="camera" s={16} w={2.2} /> Trocar foto</> : "Foto da embalagem"}
              </span>
            </button>
            {link && <a className="linkbtn" href={link} target="_blank" rel="noopener"><Ic n="ext" s={18} /> Ver foto no Google Drive</a>}
          </div>;
        })()}
        {folha.k === "nota" && folha.item && <>
          <div className="detail-img" style={{ minHeight: 140 }}>{folha.item.miniatura_path && urls[folha.item.miniatura_path] ? <img src={urls[folha.item.miniatura_path]} alt="Nota" style={{ maxHeight: 260 }} /> : <Ic n="nf" s={44} w={1.6} />}</div>
          {folha.item.drive_link && <a className="linkbtn" href={folha.item.drive_link} target="_blank" rel="noopener"><Ic n="ext" s={18} /> Abrir a nota no Google Drive</a>}
        </>}
        <div className="form">{cfg.campos.map(([id, label, ph, tipo]) => (
          <div className="fld" key={id}><label htmlFor={`s-${id}`}>{label}</label>
            <input id={`s-${id}`} type={tipo === "date" ? "date" : "text"} inputMode={tipo === "numeric" ? "numeric" : tipo === "decimal" ? "decimal" : undefined} value={f[id]} placeholder={ph || ""} autoComplete="off"
              autoFocus={id === "nome" && !editando && folha.k !== "remedio"} onChange={(e) => { tocado.current[id] = true; setF((x) => ({ ...x, [id]: e.target.value })); }} /></div>))}</div>
        {folha.k === "nota" && (folha.item?.itens || []).length > 0 && <><h2 style={{ margin: "4px 0 0" }}>Itens</h2>
          <ul className="itens-nota">{folha.item.itens.map((i, k) => <li key={k}><span>{i.qtd && i.qtd !== 1 ? `${i.qtd}× ` : ""}{i.nome}</span><b>{reais(i.valor)}</b></li>)}</ul></>}
        {folha.k === "remedio" && <div className="chips">{HORARIOS.map((h) => <button key={h} className="chip" aria-pressed={f.horario === h} onClick={() => setF((x) => ({ ...x, horario: h }))}>{h}</button>)}</div>}
        <button className="primary" onClick={salvar} disabled={salvando || foto?.status === "enviando" || foto?.status === "lendo"}><Ic n="check" s={26} w={2.6} /> Salvar</button>
        {folha.item && <button className={`ghost danger ${armado ? "armed" : ""}`} onClick={apagar}><Ic n="trash" s={22} /> {armado ? "Toque de novo para apagar" : "Apagar"}</button>}
      </div>
    </div>
  );
}
