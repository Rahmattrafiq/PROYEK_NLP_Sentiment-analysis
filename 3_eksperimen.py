import joblib, pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import GridSearchCV, StratifiedKFold
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC
from data import bagi
from preprocess import p1, p2

X, _, y, _ = bagi()
teks = {"p1": X.map(p1), "p2": X.map(p2)}
grid = {"tfidf__ngram_range": [(1, 1), (1, 2)],
        "tfidf__max_features": [5000, 10000, None],
        "svm__C": [0.01, 0.1, 1, 10]}
cv = StratifiedKFold(5, shuffle=True, random_state=42)
hasil, terbaik = [], None
for nama, pra, bobot in [("E1", "p1", None), ("E2", "p1", "balanced"),
                         ("E3", "p2", None), ("E4", "p2", "balanced")]:
    pipe = Pipeline([("tfidf", TfidfVectorizer(min_df=2, sublinear_tf=True)),
                     ("svm", LinearSVC(class_weight=bobot))])
    g = GridSearchCV(pipe, grid, scoring="f1_macro", cv=cv, n_jobs=-1).fit(teks[pra], y)
    hasil.append({"konfigurasi": nama, "f1_macro_cv": g.best_score_, **g.best_params_})
    print(hasil[-1])
    if terbaik is None or g.best_score_ > terbaik["skor"]:
        terbaik = {"nama": nama, "pra": pra, "skor": g.best_score_, "model": g.best_estimator_}
pd.DataFrame(hasil).to_csv("model/hasil_eksperimen.csv", index=False)
joblib.dump(terbaik, "model/terbaik.joblib")
