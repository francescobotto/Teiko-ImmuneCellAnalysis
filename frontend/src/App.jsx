import { useState, useEffect, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import DataTable from './components/DataTable';
import BoxPlot from './components/BoxPlot';
import ViolinPlot from './components/ViolinPlot';
import './App.css';

function App() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Master filter state
  const [filterPopulation, setFilterPopulation] = useState('all');
  const [filterProject, setFilterProject] = useState('all');
  const [filterGender, setFilterGender] = useState('all');
  const [filterTreatment, setFilterTreatment] = useState('all');
  const [filterCondition, setFilterCondition] = useState('all');
  const [filterTime, setFilterTime] = useState('all');
  const [filterSampleType, setFilterSampleType] = useState('all');

  // Async P-Values from Python
  const [pValues, setPValues] = useState({});
  const [isLoadingPValues, setIsLoadingPValues] = useState(false);

  // Fetch datasets from backend
  useEffect(() => {
    fetch('http://127.0.0.1:8000/api/frequencies')
      .then(res => {
        if (!res.ok) throw new Error('API Fail');
        return res.json();
      })
      .then(json => {
        setData(json);
        setLoading(false);
      })
      .catch(err => {
        console.error("Errore Fetch:", err);
        setError(err.message);
        setLoading(false);
      });
  }, []);

  // Background fetch for calculated P-Values
  useEffect(() => {
    setIsLoadingPValues(true);
    const params = new URLSearchParams({
      project: filterProject,
      gender: filterGender,
      treatment: filterTreatment,
      condition: filterCondition,
      time: filterTime,
      sample_type: filterSampleType
    });
    fetch(`http://127.0.0.1:8000/api/pvalues?${params.toString()}`)
      .then(res => res.json())
      .then(json => {
        setPValues(json);
        setIsLoadingPValues(false);
      })
      .catch(err => {
        console.error("Errore Background P-Values:", err);
        setPValues({});
        setIsLoadingPValues(false);
      });
  }, [filterProject, filterGender, filterTreatment, filterCondition, filterTime, filterSampleType]);

  // Generate unique lists for sidebar dropdowns
  const uniquePopulations = useMemo(() => ['all', ...Array.from(new Set(data.map(d => d.population))).filter(Boolean).sort()], [data]);
  const uniqueProjects = useMemo(() => ['all', ...Array.from(new Set(data.map(d => d.project))).filter(Boolean).sort()], [data]);
  const uniqueGenders = useMemo(() => ['all', ...Array.from(new Set(data.map(d => d.gender))).filter(Boolean).sort()], [data]);
  const uniqueTreatments = useMemo(() => ['all', ...Array.from(new Set(data.map(d => d.treatment))).filter(Boolean).sort()], [data]);
  const uniqueConditions = useMemo(() => ['all', ...Array.from(new Set(data.map(d => d.condition))).filter(Boolean).sort()], [data]);
  const uniqueTimes = useMemo(() => ['all', ...Array.from(new Set(data.map(d => d.time))).filter(val => val !== undefined && val !== null).sort((a, b) => a - b)], [data]);
  const uniqueSampleTypes = useMemo(() => ['all', ...Array.from(new Set(data.map(d => d.sample_type))).filter(Boolean).sort()], [data]);

  // FILTER CASCADE 1: Global Context Filters
  const demographicFilteredData = useMemo(() => {
    let result = data;
    if (filterProject !== 'all') result = result.filter(row => row.project === filterProject);
    if (filterGender !== 'all') result = result.filter(row => row.gender === filterGender);
    if (filterTreatment !== 'all') result = result.filter(row => row.treatment === filterTreatment);
    if (filterCondition !== 'all') result = result.filter(row => row.condition === filterCondition);
    if (filterTime !== 'all') result = result.filter(row => String(row.time) === String(filterTime));
    if (filterSampleType !== 'all') result = result.filter(row => row.sample_type === filterSampleType);
    return result;
  }, [data, filterProject, filterGender, filterTreatment, filterCondition, filterTime, filterSampleType]);

  // FILTER CASCADE 2: Population Focus Filter
  const fullyFilteredData = useMemo(() => {
    if (filterPopulation === 'all') return demographicFilteredData;
    return demographicFilteredData.filter(row => row.population === filterPopulation);
  }, [demographicFilteredData, filterPopulation]);

  // Calculate N samples for shared legend
  const { legendNResp, legendNNonResp } = useMemo(() => {
    if (!demographicFilteredData || demographicFilteredData.length === 0) return { legendNResp: 0, legendNNonResp: 0 };
    // Use first population as reference group to avoid duplicating N
    const firstPop = demographicFilteredData[0].population;
    const legendNResp = demographicFilteredData.filter(d => d.population === firstPop && d.response === 'yes').length;
    const legendNNonResp = demographicFilteredData.filter(d => d.population === firstPop && d.response === 'no').length;
    return { legendNResp, legendNNonResp };
  }, [demographicFilteredData]);

  return (
    <div className="app-container">
      {/* Left Sidebar Filters */}
      <Sidebar
        filterPopulation={filterPopulation} setFilterPopulation={setFilterPopulation} populations={uniquePopulations}
        filterProject={filterProject} setFilterProject={setFilterProject} projects={uniqueProjects}
        filterGender={filterGender} setFilterGender={setFilterGender} genders={uniqueGenders}
        filterTreatment={filterTreatment} setFilterTreatment={setFilterTreatment} treatments={uniqueTreatments}
        filterCondition={filterCondition} setFilterCondition={setFilterCondition} conditions={uniqueConditions}
        filterTime={filterTime} setFilterTime={setFilterTime} times={uniqueTimes}
        filterSampleType={filterSampleType} setFilterSampleType={setFilterSampleType} sampleTypes={uniqueSampleTypes}
      />

      {/* Main Display Area */}
      <div className="main-content">
        <header className="dashboard-header"></header>

        {loading && <p>Downloading Python DataFrames...</p>}
        {error && <p style={{ color: 'red' }}>FastAPI Server Communication Error!</p>}

        {!loading && !error && (
          <div className="dashboard-layout">

            {/* Coordinated Charts Area */}
            <div className="charts-area" style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '0px', textAlign: 'center' }}>
              <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#4a5568', textTransform: 'uppercase', letterSpacing: '0.5px', paddingBottom: '0px', marginBottom: '8px' }}>
                Cell Populations Overview
              </div>


              <div style={{ display: 'flex', flexDirection: 'row', gap: '10px', alignItems: 'stretch' }}>
                <div style={{ flex: '1 1 65%' }}>
                  <BoxPlot data={demographicFilteredData} pValues={pValues} isLoadingPValues={isLoadingPValues} />
                </div>
                <div style={{ flex: '0 0 32%', display: 'flex', justifyContent: 'center' }}>
                  <ViolinPlot data={fullyFilteredData} fullData={demographicFilteredData} cellType={filterPopulation} />
                </div>
              </div>

              {/* Shared Legend */}
              <div style={{ display: 'flex', gap: '30px', alignItems: 'center', justifyContent: 'center', width: '100%', marginTop: '5px' }}>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '14px', height: '14px', backgroundColor: '#38a169', borderRadius: '3px', boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.1)' }}></div>
                  <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#2f855a' }}>Responders (N = {legendNResp})</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '14px', height: '14px', backgroundColor: '#e53e3e', borderRadius: '3px', boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.1)' }}></div>
                  <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#c53030' }}>Non-Responders (N = {legendNNonResp})</span>
                </div>

                {isLoadingPValues && <span style={{ fontSize: '12px', color: '#805ad5', fontStyle: 'italic', fontWeight: 'bold' }}>🔄 Updating SciPy P-values...</span>}
              </div>

              {/* Tooltip Info P-Value ancorato in basso a sinistra */}
              <div className="info-tooltip-container" style={{ position: 'absolute', bottom: '8px', left: '15px', cursor: 'help' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '16px', height: '16px', borderRadius: '50%', backgroundColor: '#cbd5e0', color: 'white', fontSize: '11px', fontWeight: 'bold', zIndex: 2 }}>?</span>
                <div className="info-tooltip-text" style={{ position: 'absolute', bottom: '100%', left: '0', marginBottom: '8px', width: '280px', backgroundColor: 'white', border: '1px solid #ccc', color: '#333', fontSize: '12px', padding: '10px 12px', borderRadius: '4px', textAlign: 'left', boxShadow: '0 2px 6px rgba(0,0,0,0.15)' }}>
                  <strong style={{ color: '#333' }}>P-Value (MW U-Test)</strong>
                  <hr style={{ border: 0, borderTop: '1px solid #ccc', margin: '6px 0' }} />
                  <div style={{ marginTop: '6px', lineHeight: '1.4', color: '#333' }}>
                    Indicates the statistical significance of the difference in cell population frequencies between <strong style={{ color: '#38a169' }}>Responders</strong> and <strong style={{ color: '#e53e3e' }}>Non-responders</strong>.
                    A value of <strong style={{ color: '#000' }}>p ≤ 0.05</strong> is considered statistically significant.
                  </div>
                </div>
              </div>

            </div>

            {/* Bottom Data Table (Filtered) */}
            <DataTable data={fullyFilteredData} fullData={demographicFilteredData} />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
