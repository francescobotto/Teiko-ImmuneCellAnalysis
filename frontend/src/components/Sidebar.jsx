import React from 'react';

function Sidebar({
  filterPopulation, setFilterPopulation, populations,
  filterProject, setFilterProject, projects,
  filterGender, setFilterGender, genders,
  filterTreatment, setFilterTreatment, treatments,
  filterCondition, setFilterCondition, conditions,
  filterTime, setFilterTime, times,
  filterSampleType, setFilterSampleType, sampleTypes
}) {
  return (
    <aside className="dashboard-sidebar" style={{ overflowY: 'auto', marginLeft: '20px', marginTop: '20px' }}>

      {/* Population */}
      <div className="filter-group" style={{ marginBottom: '25px', paddingBottom: '15px', borderBottom: '1px solid #e2e8f0' }}>
        <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#4a5568', textTransform: 'uppercase', letterSpacing: '0.5px', paddingBottom: '0px', marginBottom: '15px' }}>Population Focus</label>
        <select value={filterPopulation} onChange={(e) => setFilterPopulation(e.target.value)} style={{ color: filterPopulation === 'all' ? '#a0aec0' : '#2d3748' }}>
          {populations.map(p => <option key={p} value={p}>{p === 'all' ? 'Select Population...' : p}</option>)}
        </select>
      </div>

      <h3 style={{ fontSize: '13px', fontWeight: 'bold', color: '#4a5568', textTransform: 'uppercase', letterSpacing: '0.5px', paddingBottom: '0px', marginBottom: '15px' }}>GLOBAL CONTEXT DEMOGRAPHIC</h3>

      {/* Context */}
      <div className="filter-group" style={{ marginBottom: '15px' }}>
        <label>Project</label>
        <select value={filterProject} onChange={(e) => setFilterProject(e.target.value)} style={{ color: filterProject === 'all' ? '#a0aec0' : '#2d3748' }}>
          {projects.map(p => <option key={p} value={p}>{p === 'all' ? 'Select Project...' : p}</option>)}
        </select>
      </div>

      <div className="filter-group" style={{ marginBottom: '15px' }}>
        <label>Condition</label>
        <select value={filterCondition} onChange={(e) => setFilterCondition(e.target.value)} style={{ color: filterCondition === 'all' ? '#a0aec0' : '#2d3748' }}>
          {conditions.map(p => <option key={p} value={p}>{p === 'all' ? 'Select Condition...' : p}</option>)}
        </select>
      </div>

      <div className="filter-group" style={{ marginBottom: '15px' }}>
        <label>Time (From Treatment)</label>
        <select value={filterTime} onChange={(e) => setFilterTime(e.target.value)} style={{ color: filterTime === 'all' ? '#a0aec0' : '#2d3748' }}>
          {times.map(p => <option key={p} value={p}>{p === 'all' ? 'Select Time...' : p}</option>)}
        </select>
      </div>

      <div className="filter-group" style={{ marginBottom: '15px' }}>
        <label>Sample Type</label>
        <select value={filterSampleType} onChange={(e) => setFilterSampleType(e.target.value)} style={{ color: filterSampleType === 'all' ? '#a0aec0' : '#2d3748' }}>
          {sampleTypes.map(p => <option key={p} value={p}>{p === 'all' ? 'Select Sample Type...' : p}</option>)}
        </select>
      </div>

      <div className="filter-group" style={{ marginBottom: '15px' }}>
        <label>Treatment</label>
        <select value={filterTreatment} onChange={(e) => setFilterTreatment(e.target.value)} style={{ color: filterTreatment === 'all' ? '#a0aec0' : '#2d3748' }}>
          {treatments.map(p => <option key={p} value={p}>{p === 'all' ? 'Select Treatment...' : p}</option>)}
        </select>
      </div>

      <div className="filter-group" style={{ marginBottom: '15px' }}>
        <label>Gender</label>
        <select value={filterGender} onChange={(e) => setFilterGender(e.target.value)} style={{ color: filterGender === 'all' ? '#a0aec0' : '#2d3748' }}>
          {genders.map(p => {
            const label = p === 'all' ? 'Select Gender...' : p === 'M' ? 'Male (M)' : p === 'F' ? 'Female (F)' : p;
            return <option key={p} value={p}>{label}</option>
          })}
        </select>
      </div>

    </aside>
  );
}

export default Sidebar;
