-- FitMass (bioimpedância): medição guardada como exame, com as medidas lidas e o controle do e-mail de comparação.
alter table public.saude_documentos drop constraint if exists saude_documentos_exame_tipo_check;
alter table public.saude_documentos add constraint saude_documentos_exame_tipo_check check (exame_tipo = any (array['lab','img','fitmass']));
alter table public.saude_documentos add column if not exists medidas jsonb not null default '[]'::jsonb;
alter table public.saude_documentos add column if not exists fitmass_email_em timestamptz;
alter table public.saude_documentos add column if not exists fitmass_analise text;
