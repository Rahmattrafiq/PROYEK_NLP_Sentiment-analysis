# Cara menjalankan (dari folder utama proyek)
1. python -m venv .venv  lalu  .venv\Scripts\activate
2. pip install -r requirements.txt
3. Simpan dataset sebagai data/prdect.csv
4. python 1_cek_data.py
5. python 2_baseline.py
6. python 3_eksperimen.py
7. python 4_evaluasi.py   (jalankan sekali, setelah eksperimen final)
8. python app/app.py  lalu buka http://127.0.0.1:5000
