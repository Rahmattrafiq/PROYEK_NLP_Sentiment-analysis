import pandas as pd
from sklearn.model_selection import train_test_split

def muat():
    df = pd.read_csv("data/prdect.csv")
    df = df.dropna(subset=["Customer Review", "Emotion"])
    return df.drop_duplicates(subset=["Customer Review"])

def bagi():
    df = muat()
    return train_test_split(df["Customer Review"], df["Emotion"], test_size=0.2,
                            stratify=df["Emotion"], random_state=42)
