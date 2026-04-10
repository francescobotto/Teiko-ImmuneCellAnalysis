import sqlite3
import pandas as pd
import scipy.stats as stats
import seaborn as sns
import matplotlib.pyplot as plt
import os


# PART 2: returns the relative frequencies of each cell type per sample
def get_relative_frequencies(db_path: str = 'clinical_data.db') -> pd.DataFrame:
    """
    Returns:
    [sample, total_count, population, count, percentage]
    """
    query = """
    SELECT 
        sample_id AS sample,
        SUM(count) OVER (PARTITION BY sample_id) AS total_count,
        population,
        count,
        ROUND((count * 100.0) / SUM(count) OVER (PARTITION BY sample_id), 2) AS percentage
    FROM cell_counts
    ORDER BY sample_id, population;
    """
    conn = sqlite3.connect(db_path)
    df = pd.read_sql_query(query, conn)
    conn.close()
    return df

# Version for the dashboard
def get_dashboard_frequencies(db_path: str = 'clinical_data.db') -> pd.DataFrame:
    """
    Extended function specifically for the React clinical dashboard, 
    injecting metadata joins (response, project, gender, treatment).
    """
    query = """
    SELECT 
        cc.sample_id AS sample,
        su.response,
        su.project_id AS project,
        su.sex AS gender,
        su.treatment,
        su.condition,
        sa.time_from_treatment_start AS time,
        sa.sample_type AS sample_type,
        SUM(cc.count) OVER (PARTITION BY cc.sample_id) AS total_count,
        cc.population,
        cc.count,
        ROUND((cc.count * 100.0) / SUM(cc.count) OVER (PARTITION BY cc.sample_id), 2) AS percentage
    FROM cell_counts cc
    LEFT JOIN samples sa ON cc.sample_id = sa.sample_id
    LEFT JOIN subjects su ON sa.subject_id = su.subject_id
    ORDER BY cc.sample_id, cc.population;
    """
    conn = sqlite3.connect(db_path)
    df = pd.read_sql_query(query, conn)
    conn.close()
    return df

# PART 3.1: returns the relative frequencies of each cell type per sample for melanoma PBMC samples from patients treated with miraclib
def get_melanoma_miraclib_pbmc_frequencies(db_path: str = 'clinical_data.db') -> pd.DataFrame:
    """
    Returns:
    [sample, population, percentage, response]
    """
    query = """
    WITH freq AS (
        SELECT 
            sample_id,
            population,
            ROUND((count * 100.0) / SUM(count) OVER (PARTITION BY sample_id), 2) AS percentage
        FROM cell_counts
    )
    SELECT 
        f.sample_id AS sample,
        f.population,
        f.percentage,
        su.response
    FROM freq f
    JOIN samples sa ON f.sample_id = sa.sample_id
    JOIN subjects su ON sa.subject_id = su.subject_id
    WHERE su.condition = 'melanoma' 
      AND su.treatment = 'miraclib' 
      AND sa.sample_type = 'PBMC'
      AND su.response IN ('yes', 'no')
    ORDER BY f.sample_id, f.population;
    """
    conn = sqlite3.connect(db_path)
    df = pd.read_sql_query(query, conn)
    conn.close()
    return df

# PART 3.2: boxplot for responders vs non-responders
def plot_responders_boxplot(df: pd.DataFrame, output_filename: str = 'responders_boxplot.png'):
    plt.figure(figsize=(12, 6))
    
    palette = {"yes": "#2ecc71", "no": "#e74c3c"}
    
    sns.boxplot(
        data=df, 
        x='population', 
        y='percentage', 
        hue='response', 
        palette=palette
    )
    
    plt.title('Cell Population Relative Frequencies: Responders vs Non-Responders', fontsize=16)
    plt.ylabel('Relative Frequency (%)', fontsize=12)
    plt.xlabel('Immune Cell Population', fontsize=12)
    plt.legend(title='Response (miraclib)')
    
    plt.tight_layout()
    plt.savefig(output_filename, dpi=300)
    plt.close()
    print(f"Boxplot saved as {output_filename}")

# PART 3.3: statistical test for responders vs non-responders
def statistical_test_responders(df: pd.DataFrame) -> pd.DataFrame:

    populations = df['population'].unique()
    results = []
    
    for pop in populations:
        pop_df = df[df['population'] == pop]
        responders = pop_df[pop_df['response'] == 'yes']['percentage']
        non_responders = pop_df[pop_df['response'] == 'no']['percentage']
        
        # Mann-Whitney U Test
        try:
            stat, p_val = stats.mannwhitneyu(responders, non_responders, alternative='two-sided')
        except ValueError:
            stat, p_val = None, None
        
        mean_resp = responders.mean() if not responders.empty else 0
        mean_non_resp = non_responders.mean() if not non_responders.empty else 0
        
        results.append({
            'population': pop,
            'p_value': p_val,
            'stat': stat,
            'mean_responder': round(mean_resp, 2),
            'mean_non_responder': round(mean_non_resp, 2),
            'significant': 'Yes' if p_val is not None and p_val < 0.05 else 'No'
        })
        
    return pd.DataFrame(results).dropna(subset=['p_value']).sort_values(by='p_value')

# PART 4: Data Subset Analysis
def run_data_subset_analysis(db_path: str = 'clinical_data.db'):

    conn = sqlite3.connect(db_path)
    
    # 1. Base query for identifying samples
    base_query = """
    FROM subjects su
    JOIN samples sa ON su.subject_id = sa.subject_id
    WHERE su.condition = 'melanoma'
      AND sa.sample_type = 'PBMC'
      AND sa.time_from_treatment_start = 0
      AND su.treatment = 'miraclib'
    """
    
    
    # 1. Samples per project
    q_proj = f"SELECT su.project_id, COUNT(sa.sample_id) AS sample_count {base_query} GROUP BY su.project_id;"
    df_proj = pd.read_sql_query(q_proj, conn)
    print("\n1. How many samples from each project:")
    print(df_proj.to_string(index=False))
    
    # 2. Subjects by response
    q_resp = f"SELECT su.response, COUNT(DISTINCT su.subject_id) AS subject_count {base_query} AND su.response IN ('yes', 'no') GROUP BY su.response;"
    df_resp = pd.read_sql_query(q_resp, conn)
    print("\n2. How many subjects were responders/non-responders:")
    print(df_resp.to_string(index=False))
    
    # 3. Subjects by sex
    q_sex = f"SELECT su.sex, COUNT(DISTINCT su.subject_id) AS subject_count {base_query} GROUP BY su.sex;"
    df_sex = pd.read_sql_query(q_sex, conn)
    print("\n3. How many subjects were males/females:")
    print(df_sex.to_string(index=False))
    
    # 4. Average B cells for Melanoma male responders at time=0
    q_avg_b = """
    SELECT ROUND(AVG(c.count), 2) AS avg_b_cells
    FROM subjects su
    JOIN samples sa ON su.subject_id = sa.subject_id
    JOIN cell_counts c ON sa.sample_id = c.sample_id
    WHERE su.condition = 'melanoma'
      AND su.sex = 'M'
      AND su.response = 'yes'
      AND sa.time_from_treatment_start = 0
      AND c.population = 'b_cell';
    """
    df_avg_b = pd.read_sql_query(q_avg_b, conn)
    avg_val = df_avg_b.iloc[0]['avg_b_cells']
    print(f"\nConsidering Melanoma males, what is the average number of B cells for responders at time=0?")
    print(f"Answer: {avg_val:.2f}")

    conn.close()


if __name__ == '__main__':

    # Part 2: Relative Frequencies
    print("--- Part 2: Relative Frequencies (First 10 entries) ---")
    print("\n")
    print(get_relative_frequencies().head(10).to_string(index=False))
    print("\n")

    # Part 3.1
    print("--- Part 3: Melanoma Miraclib PBMC Analysis ---")
    print("\n")
    part3_df = get_melanoma_miraclib_pbmc_frequencies()

    # Part 3.2:  Plotting
    plot_responders_boxplot(part3_df)
    print("\n")
    
    # Part 3.3: Statistics
    stats_df = statistical_test_responders(part3_df)   
    print("Statistical Results (Sorted by p-value):")
    print(stats_df.to_string(index=False))
    print("\n")

    # Test Part 4
    print("--- Part 4: Data Subset Analysis (Melanoma + PBMC + time = 0 + miraclib) ---")
    run_data_subset_analysis()
    


    
