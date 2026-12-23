"""Configuration centrale. Aucun secret ici : tout passe par des variables d'environnement."""

from __future__ import annotations

import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = Path(os.environ.get("OAT_DATA_DIR", PROJECT_ROOT / "data"))
DB_PATH = Path(os.environ.get("OAT_DB_PATH", DATA_DIR / "oat.sqlite"))
RAW_DIR = DATA_DIR / "raw"
PUBLIC_DIR = DATA_DIR / "public"
LOGOS_DIR = Path(os.environ.get("OAT_LOGOS_DIR", PROJECT_ROOT / "web" / "public" / "logos"))
ACTUALITES_DIR = Path(os.environ.get("OAT_ACTUALITES_DIR", PROJECT_ROOT / "web" / "public" / "actualites"))
TEXTES_DIR = Path(os.environ.get("OAT_TEXTES_DIR", PROJECT_ROOT / "web" / "public" / "textes"))
RAPPORTS_DIR = Path(os.environ.get("OAT_RAPPORTS_DIR", PROJECT_ROOT / "web" / "public" / "rapports"))
ALERTS_PATH = Path(os.environ.get("OAT_ALERTS_PATH", DATA_DIR / "alerts.md"))

USER_AGENT = os.environ.get(
    "OAT_USER_AGENT",
    "ObservatoireAssuranceTN/0.2 (collecte publique, respect robots.txt ; projet personnel non commercial)",
)

# Délai minimal entre deux requêtes vers un même hôte (secondes). CMF publie Crawl-delay: 10.
MIN_DELAY_SECONDS = float(os.environ.get("OAT_MIN_DELAY", "10"))
TIMEOUT_SECONDS = float(os.environ.get("OAT_TIMEOUT", "45"))
MAX_RETRIES = int(os.environ.get("OAT_MAX_RETRIES", "3"))

# Les documents bruts plus gros que ce seuil (après gzip) ne sont conservés que par empreinte + URL.
RAW_MAX_BYTES = 1_000_000
