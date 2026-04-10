import { useState, useEffect } from 'react';
import MicroPieChart from './MicroPieChart';

function DataTable({ data, fullData }) {
    const [visibleCount, setVisibleCount] = useState(150);
    const [selectedRow, setSelectedRow] = useState(null);

    useEffect(() => {
        setVisibleCount(150);
        setSelectedRow(null);
    }, [data]);

    const handleScroll = (e) => {
        const { scrollTop, clientHeight, scrollHeight } = e.target;
        if (scrollHeight - scrollTop <= clientHeight + 300) {
            if (visibleCount < data.length) {
                setVisibleCount((prevCount) => Math.min(prevCount + 100, data.length));
            }
        }
    };

    if (!data || data.length === 0) {
        return <p>No records found...</p>;
    }

    const visualData = data.slice(0, visibleCount);
    const uniqueSamplesCount = new Set(data.map(d => d.sample)).size;

    return (
        <div className="data-table-container">
            <div
                className="table-header-info"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexShrink: 0 }}
            >
                <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#4a5568', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Frequencies Data
                </div>
                <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#718096', display: 'flex', gap: '15px' }}>
                    <span>Total Records: {data.length}</span>
                    <span style={{ color: '#cbd5e0' }}>|</span>
                    <span>Total Samples: {uniqueSamplesCount}</span>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '20px', alignItems: 'stretch', flex: 1, minHeight: 0, minWidth: 0 }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, minWidth: 0 }}>
                    <div
                        className="table-scroll-area"
                        style={{ flex: 1, overflowY: 'auto', overflowX: 'auto' }}
                        onScroll={handleScroll}
                    >
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead style={{ position: 'sticky', top: 0, backgroundColor: '#f7fafc', zIndex: 1, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                                <tr>
                                    <th style={{ padding: '12px' }}>Sample</th>
                                    <th style={{ padding: '12px' }}>Population</th>
                                    <th style={{ padding: '12px' }}>Count</th>
                                    <th style={{ padding: '12px' }}>Total Count</th>
                                    <th style={{ padding: '12px' }}>Percentage (%)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visualData.map((row, idx) => {
                                    const isSelected = selectedRow && selectedRow.sample === row.sample && selectedRow.population === row.population;
                                    return (
                                        <tr
                                            key={idx}
                                            onClick={() => setSelectedRow(row)}
                                            style={{
                                                cursor: 'pointer',
                                                backgroundColor: isSelected ? '#ebf8ff' : 'transparent',
                                                transition: 'background 0.2s'
                                            }}
                                            onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.backgroundColor = '#fbfbfb'; }}
                                            onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent'; }}
                                        >
                                            <td style={{ padding: '10px', borderBottom: '1px solid #edf2f7' }}>{row.sample}</td>
                                            <td style={{ padding: '10px', borderBottom: '1px solid #edf2f7' }}>{row.population}</td>
                                            <td style={{ padding: '10px', borderBottom: '1px solid #edf2f7' }}>{row.count}</td>
                                            <td style={{ padding: '10px', borderBottom: '1px solid #edf2f7' }}>{row.total_count}</td>
                                            <td style={{ padding: '10px', borderBottom: '1px solid #edf2f7' }}><strong>{row.percentage}</strong></td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

                {selectedRow && (
                    <div style={{
                        flex: '0 0 250px',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        padding: '15px',
                        maxHeight: '100%',
                        overflowY: 'auto',
                        overflowX: 'hidden',
                        position: 'sticky',
                        top: 0,
                        boxSizing: 'border-box'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                            <h4 style={{ margin: 0, color: '#2d3748', paddingBottom: '10px' }}>ADDITIONAL INFO</h4>
                            <button
                                onClick={() => setSelectedRow(null)}
                                style={{ border: 'none', background: 'transparent', fontSize: '18px', cursor: 'pointer', color: '#a0aec0' }}
                                title="Close panel"
                            >
                                ×
                            </button>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>
                                <span style={{ color: '#718096' }}>Sample</span>
                                <strong style={{ color: '#2d3748' }}>{selectedRow.sample}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>
                                <span style={{ color: '#718096' }}>Project</span>
                                <strong style={{ color: '#2d3748' }}>{selectedRow.project}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>
                                <span style={{ color: '#718096' }}>Gender</span>
                                <strong style={{ color: '#2d3748' }}>{selectedRow.gender === 'M' ? 'male' : selectedRow.gender === 'F' ? 'female' : selectedRow.gender}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>
                                <span style={{ color: '#718096' }}>Treatment</span>
                                <strong style={{ color: '#2d3748' }}>{selectedRow.treatment}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>
                                <span style={{ color: '#718096' }}>Condition</span>
                                <strong style={{ color: '#2d3748' }}>{selectedRow.condition}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '4px' }}>
                                <span style={{ color: '#718096' }}>Response</span>
                                <strong style={{ color: selectedRow.response === 'yes' ? '#38a169' : '#e53e3e' }}>
                                    {selectedRow.response === 'yes' ? 'YES' : 'NO'}
                                </strong>
                            </div>
                        </div>

                        {fullData && (
                            <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'center' }}>
                                <MicroPieChart
                                    data={fullData.filter(d => d.sample === selectedRow.sample)}
                                    highlightPopulation={selectedRow.population}
                                />
                            </div>
                        )}
                    </div>
                )}

            </div>
        </div>
    );
}

export default DataTable;
