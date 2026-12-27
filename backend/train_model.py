"""Train a research screening model using only information a person knows."""
import joblib
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix, roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

# app name -> column name in the dataset (spaces removed before matching)
COLUMNS = {
    "age": "Age(yrs)", "weight": "Weight(Kg)", "height": "Height(Cm)", "cycle": "Cycle(R/I)",
    "weight_gain": "Weightgain(Y/N)", "hair_growth": "hairgrowth(Y/N)",
    "skin_darkening": "Skindarkening(Y/N)", "hair_loss": "Hairloss(Y/N)",
    "pimples": "Pimples(Y/N)", "fast_food": "Fastfood(Y/N)", "exercise": "Reg.Exercise(Y/N)",
}

data = pd.read_excel("PCOS_data_without_infertility.xlsx", sheet_name="Full_new")
data.columns = [c.replace(" ", "") for c in data.columns]
X = data[list(COLUMNS.values())].apply(pd.to_numeric, errors="coerce")
X.columns = list(COLUMNS)
X["cycle"] = X["cycle"].map({2: 0, 4: 1})  # 0 regular, 1 irregular; other codes unknown
y = data["PCOS(Y/N)"].astype(int)

model = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(max_iter=1000))

folds = StratifiedKFold(5, shuffle=True, random_state=42)
scores = cross_val_predict(model, X, y, cv=folds, method="predict_proba")[:, 1]
tn, fp, fn, tp = confusion_matrix(y, scores >= 0.5).ravel()
print(f"Patients: {len(y)}, with PCOS: {y.sum()}")
print(f"ROC AUC: {roc_auc_score(y, scores):.3f}")
print(f"Sensitivity: {tp / (tp + fn):.3f}  Specificity: {tn / (tn + fp):.3f}")

joblib.dump(model.fit(X, y), "model.joblib")
print("Saved model.joblib")
