from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.svm import LinearSVC
from data import bagi

X, _, y, _ = bagi()
model = make_pipeline(TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True), LinearSVC())
print("F1 macro (CV):", cross_val_score(model, X, y, cv=5, scoring="f1_macro").mean())
