#!/usr/bin/env bash
# Installe Chromium et ses bibliothèques système (tests, rapport mensuel, vidéo du mois). À lancer depuis web/.
# Le miroir Ubuntu de GitHub est parfois très lent : trois essais de 8 minutes au plus.
# Interrompre un essai laisse apt-get tourner en arrière-plan (il appartient à root) avec le verrou des paquets :
# sans nettoyage, les essais suivants échouent aussitôt. On l'arrête donc et on répare dpkg avant de recommencer.
# Ce script ne tourne que sur les machines jetables de GitHub Actions.
set -uo pipefail
[ "${GITHUB_ACTIONS:-}" = "true" ] || { echo "Réservé à GitHub Actions." >&2; exit 2; }
DELAI="${DELAI:-480}"; PAUSE="${PAUSE:-15}"

# Attendre le verrou au lieu d'échouer, et retenter les téléchargements qui se bloquent.
printf 'DPkg::Lock::Timeout "120";\nAcquire::Retries "3";\nAcquire::http::Timeout "30";\nAcquire::https::Timeout "30";\n' \
  | sudo tee /etc/apt/apt.conf.d/99-observatoire > /dev/null

for i in 1 2 3; do
  timeout -k 10 "$DELAI" npx playwright install --with-deps chromium && exit 0
  echo "Installation du navigateur interrompue (essai $i)."
  [ "$i" = 3 ] && break
  sudo pkill -TERM -x apt-get; sleep 5; sudo pkill -KILL -x apt-get
  sudo dpkg --configure -a
  sleep "$PAUSE"
  echo "Nouvel essai…"
done
exit 1
