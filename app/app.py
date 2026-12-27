import io
import json
import sys
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from flask import Flask, jsonify, render_template, request, send_file

AKAR = Path(__file__).resolve().parent.parent
sys.path.append(str(AKAR))
import preprocess

MODEL_DIR = AKAR / "model"  # berisi final.joblib dan info.json (model P3)
paket = joblib.load(MODEL_DIR / "final.joblib")
info = json.loads((MODEL_DIR / "info.json").read_text())

app = Flask(__name__)
csv_terakhir = ""

CSS = {
    "Senang/Suka": "pos",
    "Sedih/Takut": "neg",
    "Marah": "mrh",
}

EMOSI_META = {
    "Senang/Suka": ("😊", "Senang / Suka", "pos"),
    "Sedih/Takut": ("😞", "Sedih / Kecewa", "neg"),
    "Marah": ("😠", "Marah", "mrh"),
}


def prediksi_aturan(paket_model, teks):
    """A: label dari SVM langsung (dipakai). Skor keyakinan dari probabilitas terkalibrasi."""
    kal = paket_model["kalibrasi"]
    kelas = kal.classes_
    prob = kal.predict_proba(teks)
    aturan = paket_model.get("aturan", "A")
    if aturan == "A":
        label = np.asarray(paket_model["svm"].predict(teks))
    elif aturan == "B":
        label = kelas[prob.argmax(axis=1)]
    else:
        label = kelas[(prob / paket_model["prior"]).argmax(axis=1)]
    return label, prob, kelas


@app.template_filter("css")
def css(nama):
    return CSS.get(nama, "lain")


@app.template_filter("koma")
def koma(x, n=2):
    return f"{x:.{n}f}".replace(".", ",")


def prediksi(daftar):
    fungsi = getattr(preprocess, paket["pra"])
    label, prob, kelas = prediksi_aturan(paket, [fungsi(t) for t in daftar])
    hasil = []
    for l, p in zip(label, prob):
        skor = dict(zip(kelas, map(float, p)))
        lain = sorted(((k, v) for k, v in skor.items() if k != l), key=lambda x: -x[1])
        hasil.append([(l, skor[l])] + lain)
    return hasil


def bangun_meta_tunggal(teks, tunggal):
    if not tunggal:
        return {
            "has_result": "0",
            "text": teks or "",
            "label": "",
            "label_text": "",
            "emoji": "💬",
            "score": "",
            "tone": "pos",
        }
    top_label, top_score = tunggal[0]
    emoji, label_text, tone = EMOSI_META.get(top_label, ("💬", top_label, "neg"))
    return {
        "has_result": "1",
        "text": teks or "",
        "label": top_label,
        "label_text": label_text,
        "emoji": emoji,
        "score": f"{top_score * 100:.1f}",
        "tone": tone,
    }


def bangun_ringkasan_grafik(tunggal, tabel, nama_berkas=""):
    if tabel:
        pos = sum(1 for _, emo, _ in tabel if emo == "Senang/Suka")
        mrh = sum(1 for _, emo, _ in tabel if emo == "Marah")
        neg = sum(1 for _, emo, _ in tabel if emo == "Sedih/Takut")
        return {
            "csv_total": len(tabel),
            "csv_pos": pos,
            "csv_mrh": mrh,
            "csv_neg": neg,
            "has_text": "0",
            "text_pos": 0.0,
            "text_mrh": 0.0,
            "text_neg": 0.0,
            "caption": f"Sumber: Batch CSV ({nama_berkas or 'hasil'})",
        }
    if tunggal:
        skor_map = dict(tunggal)
        return {
            "csv_total": 0,
            "csv_pos": 0,
            "csv_mrh": 0,
            "csv_neg": 0,
            "has_text": "1",
            "text_pos": round(skor_map.get("Senang/Suka", 0.0) * 100, 2),
            "text_mrh": round(skor_map.get("Marah", 0.0) * 100, 2),
            "text_neg": round(skor_map.get("Sedih/Takut", 0.0) * 100, 2),
            "caption": "Sumber: Prediksi Teks (probabilitas %)",
        }
    return {
        "csv_total": 0,
        "csv_pos": 0,
        "csv_mrh": 0,
        "csv_neg": 0,
        "has_text": "0",
        "text_pos": 0.0,
        "text_mrh": 0.0,
        "text_neg": 0.0,
        "caption": "Menunggu hasil Prediksi Teks atau Prediksi CSV",
    }


@app.route("/", methods=["GET", "POST"])
def beranda():
    global csv_terakhir
    galat = ""
    tab = "tunggal"
    teks = ""
    tunggal = None
    tabel = []
    nama_berkas = ""

    if request.method == "GET":
        csv_terakhir = ""
    elif request.form.get("aksi") == "csv":
        tab = "csv"
        csv_terakhir = ""
        berkas = request.files.get("berkas")
        if not berkas or not berkas.filename:
            galat = "Pilih berkas CSV terlebih dahulu."
        else:
            try:
                df = pd.read_csv(berkas)
            except Exception:
                df = None
            if df is None or ("ulasan" not in df.columns and "Customer Review" not in df.columns):
                galat = "Berkas harus berupa CSV dengan kolom bernama ulasan."
            else:
                kolom_teks = "ulasan" if "ulasan" in df.columns else "Customer Review"
                daftar = df[kolom_teks].dropna().astype(str).tolist()
                if not daftar:
                    galat = f"Kolom {kolom_teks} tidak berisi data."
                else:
                    hasil = prediksi(daftar)
                    tabel = [(t, p[0][0], p[0][1]) for t, p in zip(daftar, hasil)]
                    nama_berkas = berkas.filename
                    csv_terakhir = pd.DataFrame(
                        tabel, columns=["ulasan", "emosi", "skor"]
                    ).to_csv(index=False)
    else:
        tab = "tunggal"
        teks = request.form.get("ulasan", "").strip()
        if not teks:
            galat = "Isi ulasan terlebih dahulu."
        else:
            tunggal = prediksi([teks])[0]

    meta = bangun_meta_tunggal(teks, tunggal)
    grafik = bangun_ringkasan_grafik(tunggal, tabel, nama_berkas)

    return render_template(
        "index.html",
        tab=tab,
        galat=galat,
        info=info,
        teks=teks,
        tunggal=tunggal,
        tabel=tabel,
        nama_berkas=nama_berkas,
        meta=meta,
        grafik=grafik,
    )


@app.post("/bersihkan-csv")
def bersihkan_csv():
    global csv_terakhir
    csv_terakhir = ""
    return jsonify({"ok": True})


@app.route("/unduh")
def unduh():
    if not csv_terakhir:
        return ("Belum ada hasil CSV untuk diunduh.", 404)
    return send_file(
        io.BytesIO(csv_terakhir.encode("utf-8")),
        mimetype="text/csv",
        as_attachment=True,
        download_name="hasil.csv",
    )


if __name__ == "__main__":
    app.run(debug=True)