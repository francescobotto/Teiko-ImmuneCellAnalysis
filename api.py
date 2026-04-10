from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import analysis
import pandas as pd

app = FastAPI(title="Teiko Dashboard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "API Backend is running! Use /api/frequencies to get the clinical trial data."}

@app.get("/api/stats")
def get_statistics():
    part3_df = analysis.get_melanoma_miraclib_pbmc_frequencies()
    stats_df = analysis.statistical_test_responders(part3_df)
    return {
        "raw_data": part3_df.fillna(0).to_dict(orient="records"),
        "statistics": stats_df.fillna(0).to_dict(orient="records")
    }

@app.get("/api/frequencies")
def get_frequencies():
    """
    Ritorna le frequenze calcolate dallo script analysis.py:
    sample, total_count, population, count, percentage
    """
    df = analysis.get_dashboard_frequencies()
    for col in ['response', 'project', 'gender', 'treatment', 'condition', 'time', 'sample_type']:
        if col in df.columns:
            df[col] = df[col].fillna('unknown')
    df = df.fillna(0)
    return df.to_dict(orient="records")

@app.get("/api/pvalues")
def get_pvalues(
    project: str = 'all', 
    gender: str = 'all', 
    treatment: str = 'all', 
    condition: str = 'all', 
    time: str = 'all', 
    sample_type: str = 'all'
):
    df = analysis.get_dashboard_frequencies()
    if project != 'all': df = df[df['project'] == project]
    if gender != 'all': df = df[df['gender'] == gender]
    if treatment != 'all': df = df[df['treatment'] == treatment]
    if condition != 'all': df = df[df['condition'] == condition]
    if time != 'all': df = df[df['time'].astype(str) == time]
    if sample_type != 'all': df = df[df['sample_type'] == sample_type]
    
    if df.empty:
        return {}
    
    try:
        stats = analysis.statistical_test_responders(df)
        if stats.empty: return {}
        
        # Pulisce i None per JSON
        import math
        out = {}
        for row in stats.to_dict(orient="records"):
            p_val = row.get('p_value')
            if p_val is not None and not (isinstance(p_val, float) and math.isnan(p_val)):
                out[row['population']] = p_val
        return out
    except Exception as e:
        print("Errore calcolo MW:", e)
        return {}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
