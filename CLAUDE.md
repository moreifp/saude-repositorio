# Saúde Repositório — regras para trabalhar neste repositório

- Português do Brasil em tudo (código, telas, commits, explicações).
- Feito só com o Claude. Nunca usar o Lovable.
- Telas: poucos cliques, pouco texto, ícones grandes, navegação óbvia. Não mudar o visual sem o Fausto pedir.
- Nunca gravar chave, senha ou token no código nem no git. As chaves ficam em `~/evoque/chaves.env.txt` (só no Mac).

## Onde roda
- Front: Cloudflare Workers, SPA estática de `dist/`, em https://saude.evoque.global.
  Publicar: `python3 ~/mnt/evoque/.ferramentas/saude_publicar.py` (build + deploy).
- Back: Supabase do **gerenciador-casa** (ref `zbntjvgbghftpkwcgasr`), separado por prefixo:
  - tabelas `saude_perfil`, `saude_documentos`, `saude_anexos`, `saude_remedios`, `saude_doencas`, `saude_cirurgias`, `saude_notas`, `saude_chaves`;
  - schema versionado em `supabase/migrations/` (base extraída do banco em 24/10/2026; cada mudança no banco ganha um arquivo novo);
  - RLS: cada conta só vê o que é dela (`user_id = auth.uid()`) e só entram as contas da função `saude_dono()`: `fausto.moreira@gmail.com`, `guimaga@gmail.com` e `guimaga@icloud.com` (irmão). Para incluir alguém: `saude_dono()`, `CONTAS` em `src/supabase.js` e `SAUDE_OUTRAS_CONTAS`/`CONTAS` na Edge Function;
  - buckets privados `saude-miniaturas` (miniatura da lista) e `saude-inbox` (original até ir para o Drive);
  - Edge Function `saude-documento` (ler com o Claude, mandar ao Drive, reenviar pendentes).
    Publicar: `python3 ~/mnt/evoque/.ferramentas/saude_funcoes.py`.
- Leitura das fotos/PDFs: API do Claude (`ANTHROPIC_API_KEY`, modelo `claude-sonnet-5-5`).
- Originais: Google Drive do Fausto, pasta "Saúde Repositório/<Receitas | Pedidos de exame | Exames>". Só o Fausto usa o Drive: para as outras contas a função apaga o original depois da leitura e o app oferece "Salvar foto no iPhone" no Novo documento.
- Miniatura guardada no app: JPEG de 1200 px (`MINI` em `App.jsx`). Tocar na imagem do detalhe abre em tamanho grande.
- Login: Google ou e-mail e senha (Supabase Auth do gerenciador-casa). Sem e-mail de recuperação (o Supabase do gerenciador não tem SMTP próprio): senha nova de outra conta é posta pelo Claude via Admin API; dentro do app, Resumo → "Criar ou trocar senha".
- Não mexer em nada do gerenciador-casa que não comece com `saude`.
- Tabela nova: na mesma migration, `grant select, insert, update, delete on public.<tabela> to authenticated, service_role;` (Supabase deixou de dar acesso automático a tabelas novas a partir de 30/10/2026). Novos apps também usam este projeto, cada um com seu prefixo (decisão do Fausto, 20/10).

## Nota da farmácia pelo QR code (atalho do iPhone "Enviar ao Saúde") — mesmo método do Despesas e do Restaurantes
- A Sefaz bloqueia servidores de nuvem: quem lê a página da NFC-e é o atalho **"Enviar ao Saúde"** no app Atalhos (cópia do "Enviar ao Despesas"):
  escaneia o QR → "Obter conteúdo do URL" (GET, User-Agent de Safari) → texto → POST JSON `{k, u, t}` para `…/functions/v1/saude-nfce`.
- Edge Function `saude-nfce` (sem JWT; `saude_funcoes.py` publica com `verify_jwt: False`): a chave `k` em `saude_chaves` identifica a pessoa; 20 notas/hora;
  tira CPF; guarda o texto em `saude-inbox/<user>/<id>.txt` (vai ao Drive pelo "pendentes" do `saude-documento`, ou é apagado para quem não usa o Drive);
  grava em `saude_notas` com `origem = 'qr'`, `qr_link`, `leitura = 'lendo'`, responde na hora e lê com o Claude em segundo plano (`EdgeRuntime.waitUntil`)
  → `leitura = 'pronto'` (ou `'erro'`).
- No app: Remédios → Notas farmácia → **Foto ou arquivo | QR code**. No iPhone, QR code abre o atalho e mostra "Esperando a nota…"; a lista recarrega a
  cada 4 s enquanto espera ou há nota "lendo"; ao terminar, chama "pendentes" (Drive) e avisa "Nota da farmácia salva". Fora do iPhone, QR code abre a
  tela "Nota pelo QR code" (endereço + chave para copiar, "Nova chave").
- Scripts `saude_funcoes.py`/`saude_publicar.py` aceitam `~/mnt/evoque` (Claude) e `~/evoque` (Terminal do Mac).

## FitMass (bioimpedância) — dez/2026
- Exames → botão "FitMass" → tela `FitMass` (view `fitmass`). Cada arquivo é uma medição, lida e salva sozinha (`salvarVarios` com preset `fitmass`).
- `saude_documentos.exame_tipo = 'fitmass'`, `medidas` (jsonb `[{chave, nome, valor, unidade}]`), `fitmass_email_em`, `fitmass_analise`.
- Função `saude-documento`: `ler` usa `INSTRUCAO_FITMASS`; ação `fitmass_email` compara a medição mais recente com a anterior e manda o e-mail pelo Resend (`RESEND_API_KEY`), uma vez por medição.
- SQL no banco: `python3 ~/mnt/evoque/.ferramentas/saude_sql.py "<sql>"`.
