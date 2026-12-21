#!/usr/bin/env python3
"""Fetch and validate real book cover images for all 53 classical works.

Saves optimized JPEG covers to public/covers/<id>.jpg.
Sources tried in order:
  1. Open Library Search + Covers API
  2. Google Books API
  3. Wikimedia Commons API (public domain book covers / classical frontispieces)
"""

from __future__ import annotations

import io
import json
import os
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Optional, Tuple

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
COVERS_DIR = ROOT / "public" / "covers"
COVERS_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {
    "User-Agent": "BibliotecaGrecoRomanaCatalog/1.0 (https://github.com/cafe51/biblioteca-greco-romana)"
}

# (id, list of search queries for Open Library / Google Books, wikimedia fallback query)
BOOKS_QUERIES = [
    ("iliada", ["Iliad Homer", "Ilíada Homero"], "Iliad Homer book cover title page"),
    ("odisseia", ["Odyssey Homer", "Odisseia Homero"], "Odyssey Homer book cover title page"),
    ("teogonia", ["Theogony Hesiod", "Teogonia Hesíodo"], "Hesiod Theogony"),
    ("trabalhos-e-dias", ["Works and Days Hesiod", "Os Trabalhos e os Dias Hesíodo"], "Works and Days Hesiod"),
    ("hinos-homericos", ["Homeric Hymns", "Hinos Homéricos"], "Homeric Hymns"),
    ("escudo-de-hercules", ["Shield of Heracles Hesiod", "Theogony Works and Days Shield Hesiod"], "Shield of Heracles"),
    ("fabulas-esopo", ["Aesop Fables", "Fábulas Esopo"], "Aesop Fables illustration"),
    ("tragedias-esquilo", ["Aeschylus tragedies Oresteia", "Ésquilo Oresteia"], "Aeschylus Oresteia"),
    ("tragedias-sofocles", ["Sophocles tragedies Oedipus", "Sófocles tragédias Édipo"], "Sophocles Oedipus"),
    ("tragedias-euripides", ["Euripides tragedies Medea", "Eurípides Medeia"], "Euripides Medea"),
    ("comedias-aristofanes", ["Aristophanes comedies Lysistrata", "Aristófanes comédias"], "Aristophanes comedies"),
    ("comedias-menandro", ["Menander plays Dyskolos", "Menandro O Misantropo"], "Menander Dyskolos"),
    ("idilios-teocrito", ["Theocritus Idylls", "Teócrito Idílios"], "Theocritus Idylls"),
    ("alexandra-licofron", ["Lycophron Alexandra", "Licofron Alexandra"], "Lycophron Alexandra"),
    ("hinos-e-hecale-calimaco", ["Callimachus Hymns Hecale", "Callimachus poems"], "Callimachus hymns"),
    ("argonauticas-apolonio", ["Argonautica Apollonius Rhodius", "Argonáuticas Apolônio de Rodes"], "Argonautica Apollonius"),
    ("comedias-plauto", ["Plautus comedies Amphitryon", "Plauto comédias"], "Plautus comedies"),
    ("comedias-terencio", ["Terence comedies", "Terêncio comédias"], "Terence comedies"),
    ("batracomiomaquia", ["Batrachomyomachia", "Battle of Frogs and Mice Homer"], "Batrachomyomachia"),
    ("carme-64-catulo", ["Catullus poems Carmen 64", "Catullus complete poems"], "Catullus poems"),
    ("bucolicas-virgilio", ["Virgil Eclogues", "Virgílio Bucólicas"], "Virgil Eclogues"),
    ("eneida", ["Aeneid Virgil", "Eneida Virgílio"], "Aeneid Virgil"),
    ("heroides-ovidio", ["Ovid Heroides", "Ovídio Heroides"], "Ovid Heroides"),
    ("metamorfoses-ovidio", ["Ovid Metamorphoses", "Ovídio Metamorfoses"], "Ovid Metamorphoses"),
    ("fastos-ovidio", ["Ovid Fasti", "Ovídio Fastos"], "Ovid Fasti"),
    ("fabulas-higino", ["Hyginus Fabulae", "Myths of Hyginus"], "Hyginus Fabulae"),
    ("fabulas-fedro", ["Phaedrus Fables", "Fedro Fábulas"], "Phaedrus Fables"),
    ("quereas-e-calirroe", ["Chariton Callirhoe", "Quéreas e Calírroe"], "Chariton Callirhoe"),
    ("tragedias-seneca", ["Seneca Tragedies", "Sêneca tragédias Medeia"], "Seneca tragedies"),
    ("satyricon", ["Satyricon Petronius", "Satyricon Petrônio"], "Petronius Satyricon"),
    ("farsalia-lucano", ["Lucan Pharsalia Civil War", "Lucano Farsália"], "Lucan Pharsalia"),
    ("argonauticas-valerio-flaco", ["Valerius Flaccus Argonautica", "Argonautica Valerius Flaccus"], "Valerius Flaccus Argonautica"),
    ("tebaida-estacio", ["Statius Thebaid", "Thebaid Statius"], "Statius Thebaid"),
    ("aquileida-estacio", ["Statius Achilleid", "Achilleid Statius"], "Statius Achilleid"),
    ("punicas-silio-italico", ["Silius Italicus Punica", "Punica Silius"], "Silius Italicus Punica"),
    ("biblioteca-mitologica-apolodoro", ["Apollodorus Library Greek Mythology", "Biblioteca Mitológica Apolodoro"], "Apollodorus Library"),
    ("fabulas-babrio", ["Babrius Fables", "Babrius Phaedrus Fables"], "Babrius Fables"),
    ("efesiacas", ["Xenophon of Ephesus Ephesian Tale", "Anthia and Habrocomes"], "Xenophon of Ephesus"),
    ("metamorfoses-antonino-liberal", ["Antoninus Liberalis Metamorphoses", "Metamorphoses Antoninus Liberalis"], "Antoninus Liberalis"),
    ("historia-verdadeira-luciano", ["Lucian True Story", "Luciano História Verdadeira"], "Lucian True Story"),
    ("asno-de-ouro-apuleio", ["Golden Ass Apuleius", "O Asno de Ouro Apuleio"], "Apuleius Golden Ass"),
    ("leucipa-e-clitofonte", ["Achilles Tatius Leucippe Clitophon", "Leucippe and Clitophon"], "Achilles Tatius Leucippe"),
    ("cartas-alcifron", ["Alciphron letters", "Letters of Alciphron"], "Alciphron letters"),
    ("dafnis-e-cloe", ["Daphnis and Chloe Longus", "Dáfnis e Cloé Longo"], "Daphnis and Chloe Longus"),
    ("apolonio-rei-de-tiro", ["Apollonius of Tyre", "History of Apollonius King of Tyre"], "Apollonius of Tyre"),
    ("romance-de-alexandre", ["Alexander Romance Pseudo-Callisthenes", "Greek Alexander Romance"], "Alexander Romance manuscript"),
    ("pos-homericas-quinto", ["Quintus of Smyrna Fall of Troy", "Posthomerica Quintus"], "Quintus of Smyrna"),
    ("tomada-de-troia-trifiodoro", ["Triphiodorus Taking of Ilios", "Oppian Colluthus Tryphiodorus"], "Tryphiodorus"),
    ("etiopicas-heliodoro", ["Heliodorus Aethiopica Ethiopian Story", "Aethiopica Heliodorus"], "Heliodorus Aethiopica"),
    ("rapto-de-proserpina-claudiano", ["Claudian Rape of Proserpine", "De Raptu Proserpinae Claudian"], "Rape of Proserpine"),
    ("dionisiacas-nono", ["Nonnus Dionysiaca", "Dionysiaca Nonnus"], "Nonnus Dionysiaca"),
    ("hero-e-leandro-museu", ["Musaeus Hero and Leander", "Hero and Leander Musaeus"], "Hero and Leander painting"),
    ("rapto-de-helena-coluto", ["Colluthus Rape of Helen", "Oppian Colluthus"], "Abduction of Helen painting"),
    # Novas 29 obras da ampliação do escopo
    ("fragmentos-arquiloco", ["Archilochus poems fragments", "Archilochus Greek lyric"], "Archilochus poetry"),
    ("fragmentos-alceu", ["Alcaeus Sappho poems", "Alcaeus fragments Greek lyric"], "Alcaeus poetry"),
    ("poemas-safo", ["Sappho poems fragments", "Safo poemas"], "Sappho poems"),
    ("elegias-teognis", ["Theognis elegies", "Theognis poems"], "Theognis elegy"),
    ("fragmentos-anacreonte", ["Anacreon poems fragments", "Anacreonte poemas"], "Anacreon poetry"),
    ("odes-pindaro", ["Pindar odes", "Píndaro odes epinícios"], "Pindar odes"),
    ("epinicios-ditirambos-baquilides", ["Bacchylides odes poems", "Bacchylides complete poems"], "Bacchylides"),
    ("mimos-herondas", ["Herodas mimes", "Herondas Mimiambi"], "Herodas mimes"),
    ("idilios-epilios-mosco-bion", ["Greek Bucolic Poets Theocritus Bion Moschus", "Moschus Bion poems"], "Moschus Europa"),
    ("antologia-grega", ["Greek Anthology Palatine", "Poemas da Antologia Grega"], "Greek Anthology"),
    ("da-natureza-das-coisas-lucrecio", ["Lucretius De Rerum Natura", "On the Nature of Things Lucretius"], "Lucretius De Rerum Natura"),
    ("sofrimentos-de-amor-partenio", ["Parthenius Love Romances", "Parthenius Erotika Pathemata"], "Parthenius Nicaea"),
    ("georgicas-virgilio", ["Virgil Georgics", "Virgílio Geórgicas"], "Virgil Georgics"),
    ("satiras-epistolas-horacio", ["Horace Satires Epistles", "Horácio Sátiras"], "Horace Satires"),
    ("elegias-propercio", ["Propertius Elegies", "Propércio Elegias"], "Propertius Elegies"),
    ("elegias-tibulo", ["Tibullus Elegies", "Tibulo Elegias"], "Tibullus Elegies"),
    ("odes-epodos-horacio", ["Horace Odes Epodes", "Horácio Odes"], "Horace Odes"),
    ("amores-arte-de-amar-ovidio", ["Ovid Art of Love Amores", "Ovídio Arte de Amar"], "Ovid Ars Amatoria"),
    ("apocoloquintose-seneca", ["Seneca Apocolocyntosis", "Apocolocyntosis Pumpkinification"], "Seneca Apocolocyntosis"),
    ("bucolicas-calpurnio-nemesiano", ["Calpurnius Siculus Nemesianus", "Minor Latin Poets Calpurnius"], "Calpurnius Siculus"),
    ("satiras-persio", ["Persius Satires", "Juvenal and Persius Satires"], "Persius Satires"),
    ("epigramas-marcial", ["Martial Epigrams", "Marcial Epigramas"], "Martial Epigrams"),
    ("satiras-juvenal", ["Juvenal Satires", "Juvenal Sátiras"], "Juvenal Satires"),
    ("hinos-orficos", ["Orphic Hymns", "Hinos Órficos"], "Orphic Hymns"),
    ("vida-apolonio-tiana-filostrato", ["Philostratus Life of Apollonius of Tyana", "Life of Apollonius Philostratus"], "Apollonius of Tyana"),
    ("pervigilium-veneris", ["Pervigilium Veneris", "Vigil of Venus"], "Pervigilium Veneris"),
    ("relatos-guerra-troia-dictis-dares", ["Trojan War Dictys Dares", "Chronicles of the Trojan War Dictys"], "Dictys Cretensis"),
    ("fabulas-aviano", ["Avianus Fables", "Minor Latin Poets Avianus"], "Avianus Fables"),
    ("argonauticas-orficas", ["Orphic Argonautica", "Argonautica Orpheus"], "Orpheus Argonautica"),
]


def http_get(url: str, timeout: int = 18) -> Optional[bytes]:
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status != 200:
                return None
            return resp.read()
    except Exception:
        return None


def http_get_json(url: str, timeout: int = 18) -> Optional[dict]:
    data = http_get(url, timeout=timeout)
    if not data:
        return None
    try:
        return json.loads(data.decode("utf-8"))
    except Exception:
        return None


def process_and_validate_image(raw: bytes, min_w: int = 140, min_h: int = 200) -> Optional[Tuple[bytes, int, int]]:
    if len(raw) < 4000:
        return None
    try:
        img = Image.open(io.BytesIO(raw))
        img.load()
    except Exception:
        return None

    w, h = img.size
    if w < min_w or h < min_h:
        return None
    # Reject overly wide banners (aspect ratio w/h > 1.15)
    if (w / h) > 1.15:
        return None
    # Convert to RGB JPEG
    if img.mode in ("RGBA", "LA", "P"):
        bg = Image.new("RGB", img.size, (247, 244, 238))
        rgba = img.convert("RGBA")
        bg.paste(rgba, mask=rgba.split()[-1])
        img = bg
    elif img.mode != "RGB":
        img = img.convert("RGB")

    # Resize down to max width 420 while preserving aspect ratio
    if img.width > 420:
        new_h = round(img.height * (420 / img.width))
        img = img.resize((420, new_h), Image.Resampling.LANCZOS)

    out = io.BytesIO()
    img.save(out, format="JPEG", quality=86, optimize=True)
    result = out.getvalue()
    if len(result) < 3500:
        return None
    return result, img.width, img.height


def try_open_library(queries: list[str]) -> Optional[Tuple[bytes, int, int, str]]:
    for q in queries:
        url = f"https://openlibrary.org/search.json?q={urllib.parse.quote(q)}&limit=10"
        data = http_get_json(url)
        if not data:
            continue
        docs = data.get("docs", [])
        # Collect candidate cover_i
        cover_ids = []
        for d in docs:
            cid = d.get("cover_i")
            if cid and cid not in cover_ids:
                cover_ids.append(cid)
        for cid in cover_ids[:6]:
            img_url = f"https://covers.openlibrary.org/b/id/{cid}-L.jpg?default=false"
            raw = http_get(img_url)
            if not raw:
                continue
            processed = process_and_validate_image(raw)
            if processed:
                jpg, w, h = processed
                return jpg, w, h, f"openlibrary:{cid}"
    return None


def try_google_books(queries: list[str]) -> Optional[Tuple[bytes, int, int, str]]:
    for q in queries:
        url = f"https://www.googleapis.com/books/v1/volumes?q={urllib.parse.quote(q)}&maxResults=8"
        data = http_get_json(url)
        if not data:
            continue
        items = data.get("items", [])
        for item in items:
            vi = item.get("volumeInfo", {})
            links = vi.get("imageLinks") or {}
            thumb = links.get("thumbnail") or links.get("smallThumbnail")
            if not thumb:
                continue
            thumb = thumb.replace("http://", "https://").replace("&edge=curl", "")
            # Try zoom=2 first for higher resolution, then original thumbnail
            candidates = []
            if "zoom=1" in thumb:
                candidates.append(thumb.replace("zoom=1", "zoom=2"))
            candidates.append(thumb)
            for c_url in candidates:
                raw = http_get(c_url)
                if not raw:
                    continue
                processed = process_and_validate_image(raw)
                if processed:
                    jpg, w, h = processed
                    return jpg, w, h, f"googlebooks:{item.get('id', '?')}"
    return None


def try_wikimedia(query: str) -> Optional[Tuple[bytes, int, int, str]]:
    params = urllib.parse.urlencode({
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrnamespace": "6",
        "gsrsearch": query,
        "gsrlimit": "8",
        "prop": "imageinfo",
        "iiprop": "url|mime|size",
        "iiurlwidth": "420",
    })
    url = f"https://commons.wikimedia.org/w/api.php?{params}"
    data = http_get_json(url)
    if not data:
        return None
    pages = list((data.get("query") or {}).get("pages", {}).values())
    for p in pages:
        infos = p.get("imageinfo") or []
        if not infos:
            continue
        info = infos[0]
        mime = info.get("mime", "")
        if mime not in ("image/jpeg", "image/png", "image/webp"):
            continue
        w = info.get("width", 0)
        h = info.get("height", 0)
        if w == 0 or h == 0 or (w / h) > 1.05:
            continue
        img_url = info.get("thumburl") or info.get("url")
        if not img_url:
            continue
        raw = http_get(img_url)
        if not raw:
            continue
        processed = process_and_validate_image(raw)
        if processed:
            jpg, out_w, out_h = processed
            return jpg, out_w, out_h, f"wikimedia:{p.get('title', '?')[:45]}"
    return None


def main() -> int:
    only_missing = "--only-missing" in sys.argv
    ok = 0
    failed = []
    for book_id, queries, wiki_query in BOOKS_QUERIES:
        dest = COVERS_DIR / f"{book_id}.jpg"
        if only_missing and dest.exists() and dest.stat().st_size >= 4000:
            ok += 1
            print(f"[SKIP] {book_id}: already exists ({dest.stat().st_size // 1024} KB)")
            continue

        result = try_open_library(queries)
        if not result:
            result = try_google_books(queries)
        if not result:
            result = try_wikimedia(wiki_query)

        if result:
            jpg, w, h, src = result
            dest.write_bytes(jpg)
            ok += 1
            print(f"[OK]   {book_id:32s} {w}x{h} {len(jpg)/1024:5.1f}KB  {src}")
        else:
            failed.append(book_id)
            print(f"[FAIL] {book_id}")
        time.sleep(0.15)

    print(f"\nSummary: {ok}/{len(BOOKS_QUERIES)} covers saved.")
    if failed:
        print("Failed:", ", ".join(failed))
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
