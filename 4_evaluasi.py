import json, joblib, matplotlib.pyplot as plt
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import ConfusionMatrixDisplay, classification_report
import preprocess
from data import bagi

X, Xu, y, yu = bagi()
t = joblib.load("model/terbaik.joblib")
fungsi = getattr(preprocess, t["pra"])
model = CalibratedClassifierCV(t["model"], cv=5).fit(X.map(fungsi), y)
pred = model.predict(Xu.map(fungsi))
print(classification_report(yu, pred, digits=4))
ConfusionMatrixDisplay.from_predictions(yu, pred)
plt.savefig("model/confusion_matrix.png", dpi=150)
joblib.dump({"pra": t["pra"], "model": model}, "model/final.joblib")
r = classification_report(yu, pred, output_dict=True)
info = {"Konfigurasi": t["nama"], "Akurasi": round(r["accuracy"], 4),
        "F1 macro": round(r["macro avg"]["f1-score"], 4)}
json.dump(info, open("model/info.json", "w"))
