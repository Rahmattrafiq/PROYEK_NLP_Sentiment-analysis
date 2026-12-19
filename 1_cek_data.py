import pandas as pd
df = pd.read_csv("data/prdect.csv")
print(df.shape, list(df.columns))
print(df["Emotion"].value_counts())
print("Kosong:", df["Customer Review"].isna().sum())
print("Duplikat:", df["Customer Review"].duplicated().sum())
