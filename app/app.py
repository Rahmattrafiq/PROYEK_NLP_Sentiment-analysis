import io, json, sys
from pathlib import Path
import joblib, numpy as np, pandas as pd
from flask import Flask, render_template, request, send_file

AKAR = Path(__file__).resolve().parent.parent
sys.path.append(str(AKAR))
import preprocess

MODEL_DIR = AKAR / "model"   # berisi final.joblib dan info.json (model P3)
paket = joblib.load(MODEL_DIR / "final.joblib")
info = json.loads((MODEL_DIR / "info.json").read_text())
app = Flask(__name__)
csv_terakhir = ""

def prediksi_aturan(paket, teks):
    """A: label dari SVM langsung (dipakai). Skor keyakinan dari probabilitas terkalibrasi."""
    kal = paket["kalibrasi"]; kelas = kal.classes_
    prob = kal.predict_proba(teks)
    if paket["aturan"] == "A":
        label = np.asarray(paket["svm"].predict(teks))
    elif paket["aturan"] == "B":
        label = kelas[prob.argmax(axis=1)]
    else:
        label = kelas[(prob / paket["prior"]).argmax(axis=1)]
    return label, prob, kelas

CSS = {"Senang/Suka": "pos", "Sedih/Takut": "neg", "Marah": "mrh"}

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
        hasil.append([(l, skor[l])] + lain)   # label terpilih selalu di urutan pertama
    return hasil

KOSONG = dict(teks="", tunggal=None, tabel=[], nama_berkas="")
state = dict(KOSONG)

@app.route("/", methods=["GET", "POST"])
def beranda():
    global csv_terakhir
    galat, tab = "", "tunggal"
    if request.method == "GET":
        state.update(KOSONG)
        csv_terakhir = ""
    elif request.form.get("aksi") == "csv":
        tab = "csv"
        state.update(tabel=[], nama_berkas="")
        csv_terakhir = ""
        berkas = request.files.get("berkas")
        if not berkas or not berkas.filename:
            galat = "Pilih berkas CSV terlebih dahulu."
        else:
            try:
                df = pd.read_csv(berkas)
            except Exception:
                df = None
            if df is None or "ulasan" not in df.columns:
                galat = "Berkas harus berupa CSV dengan kolom bernama ulasan."
            else:
                daftar = df["ulasan"].dropna().astype(str).tolist()
                if not daftar:
                    galat = "Kolom ulasan tidak berisi data."
                else:
                    hasil = prediksi(daftar)
                    tabel = [(t, p[0][0], p[0][1]) for t, p in zip(daftar, hasil)]
                    state.update(tabel=tabel, nama_berkas=berkas.filename)
                    csv_terakhir = pd.DataFrame(tabel, columns=["ulasan", "emosi", "skor"]).to_csv(index=False)
    else:
        state.update(teks=request.form.get("ulasan", "").strip(), tunggal=None)
        if not state["teks"]:
            galat = "Isi ulasan terlebih dahulu."
        else:
            state["tunggal"] = prediksi([state["teks"]])[0]
    return render_template("index.html", tab=tab, galat=galat, info=info, **state)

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