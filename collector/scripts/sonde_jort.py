"""Sonde ponctuelle du site du Journal officiel (www.iort.tn), lancée par le workflow « Sonde JORT ».

Lecture seule, 10 s entre deux requêtes. Suit la redirection de session du site (WebDev) puis affiche
le texte et les liens de la page principale, et des pages dont les adresses sont passées en argument.
"""
import re
import sys
import time

import requests
from bs4 import BeautifulSoup

UA = "ObservatoireAssuranceTN/0.2"
BASE = "https://www.iort.tn"
s = requests.Session()
s.headers["User-Agent"] = UA
# cookie que le JavaScript de la page d'accueil pose avant de rediriger (largeur de la fenêtre)
s.cookies.set("wbNavigateurLargeur", "1280", domain="www.iort.tn", path="/")


def show(r: requests.Response) -> BeautifulSoup:
    print(f"===== {r.url} : HTTP {r.status_code}, {len(r.content)} octets, {r.headers.get('content-type')}")
    soup = BeautifulSoup(r.text, "html.parser")
    print(re.sub(r"\s+", " ", soup.get_text(" "))[:4000])
    print("--- liens")
    for a in soup.find_all(["a", "form", "iframe"]):
        u = a.get("href") or a.get("action") or a.get("src")
        if u:
            print(" ", re.sub(r"\s+", " ", a.get_text(" "))[:80], "->", u)
    return soup


def get(url: str) -> requests.Response:
    r = s.get(url, timeout=60)
    m = re.search(r'location\.replace\("([^"]+)"\)', r.text)
    if m:  # redirection en JavaScript propre à la session
        time.sleep(10)
        r = s.get(BASE + m.group(1), timeout=60)
    return r


show(get(BASE + "/siteiort/"))
for u in sys.argv[1:]:
    time.sleep(10)
    show(get(u if u.startswith("http") else BASE + u))
