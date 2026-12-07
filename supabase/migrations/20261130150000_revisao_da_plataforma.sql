-- Revisão da plataforma: um contador que sobe a cada gravação em plataforma_documentos.
--
-- O cliente (src/plataforma/db) consulta /api/db a cada 8 s. Com a revisão, a API responde
-- 304 quando nada mudou, lendo só a linha de plataforma_meta, em vez de devolver o banco inteiro.
--
-- O contador é atualizado dentro da mesma transação da gravação, na linha única de
-- plataforma_meta. A trava dessa linha põe as gravações em fila, então nenhuma
-- gravação confirmada fica sem revisão nova.

alter table public.plataforma_meta add column revisao bigint not null default 0;

create function public.plataforma_nova_revisao() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.plataforma_meta set revisao = revisao + 1 where unica;
  return null;
end;
$$;

create trigger plataforma_documentos_revisao
  after insert or update or delete or truncate on public.plataforma_documentos
  for each statement execute function public.plataforma_nova_revisao();
