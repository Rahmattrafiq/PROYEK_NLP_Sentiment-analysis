import csv, re
from pathlib import Path
from Sastrawi.Stemmer.StemmerFactory import StemmerFactory
from Sastrawi.StopWordRemover.StopWordRemoverFactory import StopWordRemoverFactory

with open(Path(__file__).parent / "data" / "kamus.csv", encoding="utf-8") as f:
    KAMUS = {r["slang"]: r["formal"] for r in csv.DictReader(f)}
NEGASI = {"tidak", "belum", "kurang", "bukan", "jangan", "tak"}
STOPWORD = set(StopWordRemoverFactory().get_stop_words()) - NEGASI
STEMMER = StemmerFactory().create_stemmer()

def p1(teks):
    t = str(teks).lower()
    t = re.sub(r"https?://\S+|www\.\S+", " ", t)
    t = re.sub(r"[^a-z\s]", " ", t)
    t = re.sub(r"(.)\1{2,}", r"\1", t)
    return " ".join(KAMUS.get(k, k) for k in t.split())

def p2(teks):
    kata = [k for k in p1(teks).split() if k not in STOPWORD]
    return STEMMER.stem(" ".join(kata))

def penanda(teks):
    """Petunjuk gaya tulisan yang dibuang praproses lain: tanda seru, tanda tanya, huruf kapital, huruf memanjang."""
    s = str(teks); huruf = [c for c in s if c.isalpha()]; k = []
    if "!" in s: k.append("xxseru")
    if s.count("!") >= 3: k.append("xxseru3")
    if "?" in s: k.append("xxtanya")
    if len(huruf) >= 8 and sum(c.isupper() for c in huruf) / len(huruf) > 0.5: k.append("xxkapital")
    if re.search(r"(.)\1{2,}", s): k.append("xxmemanjang")
    return " ".join(k)

def p3(teks):
    """P3 = P2 ditambah penanda gaya tulisan."""
    return (p2(teks) + " " + penanda(teks)).strip()
