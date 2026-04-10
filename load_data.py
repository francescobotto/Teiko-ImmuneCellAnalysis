import csv
import sqlite3
import os

DB_FILENAME = 'clinical_data.db'
CSV_FILENAME = 'cell-count.csv'

def main():

    # TABLE CREATION
    if os.path.exists(DB_FILENAME):
        os.remove(DB_FILENAME)

    conn = sqlite3.connect(DB_FILENAME)
    conn.execute('PRAGMA foreign_keys = ON;')
    cursor = conn.cursor()

    cursor.execute('''
    CREATE TABLE subjects (
        subject_id TEXT PRIMARY KEY,
        project_id TEXT,
        condition TEXT,
        age INTEGER,
        sex TEXT,
        treatment TEXT,
        response TEXT
    )
    ''')

    cursor.execute('''
    CREATE TABLE samples (
        sample_id TEXT PRIMARY KEY,
        subject_id TEXT,
        sample_type TEXT,
        time_from_treatment_start INTEGER,
        FOREIGN KEY (subject_id) REFERENCES subjects(subject_id)
    )
    ''')

    cursor.execute('''
    CREATE TABLE cell_counts (
        sample_id TEXT,
        population TEXT,
        count INTEGER,
        PRIMARY KEY (sample_id, population),
        FOREIGN KEY (sample_id) REFERENCES samples(sample_id)
    )
    ''')

    subjects_seen = set()
    
    # Headers of cell populations 
    populations = ['b_cell', 'cd8_t_cell', 'cd4_t_cell', 'nk_cell', 'monocyte']

    # POPULATE TABLES 
    print("Initializing data load from CSV...")
    with open(CSV_FILENAME, mode='r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            # 1. Populate subjects
            subject_id = row['subject'].strip()
            if subject_id not in subjects_seen:
                project_id = row['project'].strip()
                condition = row['condition'].strip()
                age_raw = row['age'].strip()
                age = int(age_raw) if age_raw else None
                sex = row['sex'].strip()
                treatment = row['treatment'].strip()
                response_raw = row['response'].strip()
                response = response_raw if response_raw else None
                
                cursor.execute('''
                INSERT INTO subjects (subject_id, project_id, condition, age, sex, treatment, response)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ''', (subject_id, project_id, condition, age, sex, treatment, response))
                subjects_seen.add(subject_id)

            # 2. Populate samples
            sample_id = row['sample'].strip()
            sample_type = row['sample_type'].strip()
            time_raw = row['time_from_treatment_start'].strip()
            time_from_treatment = int(time_raw) if time_raw else None

            cursor.execute('''
            INSERT INTO samples (sample_id, subject_id, sample_type, time_from_treatment_start)
            VALUES (?, ?, ?, ?)
            ''', (sample_id, subject_id, sample_type, time_from_treatment))

            # 3. Populate cell_counts 
            for pop in populations:
                count_str = row[pop].strip()
                if count_str: 
                    cursor.execute('''
                    INSERT INTO cell_counts (sample_id, population, count)
                    VALUES (?, ?, ?)
                    ''', (sample_id, pop, int(count_str)))

    conn.commit()
    conn.close()
    print(f"Database initialized and data loading completed. Created file '{DB_FILENAME}'.")

if __name__ == '__main__':
    main()
