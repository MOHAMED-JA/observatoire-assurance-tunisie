-- Observatoire Assurance Tunisie — schéma PostgreSQL (Supabase)
-- Phase 1 : schéma de référence, pas encore appliqué.
-- Principes : historique conservé, aucune suppression silencieuse, traçabilité de chaque valeur.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- Référentiels

create type source_status as enum ('ok', 'degrade', 'en_panne', 'bloquee', 'inconnu');
create type frequency as enum ('quotidienne', 'hebdomadaire', 'mensuelle', 'trimestrielle', 'semestrielle', 'annuelle', 'continue', 'evenementielle');
create type company_kind as enum ('vie', 'non_vie', 'mixte', 'reassurance');

create table sources (
  id                  text primary key,                -- ex. 'bct_indicateurs', 'cmf_indic_trim'
  nom                 text not null,
  url                 text not null,
  type                text not null check (type in ('html', 'pdf', 'xlsx', 'csv', 'api', 'rss')),
  frequence           frequency not null,
  statut              source_status not null default 'inconnu',
  derniere_verification timestamptz,
  derniere_publication  timestamptz,                    -- date de la dernière nouveauté détectée
  notes               text
);

create table companies (
  id          uuid primary key default gen_random_uuid(),
  nom         text not null,
  sigle       text,
  code_bvmt   text unique,                               -- null si non cotée ou inconnu
  type        company_kind,
  cotee       boolean not null default false,
  cotee_source_id text references sources(id),           -- où l'information « cotée » a été lue
  cotee_verifiee_le timestamptz,
  alias       text[] not null default '{}',              -- variantes de noms (CMF, CGA, BVMT…)
  site_web    text,                                      -- site officiel (liste de la CGA)
  logo        text,                                      -- fichier du logo, pris sur le site officiel
  logo_url    text,                                      -- adresse d'origine de l'image
  logo_verifie_le date,
  actif       boolean not null default true,
  created_at  timestamptz not null default now()
);
create unique index companies_nom_uq on companies (lower(nom));

create table indicators (
  id          serial primary key,
  code        text not null unique,                      -- ex. 'primes_emises', 'sinistres_regles'
  libelle_fr  text not null,
  libelle_ar  text not null,
  unite       text not null,                             -- 'MDT', 'kTND', '%', 'TND', 'nombre'
  frequence   frequency not null,
  famille     text not null,                             -- 'activite', 'marche', 'bourse', 'taux', 'macro'
  branche     text,                                      -- 'auto', 'sante', 'vie', 'incendie', 'transport', 'risques_divers', 'total'…
  definition  text not null,
  borne_min   numeric,                                   -- bornes plausibles pour la validation
  borne_max   numeric
);

-- ---------------------------------------------------------------- Documents bruts

create table raw_documents (
  id            uuid primary key default gen_random_uuid(),
  source_id     text not null references sources(id),
  url           text not null,
  sha256        char(64) not null unique,
  content_type  text,
  taille_octets bigint,
  chemin_stockage text,                                  -- Supabase Storage ; null si seule l'empreinte est gardée
  date_publication timestamptz,
  date_collecte timestamptz not null default now()
);

-- ---------------------------------------------------------------- Exécutions

create table collection_runs (
  id              uuid primary key default gen_random_uuid(),
  source_id       text not null references sources(id),
  debut           timestamptz not null default now(),
  fin             timestamptz,
  statut          text not null check (statut in ('en_cours', 'succes', 'rien_de_neuf', 'partiel', 'echec')),
  lignes_ajoutees integer not null default 0,
  lignes_quarantaine integer not null default 0,
  erreurs         jsonb not null default '[]',
  commit_sha      text                                   -- version du collecteur
);

-- ---------------------------------------------------------------- Données

-- Une observation = une valeur publiée par une source pour un indicateur, une société (ou le marché) et une période.
create table observations (
  id              bigserial primary key,
  indicator_id    integer not null references indicators(id),
  company_id      uuid references companies(id),         -- null = marché entier
  periode         text not null,                         -- '2026-T3', '2026-T3-cumul', '2025', '2026-11'
  periode_debut   date not null,
  periode_fin     date not null,
  valeur          numeric not null,
  devise          char(3) default 'TND',
  source_id       text not null references sources(id),
  raw_document_id uuid references raw_documents(id),
  url_document    text not null,
  page_document   integer,
  date_publication timestamptz,
  date_collecte   timestamptz not null default now(),
  hash_brut       char(64) not null,                     -- empreinte du document d'origine
  run_id          uuid references collection_runs(id),
  version         integer not null default 1,            -- incrémentée si la source révise la valeur
  remplace_par    bigint references observations(id),    -- révision : l'ancienne ligne est conservée
  est_courante    boolean not null default true
);
-- Unicité (indicateur, société, période, source) sur la version courante
create unique index observations_uq on observations
  (indicator_id, coalesce(company_id, '00000000-0000-0000-0000-000000000000'::uuid), periode, source_id)
  where est_courante;
create index observations_lookup on observations (indicator_id, company_id, periode_fin desc);

-- Valeurs suspectes : jamais publiées tant qu'elles ne sont pas validées
create table quarantine (
  id              bigserial primary key,
  cible           text not null check (cible in ('observations', 'stock_quotes', 'rates')),
  payload         jsonb not null,
  motif           text not null,                         -- 'variation_seuil', 'negatif', 'doublon', 'incoherence_somme', 'hors_bornes'
  details         jsonb,
  source_id       text not null references sources(id),
  run_id          uuid references collection_runs(id),
  cree_le         timestamptz not null default now(),
  decision        text check (decision in ('publiee', 'rejetee')),
  decision_le     timestamptz,
  decision_par    text
);

create table stock_quotes (
  company_id      uuid not null references companies(id),
  date            date not null,
  ouverture       numeric,
  cloture         numeric not null,
  plus_haut       numeric,
  plus_bas        numeric,
  volume          bigint,
  capitaux        numeric,
  capitalisation  numeric,
  source_id       text not null references sources(id),
  url_document    text not null,
  date_collecte   timestamptz not null default now(),
  hash_brut       char(64) not null,
  primary key (company_id, date, source_id)
);

-- Indices boursiers (TUNINDEX, indice sectoriel Assurances)
create table index_quotes (
  code            text not null,                         -- 'TUNINDEX', 'TUNASS'…
  date            date not null,
  valeur          numeric not null,
  source_id       text not null references sources(id),
  url_document    text not null,
  date_collecte   timestamptz not null default now(),
  primary key (code, date, source_id)
);

create table rates (
  code            text not null,                         -- 'TAUX_DIRECTEUR', 'TMM', 'TM_JOUR', 'FX_EUR', 'FX_USD', 'IPC_GLISSEMENT'
  date            date not null,
  valeur          numeric not null,
  unite           text not null,                         -- '%', 'TND'
  source_id       text not null references sources(id),
  url_document    text not null,
  date_publication timestamptz,
  date_collecte   timestamptz not null default now(),
  hash_brut       char(64) not null,
  primary key (code, date, source_id)
);

create table news (
  id              bigserial primary key,
  titre           text not null,
  source_id       text not null references sources(id),
  url             text not null unique,
  date            date,
  categorie       text not null check (categorie in ('actualite', 'reglementation', 'publication', 'marche')),
  langue          char(2) not null default 'fr',
  date_collecte   timestamptz not null default now(),
  company_id      bigint references companies(id)          -- société concernée (rapports annuels)
);

-- ---------------------------------------------------------------- Aucune suppression silencieuse

create table audit_log (
  id         bigserial primary key,
  table_name text not null,
  operation  text not null,
  old_row    jsonb,
  new_row    jsonb,
  at         timestamptz not null default now(),
  by_role    text default current_user
);

create or replace function forbid_delete() returns trigger language plpgsql as $$
begin
  raise exception 'Suppression interdite sur % : utiliser une révision (est_courante=false)', tg_table_name;
end $$;

create or replace function audit_update() returns trigger language plpgsql as $$
begin
  insert into audit_log(table_name, operation, old_row, new_row)
  values (tg_table_name, tg_op, to_jsonb(old), to_jsonb(new));
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['observations','stock_quotes','index_quotes','rates','raw_documents','collection_runs'] loop
    execute format('create trigger %I_no_delete before delete on %I for each row execute function forbid_delete()', t, t);
    execute format('create trigger %I_audit after update on %I for each row execute function audit_update()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------- Lecture publique

-- Le front lit uniquement des vues publiées (valeurs courantes, hors quarantaine).
create view v_observations_publiees as
select o.*, i.code as indicateur, i.libelle_fr, i.libelle_ar, i.unite, i.frequence,
       c.nom as societe, s.nom as source_nom
from observations o
join indicators i on i.id = o.indicator_id
left join companies c on c.id = o.company_id
join sources s on s.id = o.source_id
where o.est_courante;

-- Row Level Security (Supabase) : lecture anonyme des vues, écriture réservée au rôle service (collecteur).
alter table observations enable row level security;
alter table stock_quotes enable row level security;
alter table rates enable row level security;
alter table quarantine enable row level security;
create policy lecture_publique_obs on observations for select using (est_courante);
create policy lecture_publique_cours on stock_quotes for select using (true);
create policy lecture_publique_taux on rates for select using (true);
-- quarantine : aucune policy de lecture → invisible du public.
