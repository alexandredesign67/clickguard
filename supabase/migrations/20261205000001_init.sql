-- =============================================================================
-- CLICKGUARD — esquema inicial (Etapa 1 / MVP, já preparado para multi-tenant)
-- =============================================================================
-- Princípios:
--   * Todo dado de negócio pertence a um "studio" (o fotógrafo / tenant).
--   * Row Level Security em TODAS as tabelas: só membros do studio enxergam
--     e alteram os dados daquele studio.
--   * Nenhum CPF. Só os dados necessários para a finalidade do sistema.
--   * Mudança de status de ocorrência só via função que valida a transição
--     e registra histórico (nada é "confirmado" automaticamente).
--   * Arquivos em buckets privados, caminho prefixado pelo studio_id.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Tipos
-- -----------------------------------------------------------------------------
create type public.member_role as enum ('owner', 'admin', 'analyst');

create type public.person_status as enum (
  'ativo',            -- possui ocorrências em andamento
  'em_contestacao',   -- contestou alguma ocorrência
  'regularizado',     -- regularizou as ocorrências
  'arquivado'         -- mantido apenas para histórico
);

create type public.incident_status as enum (
  'nova',
  'em_verificacao',
  'confirmada',
  'comunicacao_pendente',
  'notificacao_enviada',
  'regularizada',
  'contestada',
  'encerrada'
);

create type public.purchase_status as enum (
  'nao_verificada',        -- ainda não conferido na Foco Radical
  'nao_localizada',        -- conferido e não há aquisição correspondente
  'localizada',            -- aquisição encontrada (ocorrência improcedente)
  'divergencia_cadastro'   -- possível compra com dados divergentes; conferir
);

create type public.closed_reason as enum (
  'regularizada',
  'improcedente',          -- compra localizada, engano de identificação etc.
  'sem_resposta',
  'outro'
);

create type public.post_platform as enum ('instagram', 'facebook', 'tiktok', 'whatsapp', 'outro');

create type public.evidence_kind as enum (
  'captura_tela',
  'url_publicacao',
  'foto_original',
  'foto_publicada',
  'observacao'
);

create type public.notification_status as enum (
  'rascunho',
  'aprovada',
  'enviada',
  'entregue',
  'falhou',
  'respondida',
  'cancelada'
);

create type public.template_kind as enum (
  'primeira_ocorrencia',
  'reincidencia',
  'regularizacao',
  'personalizado'
);

-- -----------------------------------------------------------------------------
-- Utilitário: updated_at
-- -----------------------------------------------------------------------------
create or replace function public.tg_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Tenancy: studios + membros + perfis
-- -----------------------------------------------------------------------------
create table public.studios (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (char_length(name) between 1 and 120),
  signature       text not null default '' check (char_length(signature) <= 500),
  reply_to_email  text check (reply_to_email is null or reply_to_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  purchase_url    text check (purchase_url is null or purchase_url ~* '^https://'),
  retention_days  integer not null default 1825 check (retention_days between 30 and 3650),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create trigger studios_updated_at before update on public.studios
  for each row execute function public.tg_set_updated_at();

create table public.studio_members (
  studio_id   uuid not null references public.studios (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  role        public.member_role not null default 'analyst',
  created_at  timestamptz not null default now(),
  primary key (studio_id, user_id)
);

create index studio_members_user_idx on public.studio_members (user_id);

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '' check (char_length(full_name) <= 120),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.tg_set_updated_at();

-- Funções de autorização (security definer para não recursar no RLS).
create or replace function public.is_studio_member(p_studio_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.studio_members m
    where m.studio_id = p_studio_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_studio_admin(p_studio_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.studio_members m
    where m.studio_id = p_studio_id
      and m.user_id = (select auth.uid())
      and m.role in ('owner', 'admin')
  );
$$;

revoke all on function public.is_studio_member(uuid) from public, anon;
revoke all on function public.is_studio_admin(uuid) from public, anon;
grant execute on function public.is_studio_member(uuid) to authenticated;
grant execute on function public.is_studio_admin(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Pessoas identificadas (base principal do sistema)
-- -----------------------------------------------------------------------------
create table public.people (
  id                uuid primary key default gen_random_uuid(),
  studio_id         uuid not null references public.studios (id) on delete cascade,
  full_name         text not null check (char_length(full_name) between 1 and 160),
  email             text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  instagram_handle  text check (instagram_handle is null or instagram_handle ~ '^[a-z0-9._]{1,30}$'),
  notes             text not null default '' check (char_length(notes) <= 4000),
  status            public.person_status not null default 'ativo',
  created_by        uuid references auth.users (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Evita duplicidade: mesmo e-mail ou mesmo @ dentro do mesmo studio.
create unique index people_studio_email_uniq
  on public.people (studio_id, lower(email)) where email is not null;
create unique index people_studio_instagram_uniq
  on public.people (studio_id, instagram_handle) where instagram_handle is not null;
create index people_studio_name_idx on public.people (studio_id, lower(full_name));

create trigger people_updated_at before update on public.people
  for each row execute function public.tg_set_updated_at();

-- -----------------------------------------------------------------------------
-- Eventos
-- -----------------------------------------------------------------------------
create table public.events (
  id                 uuid primary key default gen_random_uuid(),
  studio_id          uuid not null references public.studios (id) on delete cascade,
  name               text not null check (char_length(name) between 1 and 160),
  city               text not null default '' check (char_length(city) <= 120),
  event_date         date,
  venue              text not null default '' check (char_length(venue) <= 160),
  description        text not null default '' check (char_length(description) <= 4000),
  photographer_name  text not null default '' check (char_length(photographer_name) <= 120),
  created_by         uuid references auth.users (id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index events_studio_date_idx on public.events (studio_id, event_date desc nulls last);

create trigger events_updated_at before update on public.events
  for each row execute function public.tg_set_updated_at();

-- -----------------------------------------------------------------------------
-- Fotografias originais (acervo)
-- -----------------------------------------------------------------------------
create table public.photos (
  id                uuid primary key default gen_random_uuid(),
  studio_id         uuid not null references public.studios (id) on delete cascade,
  event_id          uuid references public.events (id) on delete set null,
  storage_path      text not null unique,
  file_name         text not null check (char_length(file_name) between 1 and 255),
  mime_type         text not null,
  size_bytes        bigint not null check (size_bytes > 0),
  width             integer,
  height            integer,
  captured_at       timestamptz,
  foco_radical_ref  text not null default '' check (char_length(foco_radical_ref) <= 500),
  sha256            text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  phash             text,              -- Etapa 3 (hash perceptual)
  embedding_model   text,              -- Etapa 3 (OpenCLIP etc.)
  created_by        uuid references auth.users (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (studio_id, sha256)
);

create index photos_studio_event_idx on public.photos (studio_id, event_id);

create trigger photos_updated_at before update on public.photos
  for each row execute function public.tg_set_updated_at();

-- -----------------------------------------------------------------------------
-- Ocorrências
-- -----------------------------------------------------------------------------
create table public.incidents (
  id               uuid primary key default gen_random_uuid(),
  code             bigint generated always as identity,
  studio_id        uuid not null references public.studios (id) on delete cascade,
  person_id        uuid references public.people (id) on delete restrict,
  photo_id         uuid references public.photos (id) on delete restrict,
  event_id         uuid references public.events (id) on delete restrict,
  post_url         text check (post_url is null or post_url ~* '^https?://'),
  platform         public.post_platform not null default 'instagram',
  identified_at    date not null default current_date,
  published_at     date,
  purchase_status  public.purchase_status not null default 'nao_verificada',
  description      text not null default '' check (char_length(description) <= 4000),
  analyst_id       uuid references auth.users (id) on delete set null,
  status           public.incident_status not null default 'nova',
  confirmed_at     timestamptz,
  confirmed_by     uuid references auth.users (id) on delete set null,
  closed_reason    public.closed_reason,
  created_by       uuid references auth.users (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index incidents_studio_status_idx on public.incidents (studio_id, status);
create index incidents_person_idx on public.incidents (person_id);
create index incidents_event_idx on public.incidents (event_id);
create index incidents_photo_idx on public.incidents (photo_id);
create index incidents_studio_identified_idx on public.incidents (studio_id, identified_at desc);

create trigger incidents_updated_at before update on public.incidents
  for each row execute function public.tg_set_updated_at();

-- Garante coerência de tenant nas FKs (pessoa/foto/evento do mesmo studio).
create or replace function public.tg_incident_same_studio()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.person_id is not null and not exists (
    select 1 from public.people p where p.id = new.person_id and p.studio_id = new.studio_id
  ) then
    raise exception 'Pessoa não pertence a este estúdio' using errcode = '42501';
  end if;
  if new.photo_id is not null and not exists (
    select 1 from public.photos f where f.id = new.photo_id and f.studio_id = new.studio_id
  ) then
    raise exception 'Fotografia não pertence a este estúdio' using errcode = '42501';
  end if;
  if new.event_id is not null and not exists (
    select 1 from public.events e where e.id = new.event_id and e.studio_id = new.studio_id
  ) then
    raise exception 'Evento não pertence a este estúdio' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger incidents_same_studio before insert or update on public.incidents
  for each row execute function public.tg_incident_same_studio();

-- Status e confirmação NÃO podem ser alterados por UPDATE direto: somente
-- pela função change_incident_status (que valida e registra histórico).
create or replace function public.tg_incident_guard_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'nova' or new.confirmed_at is not null or new.closed_reason is not null then
      raise exception 'Ocorrências são criadas sempre com status "nova"' using errcode = '42501';
    end if;
  elsif (new.status is distinct from old.status
         or new.confirmed_at is distinct from old.confirmed_at
         or new.confirmed_by is distinct from old.confirmed_by
         or new.closed_reason is distinct from old.closed_reason)
        and coalesce(current_setting('clickguard.status_change', true), '') <> 'on' then
    raise exception 'Use change_incident_status para alterar o status' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger incidents_guard_status before insert or update on public.incidents
  for each row execute function public.tg_incident_guard_status();

-- Histórico de status
create table public.incident_status_history (
  id           uuid primary key default gen_random_uuid(),
  studio_id    uuid not null references public.studios (id) on delete cascade,
  incident_id  uuid not null references public.incidents (id) on delete cascade,
  from_status  public.incident_status,
  to_status    public.incident_status not null,
  note         text not null default '' check (char_length(note) <= 2000),
  changed_by   uuid references auth.users (id) on delete set null,
  changed_at   timestamptz not null default now()
);

create index incident_status_history_incident_idx
  on public.incident_status_history (incident_id, changed_at);

create or replace function public.tg_incident_initial_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.incident_status_history (studio_id, incident_id, from_status, to_status, note, changed_by)
  values (new.studio_id, new.id, null, new.status, 'Ocorrência registrada', auth.uid());
  return new;
end;
$$;

create trigger incidents_initial_history after insert on public.incidents
  for each row execute function public.tg_incident_initial_history();

-- -----------------------------------------------------------------------------
-- Evidências
-- -----------------------------------------------------------------------------
create table public.evidence (
  id            uuid primary key default gen_random_uuid(),
  studio_id     uuid not null references public.studios (id) on delete cascade,
  incident_id   uuid not null references public.incidents (id) on delete cascade,
  kind          public.evidence_kind not null,
  storage_path  text unique,
  file_name     text,
  mime_type     text,
  size_bytes    bigint check (size_bytes is null or size_bytes > 0),
  sha256        text check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
  url           text check (url is null or url ~* '^https?://'),
  notes         text not null default '' check (char_length(notes) <= 2000),
  collected_at  date not null default current_date,
  created_by    uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  -- cada evidência precisa ter conteúdo: arquivo, URL ou observação
  check (storage_path is not null or url is not null or char_length(notes) > 0)
);

create index evidence_incident_idx on public.evidence (incident_id, created_at);

create or replace function public.tg_evidence_same_studio()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.incidents i where i.id = new.incident_id and i.studio_id = new.studio_id
  ) then
    raise exception 'Ocorrência não pertence a este estúdio' using errcode = '42501';
  end if;
  if new.storage_path is not null and split_part(new.storage_path, '/', 1) <> new.studio_id::text then
    raise exception 'Caminho de arquivo inválido' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger evidence_same_studio before insert or update on public.evidence
  for each row execute function public.tg_evidence_same_studio();

create or replace function public.tg_photo_same_studio()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.event_id is not null and not exists (
    select 1 from public.events e where e.id = new.event_id and e.studio_id = new.studio_id
  ) then
    raise exception 'Evento não pertence a este estúdio' using errcode = '42501';
  end if;
  if split_part(new.storage_path, '/', 1) <> new.studio_id::text then
    raise exception 'Caminho de arquivo inválido' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger photos_same_studio before insert or update on public.photos
  for each row execute function public.tg_photo_same_studio();

-- -----------------------------------------------------------------------------
-- Modelos de e-mail e notificações (tabelas prontas; envio entra na Etapa 2)
-- -----------------------------------------------------------------------------
create table public.templates (
  id          uuid primary key default gen_random_uuid(),
  studio_id   uuid not null references public.studios (id) on delete cascade,
  kind        public.template_kind not null,
  name        text not null check (char_length(name) between 1 and 120),
  subject     text not null check (char_length(subject) between 1 and 200),
  body        text not null check (char_length(body) between 1 and 10000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index templates_studio_idx on public.templates (studio_id, kind);

create trigger templates_updated_at before update on public.templates
  for each row execute function public.tg_set_updated_at();

create table public.notifications (
  id                   uuid primary key default gen_random_uuid(),
  studio_id            uuid not null references public.studios (id) on delete cascade,
  incident_id          uuid not null references public.incidents (id) on delete restrict,
  person_id            uuid not null references public.people (id) on delete restrict,
  template_id          uuid references public.templates (id) on delete set null,
  to_email             text not null check (to_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  subject              text not null,
  body                 text not null,
  status               public.notification_status not null default 'rascunho',
  approved_by          uuid references auth.users (id) on delete set null,
  approved_at          timestamptz,
  sent_at              timestamptz,
  delivered_at         timestamptz,
  provider             text,
  provider_message_id  text,
  error                text,
  created_by           uuid references auth.users (id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  -- nunca existe envio sem aprovação humana
  check (status in ('rascunho', 'cancelada') or (approved_by is not null and approved_at is not null))
);

create index notifications_studio_status_idx on public.notifications (studio_id, status);
create index notifications_incident_idx on public.notifications (incident_id);
create index notifications_person_idx on public.notifications (person_id);

create trigger notifications_updated_at before update on public.notifications
  for each row execute function public.tg_set_updated_at();

-- -----------------------------------------------------------------------------
-- Auditoria (somente inserção via trigger; leitura por membros)
-- -----------------------------------------------------------------------------
create table public.audit_logs (
  id          bigint generated always as identity primary key,
  studio_id   uuid not null references public.studios (id) on delete cascade,
  actor_id    uuid,
  action      text not null,
  entity      text not null,
  entity_id   uuid,
  details     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index audit_logs_studio_created_idx on public.audit_logs (studio_id, created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity, entity_id);

create or replace function public.tg_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row      jsonb;
  v_old      jsonb;
  v_changed  jsonb := '{}'::jsonb;
  v_key      text;
begin
  if tg_op = 'DELETE' then
    v_row := to_jsonb(old);
  else
    v_row := to_jsonb(new);
  end if;

  if tg_op = 'UPDATE' then
    v_old := to_jsonb(old);
    for v_key in select jsonb_object_keys(v_row) loop
      if v_key not in ('updated_at') and (v_row -> v_key) is distinct from (v_old -> v_key) then
        -- registra apenas QUAIS campos mudaram, não os valores (minimização de dados)
        v_changed := v_changed || jsonb_build_object(v_key, true);
      end if;
    end loop;
    if v_changed = '{}'::jsonb then
      return new;
    end if;
  end if;

  insert into public.audit_logs (studio_id, actor_id, action, entity, entity_id, details)
  values (
    (v_row ->> 'studio_id')::uuid,
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    (v_row ->> 'id')::uuid,
    case when tg_op = 'UPDATE' then jsonb_build_object('changed', v_changed) else '{}'::jsonb end
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger audit_people after insert or update or delete on public.people
  for each row execute function public.tg_audit();
create trigger audit_events after insert or update or delete on public.events
  for each row execute function public.tg_audit();
create trigger audit_photos after insert or update or delete on public.photos
  for each row execute function public.tg_audit();
create trigger audit_incidents after insert or update or delete on public.incidents
  for each row execute function public.tg_audit();
create trigger audit_evidence after insert or update or delete on public.evidence
  for each row execute function public.tg_audit();
create trigger audit_notifications after insert or update or delete on public.notifications
  for each row execute function public.tg_audit();
create trigger audit_templates after insert or update or delete on public.templates
  for each row execute function public.tg_audit();

-- -----------------------------------------------------------------------------
-- Máquina de estados das ocorrências
-- -----------------------------------------------------------------------------
create or replace function public.incident_transition_allowed(
  p_from public.incident_status,
  p_to public.incident_status
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_from
    when 'nova'                 then p_to in ('em_verificacao', 'encerrada')
    when 'em_verificacao'       then p_to in ('confirmada', 'nova', 'encerrada')
    when 'confirmada'           then p_to in ('comunicacao_pendente', 'contestada', 'encerrada')
    when 'comunicacao_pendente' then p_to in ('notificacao_enviada', 'confirmada', 'contestada', 'encerrada')
    when 'notificacao_enviada'  then p_to in ('regularizada', 'contestada', 'encerrada')
    when 'contestada'           then p_to in ('em_verificacao', 'regularizada', 'encerrada')
    when 'regularizada'         then p_to in ('encerrada')
    when 'encerrada'            then p_to in ('em_verificacao')
    else false
  end;
$$;

create or replace function public.change_incident_status(
  p_incident_id   uuid,
  p_to            public.incident_status,
  p_note          text default '',
  p_closed_reason public.closed_reason default null
)
returns public.incidents
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_inc   public.incidents;
  v_from  public.incident_status;
  v_evid  integer;
begin
  select * into v_inc from public.incidents where id = p_incident_id for update;
  if not found then
    raise exception 'Ocorrência não encontrada' using errcode = 'P0002';
  end if;

  if not public.is_studio_member(v_inc.studio_id) then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;

  if not public.incident_transition_allowed(v_inc.status, p_to) then
    raise exception 'Transição não permitida: % → %', v_inc.status, p_to using errcode = '22023';
  end if;

  if p_note is null or char_length(btrim(p_note)) = 0 then
    if p_to in ('confirmada', 'contestada', 'encerrada', 'regularizada') then
      raise exception 'Informe uma justificativa para esta mudança de status' using errcode = '22023';
    end if;
  end if;

  -- Confirmação exige revisão humana completa.
  if p_to = 'confirmada' then
    if v_inc.person_id is null then
      raise exception 'Para confirmar, associe a pessoa identificada' using errcode = '22023';
    end if;
    if v_inc.photo_id is null then
      raise exception 'Para confirmar, associe a fotografia original' using errcode = '22023';
    end if;
    if v_inc.purchase_status <> 'nao_localizada' then
      raise exception 'Para confirmar, a verificação na Foco Radical deve indicar "aquisição não localizada"' using errcode = '22023';
    end if;
    select count(*) into v_evid from public.evidence where incident_id = v_inc.id;
    if v_evid = 0 then
      raise exception 'Para confirmar, anexe ao menos uma evidência' using errcode = '22023';
    end if;
  end if;

  if p_to = 'encerrada' and p_closed_reason is null then
    raise exception 'Informe o motivo do encerramento' using errcode = '22023';
  end if;

  v_from := v_inc.status;
  perform set_config('clickguard.status_change', 'on', true);

  update public.incidents
     set status        = p_to,
         confirmed_at  = case
                           when p_to = 'confirmada' and confirmed_at is null then now()
                           -- reaberta para verificação: perde a confirmação
                           when p_to in ('em_verificacao', 'nova') then null
                           else confirmed_at
                         end,
         confirmed_by  = case
                           when p_to = 'confirmada' and confirmed_at is null then auth.uid()
                           when p_to in ('em_verificacao', 'nova') then null
                           else confirmed_by
                         end,
         closed_reason = case when p_to = 'encerrada' then p_closed_reason else null end
   where id = v_inc.id
   returning * into v_inc;

  perform set_config('clickguard.status_change', 'off', true);

  insert into public.incident_status_history (studio_id, incident_id, from_status, to_status, note, changed_by)
  values (v_inc.studio_id, v_inc.id, v_from, p_to, coalesce(btrim(p_note), ''), auth.uid());

  return v_inc;
end;
$$;

revoke all on function public.change_incident_status(uuid, public.incident_status, text, public.closed_reason) from public, anon;
grant execute on function public.change_incident_status(uuid, public.incident_status, text, public.closed_reason) to authenticated;

-- Uma ocorrência conta para reincidência somente se foi confirmada por
-- revisão humana e não foi contestada / encerrada como improcedente.
create or replace view public.person_stats
with (security_invoker = true)
as
select
  p.id as person_id,
  p.studio_id,
  count(i.id)                                                      as total_incidents,
  count(i.id) filter (where i.confirmed_at is not null
                        and i.status <> 'contestada'
                        and coalesce(i.closed_reason::text, '') <> 'improcedente') as confirmed_incidents,
  count(i.id) filter (where i.status = 'regularizada'
                        or i.closed_reason = 'regularizada')       as regularized_incidents,
  max(i.identified_at)                                             as last_identified_at
from public.people p
left join public.incidents i on i.person_id = p.id
group by p.id, p.studio_id;

-- -----------------------------------------------------------------------------
-- Onboarding: novo usuário -> perfil + estúdio próprio + modelos padrão
-- (para a fase SaaS, convites para estúdios existentes virão depois)
-- -----------------------------------------------------------------------------
create or replace function public.seed_default_templates(p_studio_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.templates (studio_id, kind, name, subject, body) values
  (p_studio_id, 'primeira_ocorrencia', 'Primeira ocorrência',
   'Comunicação sobre utilização de fotografia | {{assinatura_nome}}',
   E'Olá, {{nome}}.\n\nIdentificamos uma publicação no Instagram contendo uma fotografia produzida por nossa equipe durante o evento {{evento}}.\n\nPublicação: {{link_publicacao}}\n\nEm nossa verificação, não localizamos a aquisição correspondente à fotografia publicada.\n\nAs imagens disponibilizadas para visualização possuem finalidade de apresentação. Para publicação e utilização, solicitamos a aquisição da fotografia original.\n\nCaso você já tenha realizado a compra ou acredite que houve algum equívoco na identificação, responda a esta mensagem para que possamos verificar.\n\nAgradecemos a compreensão.\n\n{{assinatura}}'),
  (p_studio_id, 'reincidencia', 'Reincidência',
   'Nova utilização de fotografia sem aquisição | {{assinatura_nome}}',
   E'Olá, {{nome}}.\n\nEm {{data_contato_anterior}} entramos em contato sobre a utilização de uma fotografia nossa sem a aquisição correspondente.\n\nVerificamos uma nova publicação com fotografia produzida por nossa equipe no evento {{evento}}, para a qual também não localizamos aquisição:\n{{link_publicacao}}\n\nPedimos que regularize a utilização adquirindo a fotografia original ou remova a publicação.\n\nSe houver algum equívoco nesta verificação, responda a esta mensagem para que possamos corrigir.\n\n{{assinatura}}'),
  (p_studio_id, 'regularizacao', 'Orientação para regularização',
   'Como adquirir sua fotografia original | {{assinatura_nome}}',
   E'Olá, {{nome}}.\n\nObrigado pelo retorno. Para regularizar a utilização da fotografia do evento {{evento}}, basta adquirir a versão original, em alta resolução e sem marca d''água, pelo link abaixo:\n\n{{link_compra}}\n\nApós a compra, você pode publicar a fotografia normalmente. Se precisar de ajuda para localizar a imagem, responda a este e-mail.\n\n{{assinatura}}');
end;
$$;

revoke all on function public.seed_default_templates(uuid) from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_studio_id uuid;
  v_name      text;
begin
  v_name := coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));

  insert into public.profiles (id, full_name) values (new.id, left(v_name, 120));

  insert into public.studios (name, signature)
  values (left(v_name, 120), left(v_name, 120) || E'\nFotografia esportiva')
  returning id into v_studio_id;

  insert into public.studio_members (studio_id, user_id, role) values (v_studio_id, new.id, 'owner');

  perform public.seed_default_templates(v_studio_id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.studios                 enable row level security;
alter table public.studio_members          enable row level security;
alter table public.profiles                enable row level security;
alter table public.people                  enable row level security;
alter table public.events                  enable row level security;
alter table public.photos                  enable row level security;
alter table public.incidents               enable row level security;
alter table public.incident_status_history enable row level security;
alter table public.evidence                enable row level security;
alter table public.templates               enable row level security;
alter table public.notifications           enable row level security;
alter table public.audit_logs              enable row level security;

-- studios
create policy studios_select on public.studios for select to authenticated
  using (public.is_studio_member(id));
create policy studios_update on public.studios for update to authenticated
  using (public.is_studio_admin(id)) with check (public.is_studio_admin(id));

-- studio_members (gestão de membros virá na Etapa 4)
create policy studio_members_select on public.studio_members for select to authenticated
  using (public.is_studio_member(studio_id));

-- profiles: o próprio usuário e colegas de estúdio
create policy profiles_select on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1 from public.studio_members a
      join public.studio_members b on a.studio_id = b.studio_id
      where a.user_id = (select auth.uid()) and b.user_id = profiles.id
    )
  );
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Tabelas de negócio: membros do estúdio
do $$
declare
  t text;
begin
  foreach t in array array['people', 'events', 'photos', 'incidents', 'evidence', 'templates', 'notifications'] loop
    execute format('create policy %1$s_select on public.%1$s for select to authenticated using (public.is_studio_member(studio_id))', t);
    execute format('create policy %1$s_insert on public.%1$s for insert to authenticated with check (public.is_studio_member(studio_id))', t);
    execute format('create policy %1$s_update on public.%1$s for update to authenticated using (public.is_studio_member(studio_id)) with check (public.is_studio_member(studio_id))', t);
  end loop;
end;
$$;

-- Exclusão: restrita a owner/admin. Evidências e notificações não são apagadas
-- pela aplicação (preservação da cadeia de evidências).
create policy people_delete on public.people for delete to authenticated
  using (public.is_studio_admin(studio_id));
create policy events_delete on public.events for delete to authenticated
  using (public.is_studio_admin(studio_id));
create policy photos_delete on public.photos for delete to authenticated
  using (public.is_studio_admin(studio_id));
create policy incidents_delete on public.incidents for delete to authenticated
  using (public.is_studio_admin(studio_id));
create policy templates_delete on public.templates for delete to authenticated
  using (public.is_studio_admin(studio_id));

-- Histórico: leitura por membros; inserção apenas pela função (security invoker)
create policy incident_status_history_select on public.incident_status_history for select to authenticated
  using (public.is_studio_member(studio_id));
create policy incident_status_history_insert on public.incident_status_history for insert to authenticated
  with check (public.is_studio_member(studio_id) and changed_by = (select auth.uid()));

-- Auditoria: somente leitura
create policy audit_logs_select on public.audit_logs for select to authenticated
  using (public.is_studio_member(studio_id));

-- Nenhum acesso para usuários anônimos
revoke all on all tables in schema public from anon;

-- -----------------------------------------------------------------------------
-- Storage: buckets privados, um diretório por estúdio
-- -----------------------------------------------------------------------------
-- Extrai o studio_id do primeiro segmento do caminho (null se inválido).
create or replace function public.storage_studio_id(p_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(p_name, '/', 1)::uuid
  end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('photos',   'photos',   false, 52428800, array['image/jpeg', 'image/png', 'image/webp']),
  ('evidence', 'evidence', false, 20971520, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create policy storage_select on storage.objects for select to authenticated
  using (
    bucket_id in ('photos', 'evidence')
    and public.is_studio_member(public.storage_studio_id(name))
  );

create policy storage_insert on storage.objects for insert to authenticated
  with check (
    bucket_id in ('photos', 'evidence')
    and public.is_studio_member(public.storage_studio_id(name))
  );

-- Somente owner/admin podem remover arquivos (ex.: limpeza de upload rejeitado)
create policy storage_delete on storage.objects for delete to authenticated
  using (
    bucket_id in ('photos', 'evidence')
    and public.is_studio_admin(public.storage_studio_id(name))
  );
