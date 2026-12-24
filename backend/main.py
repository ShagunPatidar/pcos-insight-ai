from fastapi import FastAPI

app = FastAPI(title="PCOS Insight AI")

@app.get("/health")
def health():
    return {"status": "ok"}