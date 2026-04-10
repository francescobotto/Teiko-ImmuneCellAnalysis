# Teiko Technical Task

**Project Idea**: Interactive dashboard for visualizing and analyzing clinical trial data for melanoma patients treated with miraclib.

**Brief Description**: This project presents an automated data pipeline and interactive visualization tool designed to analyze clinical trial records. The system ingests raw cell count data, normalizes it into a scalable relational SQLite database, and computes statistical insights. Through the resulting workflow, clinicians can explore immune cell population frequencies, identify patterns predictive of treatment response (responders vs non-responders), and perform targeted data subset analysis.

![Dashboard](img/dashboard.png)

## HOW TO RUN

This project is fully automated via a `Makefile` for one-click deployment.

### 1. Setup
Install all required Python and Node.js dependencies:
```bash
make setup
```

### 2. Run Data Pipeline
Initialize the database, perform the ETL process, and generate statistical outputs (Part 1 to 4):
```bash
make pipeline
```

### 3. Launch Dashboard
Start the Backend API and the React Frontend simultaneously:
```bash
make dashboard
```

> **Note for GitHub Codespaces**: Once the dashboard is running, go to the **"Ports"** tab in the bottom panel. Click the local address for port **5173** (labeled `frontend`) to open the interactive UI in your browser.

## HOW TO USE THE DASHBOARD

The dashboard is designed for intuitive clinical data exploration:

- **Sidebar (Filters)**: Use the left panel to refine your dataset by *Project*, *Gender*, *Treatment*, *Condition*, *Time*, and *Sample Type*. The entire dashboard updates instantly based on your selections.
- **Main Analysis Area**:
  - **BoxPlot (left)**: Compare responders (green) vs non-responders (red) across all cell populations. Dynamic P-values (calculated via Mann-Whitney U-test) are displayed under each population to indicate statistical significance.
  - **ViolinPlot (right)**: Select a specific population from the sidebar to view its detailed density distribution and mean values.
- **Interactive Data Table**: The bottom section lists individual sample records.
  - **Details Box**: By clicking on a row, the user can view the details of that sample, including a visual breakdown of cell populations for that sample.
- **Tooltips**: Hover over any chart element (boxes, violins, or donut slices) to reveal detailed statistical metadata. Use the **"?"** icon in the charts area for an explanation of the P-value methodology.

## PART 1

### Database Schema 

The raw data (`cell-count.csv`) was provided in a wide-format structure, which is notoriously inflexible and difficult to query for complex analytics. To ensure data integrity, eliminate redundancy, and allow for massive scaling, the data was normalized into a 3-tier relational schema implemented in SQLite (`clinical_data.db`):

1. **`subjects`**: Stores static demographic and clinical metadata for each patient (`subject_id` as PRIMARY KEY). Fields include `project_id`, `condition`, `sex`, `treatment`, and `response`. By isolating subject data, we eliminate demographic redundancy across thousands of future samples.
2. **`samples`**: Represents individual clinical evaluations (`sample_id` as PRIMARY KEY). Includes `subject_id` (FOREIGN KEY), `sample_type`, and `time_from_treatment_start`. This allows a single patient to have multiple longitudinal samples without duplicating patient demographics.
3. **`cell_counts`**: Table mapping specific biological markers (`sample_id` FOREIGN KEY, `population`, `count`). 

### Rationale for Scalability
- **Hundreds of Projects**: The `project_id` seamlessly partitions data. Analysts can aggregate or compare clinical trial projects instantly using standard SQL `GROUP BY` and `WHERE` clauses.
- **Thousands of Samples**: The one-to-many longitudinal relationship (`subjects` → `samples`) natively supports massive historical studies. Adding 10,000 new follow-up samples simply means appending rows to `samples` and `cell_counts` without bloating demographic tables.
- **Various Types of Analytics**: The "melted" `cell_counts` table is the most critical scalability feature. If the laboratory pipeline introduces 50 new immune cell populations tomorrow (e.g., *macrophages*, *dendritic cells*), **we do not need to alter the database schema (no ADD COLUMN)**. We simply insert new rows with the new `population` string. Furthermore, intensive statistical computations (like the calculation of Relative Frequencies) are completely pushed down to the SQL engine level leveraging `SUM() OVER (PARTITION BY sample_id)` Window Functions, offloading the memory footprint entirely from Python/Pandas handlers.

## PART 2

Bob’s first question is “What is the frequency of each cell type in each sample?” To answer
this, your program should display a summary table of the relative frequency of each cell
population. For each sample, calculate the total number of cells by summing the counts
across all five populations. Then, compute the relative frequency of each population as a
percentage of the total cell count for that sample.

### Console Output

--- Part 2: Relative Frequencies (First 10 entries) ---


| sample | total_count | population | count | percentage |
|---|---:|---|---:|---:|
| sample00000 | 93214 | b_cell | 10908 | 11.70 |
| sample00000 | 93214 | cd4_t_cell | 20491 | 21.98 |
| sample00000 | 93214 | cd8_t_cell | 24440 | 26.22 |
| sample00000 | 93214 | monocyte | 23511 | 25.22 |
| sample00000 | 93214 | nk_cell | 13864 | 14.87 |
| sample00001 | 100824 | b_cell | 6777 | 6.72 |
| sample00001 | 100824 | cd4_t_cell | 33459 | 33.19 |
| sample00001 | 100824 | cd8_t_cell | 19407 | 19.25 |
| sample00001 | 100824 | monocyte | 23011 | 22.82 |
| sample00001 | 100824 | nk_cell | 18170 | 18.02 |

## PART 3

Compare the differences in cell population relative frequencies of melanoma
patients receiving miraclib who respond (responders) versus those who do not (non-
responders), with the overarching aim of predicting response to the treatment
miraclib. Response information can be found in column "response"
, with value "yes"
for responding and value "no" for non-responding. Please only include PBMC
samples.

### Reasoning 

Once we have the relative frequencies, we can perform a statistical test to compare the two groups (responders vs non-responders). The Mann-Whitney U-test was chosen because it compares two independent groups without assuming normality. This is appropriate for immune cell relative frequencies, which may be skewed, affected by outliers, or based on uneven subgroup sizes. Compared with a t-test, it provides a more robust way to assess whether responders and non-responders differ in their relative cell population distributions.

### Console Output

--- Part 3: Melanoma Miraclib PBMC Analysis ---


Boxplot saved as responders_boxplot.png


| population | p_value | stat | mean_responder | mean_non_responder | significant |
|---|---:|---:|---:|---:|---|
| cd4_t_cell | 0.013407 | 515255.0 | 30.54 | 29.90 | Yes |
| b_cell | 0.055748 | 459975.5 | 9.80 | 10.00 | No |
| nk_cell | 0.121060 | 464546.5 | 14.84 | 15.07 | No |
| monocyte | 0.163509 | 466525.0 | 19.94 | 20.08 | No |
| cd8_t_cell | 0.639199 | 478178.0 | 24.88 | 24.94 | No |

## PART 4

Bob also wants to explore specific subsets of the data to understand early treatment
effects

### Console Output

--- Part 4: Data Subset Analysis (Melanoma + PBMC + time = 0 + miraclib)---

1. How many samples from each project:ù

| project_id | sample_count |
|---|---:|
| prj1 | 384 |
| prj3 | 272 |

2. How many subjects were responders/non-responders:

| response | subject_count |
|---|---:|
| no | 325 |
| yes | 331 |

3. How many subjects were males/females:

| sex | subject_count |
|---|---:|
| F | 312 |
| M | 344 |

Considering Melanoma males, what is the average number of B cells for responders at time=0?
Answer: 10206.15


## Visualization Tool

### 1. Humans
The primary users of this system are clinical researchers and oncologists (e.g., Bob and Yah D'yada) analyzing the efficacy of specific clinical treatments against diseases like melanoma. They require objective statistical evidence and clear visual comparisons to draw definitive medical conclusions.

### 2. Tasks
The tool is built to answer detailed analytical questions:
- What is the relative frequency of each immune cell type per sample?
- Is there a statistically significant difference in cell population relative frequencies (e.g., CD4+ T cells, B cells) between responders and non-responders?
- How to visually compare these group-level differences?
- What are the early treatment effects at time=0 (baseline) across specific subgroups (e.g., project source, sex, response rate)?
- Specifically querying demographic corners: *es. Considering Melanoma males, what is the average number of B cells for responders at time=0?*

### 3. Data
The source is a raw clinical trial dataset (`cell-count.csv`) containing subject demographics, sample metadata, and wide-format cell counts.

To guarantee seamless scaling across hundreds of projects, thousands of samples, and dynamic analytics, the data is transformed and normalized into a relational SQLite schema (`clinical_data.db`):
1. **`subjects`**: Contains static patient demographics (project_id, condition, age, sex, treatment, response).
2. **`samples`**: Tracks temporal test events linked to subjects (`time_from_treatment_start`, `sample_type`).
3. **`cell_counts`**: Stores the cellular measurements (sample_id, population, count). 


### 4. Flow
**Clinician flow:**
1. Initialize the system to parse and normalize raw data using automated scripts (`make setup` / `make pipeline`).
2. Explore statistical computations and query outputs detailing differences across subpopulations.
3. Access the interactive web interface (`make dashboard`).
4. Select clinical subgroup filters (e.g., PBMC samples at baseline for Miraclib).
5. View visualized Boxplots and flavor-like profiles indicating predictive features of the treatment.

### 5. Nonfunctional requirements
- **Automation & Reproducibility**: The whole pipeline, from dependency installation to data processing and UI serving, must be executable sequentially without manual intervention via a root `Makefile` on GitHub Codespaces.
- **Performance**: Heavy mathematical operations are completely offloaded to SQLite via SQL Window Functions, minimizing local memory strain and returning data instantly to the dashboard.

### 6. Data Abstraction

#### Taxonomy 1 – Data and Dataset Types
* **Data Types**: Each *item* is a clinical measurement event: a specific subject (identified by demographics) providing a sample at a specific time, evaluated for a specific immune cell population count.
* **Attribute Types**: 
  * The demographic data (sex, response, condition) and sample metadata (project, sample type, cell population) are **categorical** and **nominal**.
  * The physiological data (age, time from treatment, cell counts, and relative frequencies) are **quantitative** and **sequential** (numeric measurements with meaningful intervals).

| Attribute | Attribute Type | Attribute Nature | Range |
| --- | --- | --- | --- |
| Age | Quantitative (Ordered) | Sequential | [0, 100+] |
| Sex | Categorical | Nominal | M/F |
| Response | Categorical | Nominal | yes/no |
| Treatment | Categorical | Nominal | miraclib |
| Condition | Categorical | Nominal | melanoma |
| Cell Population | Categorical | Nominal | 5 subsets |
| Time from Treatment | Quantitative (Ordered) | Sequential | [0, max] |
| Relative Frequency | Quantitative (Ordered) | Sequential | [0, 100]% |

* **Links**: No links between items.
* **Dataset Type**: The dataset is a multidimensional table (subjects × samples × cell counts). Each row is one analytical measurement event defined by physiological and demographic attributes.
* **Dataset Availability**: The dataset is Static, as it does not change over time.

#### Taxonomy 2 – Spatial vs Abstract
Data is **abstract**. The clinical measurements, cellular relative frequencies, and demographics have no inherent Cartesian embedding or geographical spatial attributes. They are subjective categories and numerical counts.

#### Taxonomy 3 – Dimensionality and Attribute Count
* **Univariate, bivariate, or multivariate?** The dataset is **multivariate**: each sample is defined by many attributes simultaneously (demographics, time, cellular count).
* **Homogeneous or heterogeneous attributes?** The dataset is **heterogeneous**, consisting of nominal categories (strings) and quantitative measurements (integers and floats).
* **Temporal aspect?** Yes, the attribute `time_from_treatment_start` introduces a cross-sectional temporal dimension.
* **Ensemble aspect?** No.
* **Large-scale?** Yes, >50,000 recorded items.

**Definition: "An abstract, multivariate, multidimensional table dataset of items, with heterogeneous attribute values."**

* **Abstract**: The dataset is abstract because it does not have any inherent spatial meaning. The measurements are biological counts, not physical coordinates in space.
* **Multivariate**: Each evaluation combines multiple clinical dimensions (e.g., Response, Age) and derived frequencies.
* **Multidimensional table**: Because each item combines multiple attributes of different types, the dataset is multidimensional, capturing several independent variables for every observation within a single flat table.
* **Heterogeneous attributes**: The records are a mix of categorical text strings and scalar numerical values.

### Prototyping

![Prototype](img/prototype.jpg)

### Technologies & Code Structure

The project is built as a full-stack asynchronous application:

#### Technology Stack
- **Backend**: Python 3 with **FastAPI** for high-performance API serving, **Pandas** for data manipulation, and **SciPy** for advanced statistical testing (Mann-Whitney U).
- **Database**: **SQLite** for relational data persistence, utilizing Window Functions for efficient server-side frequency calculations.
- **Frontend**: **React** (Vite) for the reactive UI, **D3.js** for high-fidelity SVG data visualizations.

#### Project Organization
- `analysis.py`: Contains the core analytical engine. It handles complex SQL queries and statistical computations.
- `api.py`: Orchestrates the communication between the SQLite database and the React frontend.
- `frontend/src/components/`: A modular library of reusable data visualization components built with D3.js.

#### Data Flow & Hybrid Architecture
The application implements a unique hybrid strategy to balance computational power with UI responsiveness:

1. **Initial Full Data Mount**: On startup, the React app fetches the master frequencies dataset from `/api/frequencies`. This data includes all sample metadata and pre-calculated relative percentages.
2. **Client-Side Filtering**: All clinical filters (Project, Gender, Treatment, etc.) are applied **instantly on the frontend**. Since the data is already in memory, toggling filters results in a zero-latency UI update for the charts and tables.
3. **Dedicated Backend Recomputation (P-Values)**: Only the **P-values** are recomputed on the backend. Whenever filters change, a lightweight request is sent to `/api/pvalues`.


