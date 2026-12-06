"""Alertes techniques. Par défaut, elles sont écrites dans data/alerts.md ; le workflow GitHub en fait un
ticket (issue) dans le dépôt. Si TELEGRAM_BOT_TOKEN et TELEGRAM_CHAT_ID sont définis (secrets GitHub),
elles partent aussi sur Telegram. Aucun secret n'est stocké dans le code."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal

import httpx

Level = Literal["erreur", "structure", "anomalie", "info"]
_ICON = {"erreur": "🔴", "structure": "🟠", "anomalie": "🟡", "info": "🔵"}


@dataclass
class Alerts:
    items: list[tuple[Level, str, str]] = field(default_factory=list)

    def add(self, level: Level, source_id: str, message: str) -> None:
        self.items.append((level, source_id, message))

    @property
    def actionable(self) -> bool:
        return any(level != "info" for level, _, _ in self.items)

    def render(self) -> str:
        lines = ["# Alertes de collecte", ""]
        for level, source_id, message in self.items:
            lines.append(f"- {_ICON[level]} **{level}** · `{source_id}` · {message}")
        return "\n".join(lines) + "\n"

    def write(self, path: Path) -> None:
        """Le fichier n'existe que s'il y a quelque chose à traiter (il déclenche un ticket GitHub)."""
        if self.actionable:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(self.render(), encoding="utf-8")
        elif path.exists():
            path.unlink()

    def send_telegram(self, client: httpx.Client | None = None) -> bool:
        token = os.environ.get("TELEGRAM_BOT_TOKEN")
        chat_id = os.environ.get("TELEGRAM_CHAT_ID")
        if not (token and chat_id and self.actionable):
            return False
        text = "Observatoire Assurance Tunisie\n" + "\n".join(
            f"{_ICON[lv]} {src} : {msg}" for lv, src, msg in self.items if lv != "info"
        )
        c = client or httpx.Client(timeout=20)
        try:
            r = c.post(f"https://api.telegram.org/bot{token}/sendMessage",
                       data={"chat_id": chat_id, "text": text[:4000]})
            return r.status_code == 200
        except httpx.HTTPError:
            return False
        finally:
            if client is None:
                c.close()
