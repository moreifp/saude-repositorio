# Saúde Repositório — regras para trabalhar neste repositório

- Português do Brasil em tudo (código, telas, commits, explicações).
- Feito só com o Claude. Nunca usar o Lovable.
- Telas: poucos cliques, pouco texto, ícones grandes, navegação óbvia. Não mudar o visual sem o Fausto pedir.
- Nunca gravar chave, senha ou token no código nem no git. As chaves ficam em `~/evoque/chaves.env.txt` (só no Mac).

## Onde roda
- Front: Cloudflare Workers, SPA estática de `dist/`, em https://saude.evoque.global.
  Publicar: `python3 ~/mnt/evoque/.ferramentas/saude_publicar.py` (build + deploy).
- Back: Supabase do **gerenciador-casa** (ref `zbntjvgbghftpkwcgasr`), separado por prefixo:
  - tabelas `saude_documentos`, `saude_remedios`, `saude_doencas`, `saude_cirurgias`, `saude_perfil`;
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
