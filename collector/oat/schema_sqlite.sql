-- Observatoire Assurance Tunisie — schéma SQLite (base versionnée dans le dépôt).
-- Même modèle que db/schema.sql (PostgreSQL) : migration possible vers Supabase sans changer le collecteur.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS sources (
  id TEXT PRIMARY KEY,
  nom TEXT NOT NULL,
  url TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('html','pdf','xlsx','csv','api','rss')),
  frequence TEXT NOT NULL,
  statut TEXT NOT NULL DEFAULT 'inconnu' CHECK (statut IN ('ok','degrade','en_panne','bloquee','inconnu')),
  derniere_verification TEXT,
  dernier_succes TEXT,
  derniere_publication TEXT,
  echecs_consecutifs INTEGER NOT NULL DEFAULT 0,
  dernier_message TEXT,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS companies (
  id INTEGER PRIMARY KEY,
  nom TEXT NOT NULL UNIQUE COLLATE NOCASE,
  cle TEXT UNIQUE,                       -- nom normalisé (rapproche CMF, CGA, BVMT)
  sigle TEXT,
  code_bvmt TEXT UNIQUE,
  type TEXT CHECK (type IN ('vie','non_vie','mixte','reassurance')),
  cotee INTEGER,                         -- NULL = non vérifié
  cotee_source_id TEXT REFERENCES sources(id),
  cotee_verifiee_le TEXT,
  alias TEXT NOT NULL DEFAULT '[]',      -- JSON
  site_web TEXT,                         -- site officiel, lu sur la liste de la CGA
  logo TEXT,                             -- fichier du logo (web/public/logos), pris sur le site officiel
  logo_url TEXT,                         -- adresse d'origine de l'image
  logo_verifie_le TEXT,
  actif INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS indicators (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  libelle_fr TEXT NOT NULL,
  libelle_ar TEXT NOT NULL,
  unite TEXT NOT NULL,
  frequence TEXT NOT NULL,
  famille TEXT NOT NULL,
  branche TEXT,
  definition TEXT NOT NULL,
  borne_min REAL,
  borne_max REAL,
  variation_max REAL
);

CREATE TABLE IF NOT EXISTS raw_documents (
  id INTEGER PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES sources(id),
  url TEXT NOT NULL,
  sha256 TEXT NOT NULL UNIQUE,
  content_type TEXT,
  taille_octets INTEGER,
  chemin_stockage TEXT,                  -- NULL si seule l'empreinte est conservée
  date_publication TEXT,
  date_collecte TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS http_cache (
  url TEXT PRIMARY KEY,
  etag TEXT,
  last_modified TEXT,
  sha256 TEXT,
  maj_le TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS collection_runs (
  id INTEGER PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES sources(id),
  debut TEXT NOT NULL,
  fin TEXT,
  statut TEXT NOT NULL CHECK (statut IN ('en_cours','succes','rien_de_neuf','partiel','echec')),
  lignes_ajoutees INTEGER NOT NULL DEFAULT 0,
  lignes_quarantaine INTEGER NOT NULL DEFAULT 0,
  erreurs TEXT NOT NULL DEFAULT '[]',
  version_collecteur TEXT
);

CREATE TABLE IF NOT EXISTS observations (
  id INTEGER PRIMARY KEY,
  indicator_id INTEGER NOT NULL REFERENCES indicators(id),
  company_id INTEGER REFERENCES companies(id),
  periode TEXT NOT NULL,
  periode_debut TEXT NOT NULL,
  periode_fin TEXT NOT NULL,
  valeur TEXT NOT NULL,                  -- décimal exact stocké en texte
  devise TEXT DEFAULT 'TND',
  source_id TEXT NOT NULL REFERENCES sources(id),
  raw_document_id INTEGER REFERENCES raw_documents(id),
  url_document TEXT NOT NULL,
  page_document INTEGER,
  date_publication TEXT,
  date_collecte TEXT NOT NULL,
  hash_brut TEXT NOT NULL,
  run_id INTEGER REFERENCES collection_runs(id),
  version INTEGER NOT NULL DEFAULT 1,
  remplace_par INTEGER REFERENCES observations(id),
  est_courante INTEGER NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX IF NOT EXISTS observations_uq
  ON observations (indicator_id, IFNULL(company_id, 0), periode, source_id) WHERE est_courante = 1;

CREATE TABLE IF NOT EXISTS rates (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL,
  date TEXT NOT NULL,
  valeur TEXT NOT NULL,
  unite TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES sources(id),
  url_document TEXT NOT NULL,
  date_publication TEXT,
  date_collecte TEXT NOT NULL,
  hash_brut TEXT NOT NULL,
  run_id INTEGER REFERENCES collection_runs(id),
  version INTEGER NOT NULL DEFAULT 1,
  remplace_par INTEGER REFERENCES rates(id),
  est_courante INTEGER NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX IF NOT EXISTS rates_uq ON rates (code, date, source_id) WHERE est_courante = 1;

CREATE TABLE IF NOT EXISTS stock_quotes (
  company_id INTEGER NOT NULL REFERENCES companies(id),
  date TEXT NOT NULL,
  ouverture TEXT, cloture TEXT NOT NULL, plus_haut TEXT, plus_bas TEXT,
  volume INTEGER, capitaux TEXT, capitalisation TEXT,
  source_id TEXT NOT NULL REFERENCES sources(id),
  url_document TEXT NOT NULL,
  date_collecte TEXT NOT NULL,
  hash_brut TEXT NOT NULL,
  PRIMARY KEY (company_id, date, source_id)
);

CREATE TABLE IF NOT EXISTS index_quotes (
  code TEXT NOT NULL, date TEXT NOT NULL, valeur TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES sources(id), url_document TEXT NOT NULL, date_collecte TEXT NOT NULL,
  PRIMARY KEY (code, date, source_id)
);

CREATE TABLE IF NOT EXISTS quarantine (
  id INTEGER PRIMARY KEY,
  cible TEXT NOT NULL CHECK (cible IN ('observations','stock_quotes','rates')),
  payload TEXT NOT NULL,
  motif TEXT NOT NULL,
  details TEXT,
  source_id TEXT NOT NULL REFERENCES sources(id),
  run_id INTEGER REFERENCES collection_runs(id),
  cree_le TEXT NOT NULL,
  decision TEXT CHECK (decision IN ('publiee','rejetee')),
  decision_le TEXT,
  decision_par TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS quarantine_uq ON quarantine (cible, payload) WHERE decision IS NULL;

-- Suivi des documents CMF : un document refusé n'est signalé qu'une fois, et peut être relu après
-- amélioration du parseur (parser_version).
CREATE TABLE IF NOT EXISTS cmf_documents (
  url TEXT PRIMARY KEY,
  societe TEXT NOT NULL,
  company_id INTEGER REFERENCES companies(id),
  trimestre INTEGER NOT NULL,
  annee INTEGER NOT NULL,
  date_publication TEXT NOT NULL,
  sha256 TEXT,
  statut TEXT NOT NULL CHECK (statut IN ('ok','partiel','echec')),
  message TEXT,
  nb_valeurs INTEGER NOT NULL DEFAULT 0,
  parser_version INTEGER NOT NULL,
  traite_le TEXT NOT NULL
);

-- États financiers annuels (CMF) : un document lu par ligne, avec le résultat des contrôles.
CREATE TABLE IF NOT EXISTS ef_documents (
  url TEXT PRIMARY KEY,
  societe TEXT NOT NULL,
  company_id INTEGER REFERENCES companies(id),
  annee INTEGER,
  date_publication TEXT,
  sha256 TEXT,
  statut TEXT NOT NULL CHECK (statut IN ('ok','partiel','echec','quarantaine')),
  message TEXT,
  nb_valeurs INTEGER NOT NULL DEFAULT 0,
  parser_version INTEGER NOT NULL,
  traite_le TEXT NOT NULL,
  methode TEXT NOT NULL DEFAULT 'texte'   -- « texte » ou « ocr » (pages-images reconnues par Tesseract)
);

-- États financiers intermédiaires déposés au CMF, recensés avec leur lien. Les états au 30/06 (premier
-- semestre) sont lus ; leurs chiffres sont gardés à part (ef_interim_values) et ne rejoignent jamais les séries
-- annuelles : un semestre mêlé à une année fausserait les ratios. statut NULL : pas (encore) lu.
CREATE TABLE IF NOT EXISTS ef_interim_documents (
  url TEXT PRIMARY KEY,
  societe TEXT NOT NULL,
  company_id INTEGER REFERENCES companies(id),
  annee INTEGER,
  periode TEXT NOT NULL,
  date_publication TEXT,
  vu_le TEXT NOT NULL,
  sha256 TEXT,
  statut TEXT CHECK (statut IN ('ok','partiel','echec','quarantaine')),
  message TEXT,
  nb_valeurs INTEGER NOT NULL DEFAULT 0,
  parser_version INTEGER,
  traite_le TEXT
);

-- Chiffres lus dans un état intermédiaire (en dinars), poste par poste (voir etats_financiers.POSTES).
CREATE TABLE IF NOT EXISTS ef_interim_values (
  url TEXT NOT NULL REFERENCES ef_interim_documents(url),
  poste TEXT NOT NULL,
  valeur TEXT NOT NULL,
  page INTEGER,
  PRIMARY KEY (url, poste)
);

-- Annexe 13 des états financiers annuels (résultat technique par catégorie d'assurance non-vie), lue colonne par
-- colonne ; une colonne n'est retenue que si ses montants vérifient les égalités du compte technique. Les
-- catégories sont regroupées en branches (auto, incendie, transport, sante, rds) et en un total (« total »).
-- Montants en dinars ; charges en positif. Un document relu remplace ses valeurs.
CREATE TABLE IF NOT EXISTS ef_branches_documents (
  url TEXT PRIMARY KEY,
  company_id INTEGER REFERENCES companies(id),
  annee INTEGER,
  sha256 TEXT,
  statut TEXT NOT NULL CHECK (statut IN ('ok','partiel','absent')),
  message TEXT,
  colonnes TEXT,                         -- JSON : en-têtes lus et colonnes retenues
  page INTEGER,
  version INTEGER NOT NULL,
  traite_le TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ef_branches (
  url TEXT NOT NULL REFERENCES ef_branches_documents(url),
  branche TEXT NOT NULL,                 -- auto | incendie | transport | sante | rds | total
  element TEXT NOT NULL,                 -- pe | pa | charges | ss | facq | fadm | cag | sf | ced | com | sr | rt
  valeur TEXT NOT NULL,
  PRIMARY KEY (url, branche, element)
);

-- Fiche boursière (Bourse de Tunis) des sociétés cotées.
CREATE TABLE IF NOT EXISTS stock_profiles (
  company_id INTEGER PRIMARY KEY REFERENCES companies(id),
  isin TEXT, mnemonique TEXT, marche TEXT, compartiment TEXT, mode_cotation TEXT,
  url TEXT NOT NULL,
  verifie_le TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS news (
  id INTEGER PRIMARY KEY,
  titre TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES sources(id),
  url TEXT NOT NULL UNIQUE,
  date TEXT,
  categorie TEXT NOT NULL CHECK (categorie IN ('actualite','reglementation','publication','marche')),
  langue TEXT NOT NULL DEFAULT 'fr',
  date_collecte TEXT NOT NULL,
  company_id INTEGER REFERENCES companies(id)   -- société concernée (rapports annuels)
);

-- Actualités publiées par la FTUSA et le CGA : titre, court extrait, photo réduite et lien vers l'article.
CREATE TABLE IF NOT EXISTS actualites (
  source_id TEXT NOT NULL REFERENCES sources(id),
  cle TEXT NOT NULL,                 -- identifiant chez l'éditeur (adresse courte, numéro d'actualité)
  titre TEXT NOT NULL,
  titre_ar TEXT,                     -- version arabe publiée par l'éditeur, jamais une traduction
  langue TEXT NOT NULL,
  date TEXT,
  extrait TEXT,
  url TEXT NOT NULL,
  image TEXT, image_url TEXT, largeur INTEGER, hauteur INTEGER,
  avis INTEGER NOT NULL DEFAULT 0,   -- avis, consultation, appel d'offres, concours
  company_id INTEGER REFERENCES companies(id),  -- société qui publie (communiqués du CMF)
  date_collecte TEXT NOT NULL,
  PRIMARY KEY (source_id, cle)
);

-- Rapport annuel du CGA, annexe « Distribution géographique des agents d'assurance » : une ligne par
-- société, gouvernorat et exercice. La société est le nom publié ; company_id la relie au référentiel.
CREATE TABLE IF NOT EXISTS agents_repartition (
  id INTEGER PRIMARY KEY,
  annee INTEGER NOT NULL,
  societe TEXT NOT NULL,
  company_id INTEGER REFERENCES companies(id),
  gouvernorat TEXT NOT NULL,             -- code ISO 3166-2:TN
  nombre INTEGER NOT NULL,
  total_publie INTEGER NOT NULL,         -- total général du tableau, contrôlé
  source_id TEXT NOT NULL REFERENCES sources(id),
  url_document TEXT NOT NULL,
  page_document INTEGER NOT NULL,
  hash_brut TEXT NOT NULL,
  raw_document_id INTEGER REFERENCES raw_documents(id),
  date_collecte TEXT NOT NULL,
  UNIQUE (annee, societe, gouvernorat)
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY,
  table_name TEXT NOT NULL,
  operation TEXT NOT NULL,
  row_id INTEGER,
  avant TEXT,
  apres TEXT,
  le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- Aucune suppression silencieuse
CREATE TRIGGER IF NOT EXISTS rates_no_delete BEFORE DELETE ON rates
BEGIN SELECT RAISE(ABORT, 'Suppression interdite sur rates : utiliser une révision'); END;
CREATE TRIGGER IF NOT EXISTS observations_no_delete BEFORE DELETE ON observations
BEGIN SELECT RAISE(ABORT, 'Suppression interdite sur observations : utiliser une révision'); END;
CREATE TRIGGER IF NOT EXISTS raw_documents_no_delete BEFORE DELETE ON raw_documents
BEGIN SELECT RAISE(ABORT, 'Suppression interdite sur raw_documents'); END;
CREATE TRIGGER IF NOT EXISTS collection_runs_no_delete BEFORE DELETE ON collection_runs
BEGIN SELECT RAISE(ABORT, 'Suppression interdite sur collection_runs'); END;
CREATE TRIGGER IF NOT EXISTS stock_quotes_no_delete BEFORE DELETE ON stock_quotes
BEGIN SELECT RAISE(ABORT, 'Suppression interdite sur stock_quotes'); END;

CREATE TRIGGER IF NOT EXISTS rates_audit AFTER UPDATE ON rates
BEGIN
  INSERT INTO audit_log(table_name, operation, row_id, avant, apres)
  VALUES ('rates', 'UPDATE', OLD.id,
          json_object('valeur', OLD.valeur, 'est_courante', OLD.est_courante, 'remplace_par', OLD.remplace_par),
          json_object('valeur', NEW.valeur, 'est_courante', NEW.est_courante, 'remplace_par', NEW.remplace_par));
END;
CREATE TRIGGER IF NOT EXISTS observations_audit AFTER UPDATE ON observations
BEGIN
  INSERT INTO audit_log(table_name, operation, row_id, avant, apres)
  VALUES ('observations', 'UPDATE', OLD.id,
          json_object('valeur', OLD.valeur, 'est_courante', OLD.est_courante),
          json_object('valeur', NEW.valeur, 'est_courante', NEW.est_courante));
END;

-- Cadre législatif et réglementaire : un document par adresse (PDF ou section de page). Le texte extrait est
-- conservé compressé (JSON des blocs) ; `present` = encore listé par la source au dernier passage.
CREATE TABLE IF NOT EXISTS reg_textes (
  url TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES sources(id),
  page_url TEXT NOT NULL,
  theme TEXT NOT NULL,
  langue TEXT NOT NULL,
  titre TEXT NOT NULL,
  date_source TEXT,                      -- date de mise à jour annoncée par la source, s'il y en a une
  sha256 TEXT,
  pages INTEGER,
  lisible INTEGER NOT NULL DEFAULT 0,
  motif TEXT,                            -- scan, police, chiffres, partiel, erreur
  contenu BLOB,                          -- zlib(JSON {blocs, modificatifs, reference})
  extracteur INTEGER NOT NULL DEFAULT 1, -- version de l'extraction (oat.textes.EXTRACTEUR)
  present INTEGER NOT NULL DEFAULT 1,
  date_collecte TEXT NOT NULL,           -- dernière lecture du document
  date_verification TEXT NOT NULL        -- dernier passage où la source le listait
);

-- Versions remplacées : quand un document change à la même adresse, le texte précédent est archivé ici avant
-- d'être remplacé dans reg_textes, pour pouvoir comparer les deux versions.
CREATE TABLE IF NOT EXISTS reg_versions (
  url TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  titre TEXT NOT NULL,
  date_source TEXT,
  contenu BLOB NOT NULL,                 -- zlib(JSON), comme reg_textes.contenu
  date_collecte TEXT NOT NULL,           -- dernière lecture de cette version
  remplace_le TEXT NOT NULL,             -- passage où la version suivante a été lue
  PRIMARY KEY (url, sha256)
);

-- Texte intégral des rapports annuels du secteur (CGA, FTUSA) : un rapport par ligne ; le texte page par page
-- est publié dans web/public/rapports/<slug>.json, la synthèse (phrases du rapport, avec leur page) ici.
CREATE TABLE IF NOT EXISTS rapports_texte (
  url TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  source_id TEXT NOT NULL,
  titre TEXT NOT NULL,
  annee INTEGER NOT NULL,
  sha256 TEXT,
  nb_pages INTEGER NOT NULL DEFAULT 0,
  lisible INTEGER NOT NULL DEFAULT 0,
  synthese TEXT NOT NULL DEFAULT '[]',
  message TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  traite_le TEXT NOT NULL
);

-- Indicateurs du secteur lus dans le rapport annuel de la FTUSA (« L'assurance tunisienne en AAAA ») : primes émises
-- par société (activité globale), taux de pénétration et prime moyenne par habitant. Pour chaque exercice, la valeur
-- du rapport le plus récent qui la donne l'emporte (la FTUSA révise parfois l'exercice précédent).
CREATE TABLE IF NOT EXISTS secteur_valeurs (
  indicateur TEXT NOT NULL,              -- primes_societe | penetration | primes_par_habitant
  annee INTEGER NOT NULL,
  cle TEXT NOT NULL DEFAULT '',          -- clé de société (primes_societe), '' pour le secteur
  libelle TEXT,                          -- nom imprimé dans le tableau
  company_id INTEGER REFERENCES companies(id),
  rang INTEGER,
  valeur TEXT NOT NULL,                  -- dinars (primes), % (pénétration), dinars par habitant
  methode TEXT NOT NULL DEFAULT 'texte', -- texte | ocr (nom lu par OCR, montants du texte du PDF)
  url TEXT NOT NULL,
  page INTEGER,
  rapport_annee INTEGER NOT NULL,
  PRIMARY KEY (indicateur, annee, cle)
);

CREATE TABLE IF NOT EXISTS secteur_rapports (
  url TEXT PRIMARY KEY,
  rapport_annee INTEGER NOT NULL,
  version INTEGER NOT NULL,
  annees_parts TEXT NOT NULL DEFAULT '[]',   -- exercices du tableau par société qui passent le contrôle
  message TEXT,
  branches TEXT,                             -- lecture de l'annexe par branche (JSON : exercice, page, contrôles)
  traite_le TEXT NOT NULL
);

-- Chiffre d'affaires par branche et par société (annexe du rapport annuel de la FTUSA), en dinars. Un exercice n'est
-- enregistré que si tous les contrôles de somme passent (voir oat/secteur_branches.py).
CREATE TABLE IF NOT EXISTS secteur_branches (
  annee INTEGER NOT NULL,
  cle TEXT NOT NULL,                     -- clé de société ; '_total' pour la ligne TOTAL du tableau
  branche TEXT NOT NULL,                 -- auto | sante | risques_divers | … | vie | total_directes
  libelle TEXT,                          -- nom imprimé dans le tableau
  company_id INTEGER REFERENCES companies(id),
  valeur TEXT NOT NULL,
  methode TEXT NOT NULL DEFAULT 'texte', -- texte | deduit (ligne reconstituée par différence avec le TOTAL)
  url TEXT NOT NULL,
  page INTEGER,
  rapport_annee INTEGER NOT NULL,
  PRIMARY KEY (annee, cle, branche)
);

-- Archivage horodaté des documents sources sur la Wayback Machine (voir oat/preuves.py).
CREATE TABLE IF NOT EXISTS archives (
  url TEXT PRIMARY KEY,
  statut TEXT NOT NULL,                  -- archive (capture demandée) | existant (capture déjà présente) | echec
  horodatage TEXT,                       -- AAAAMMJJhhmmss (UTC) de la capture
  archive_url TEXT,                      -- https://web.archive.org/web/<horodatage>/<url>
  message TEXT,
  essais INTEGER NOT NULL DEFAULT 0,
  tente_le TEXT NOT NULL
);

-- Comparaison avec le Maroc : indicateurs du marché marocain publiés par l'ACAPS (voir oat/acaps.py). Seules les
-- valeurs imprimées dans les PDF de l'ACAPS sont gardées ; `controle` dit si le contrôle de cohérence de la série
-- passe (somme des branches = total publié, somme des sociétés = total, vie + non-vie = total Takaful…).
CREATE TABLE IF NOT EXISTS maroc_valeurs (
  indicateur TEXT NOT NULL,              -- primes_branche | primes_total | penetration | densite | takaful | micro_contrats | primes_societe
  annee INTEGER NOT NULL,
  cle TEXT NOT NULL DEFAULT '',          -- code de branche, de société ou de composante ; '' pour le secteur
  libelle TEXT,                          -- libellé imprimé
  valeur TEXT NOT NULL,
  unite TEXT NOT NULL,                   -- MDH (millions de dirhams) | KDH (milliers) | DH | % | millions
  url TEXT NOT NULL,
  page INTEGER,
  controle INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (indicateur, annee, cle)
);

CREATE TABLE IF NOT EXISTS maroc_documents (
  url TEXT PRIMARY KEY,
  type TEXT NOT NULL,                    -- decennal | secteur
  annee INTEGER NOT NULL,
  sha256 TEXT,
  version INTEGER NOT NULL,
  message TEXT,                          -- séries non lues et raison
  traite_le TEXT NOT NULL
);
