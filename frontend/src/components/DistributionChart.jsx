import { useRef, useEffect } from 'react';
import * as d3 from 'd3';

function DistributionChart({ data, cellType }) {
  const svgRef = useRef();

  useEffect(() => {
    if (!data || data.length === 0) return;

    const container = d3.select(svgRef.current);
    container.selectAll("*").remove();

    const width = 800;
    const height = 350;
    const margin = { top: 30, right: 30, bottom: 50, left: 60 };

    const svg = container
      .attr("width", "100%")
      .attr("height", "100%")
      .attr("viewBox", `0 0 ${width} ${height}`)
      .style("background-color", "#fdfdfd")
      .style("border-radius", "8px");

    const percentages = data
      .map(d => parseFloat(d.percentage))
      .filter(p => !isNaN(p));

    if (percentages.length === 0) return;

    const maxPerc = d3.max(percentages) * 1.05 || 100;
    const x = d3.scaleLinear()
      .domain([0, maxPerc])
      .range([margin.left, width - margin.right]);

    // X AXIS
    svg.append("g")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x))
      .append("text")
      .attr("x", width / 2)
      .attr("y", 40)
      .attr("fill", "#2d3748")
      .attr("font-size", 14)
      .attr("font-weight", "bold")
      .text("Frequenza Relativa (%)");

    const histogram = d3.bin()
      .domain(x.domain())
      .thresholds(x.ticks(40));

    const bins = histogram(percentages);

    const y = d3.scaleLinear()
      .domain([0, d3.max(bins, d => d.length)])
      .range([height - margin.bottom, margin.top]);

    // Y ASIX
    svg.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(6))
      .append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", -45)
      .attr("x", -(height / 2))
      .attr("fill", "#2d3748")
      .attr("font-size", 14)
      .attr("font-weight", "bold")
      .attr("text-anchor", "middle")
      .text("Numero di Campioni");

    svg.selectAll("rect")
      .data(bins)
      .enter()
      .append("rect")
      .attr("x", d => x(d.x0))
      .attr("width", d => Math.max(0, x(d.x1) - x(d.x0) - 1))
      .attr("y", height - margin.bottom)
      .attr("height", 0)
      .style("fill", "#4299e1")
      .style("opacity", 0.85)
      .style("transition", "fill 0.2s")
      .on("mouseover", function () {
        d3.select(this).style("fill", "#2b6cb0");
      })
      .on("mouseout", function () {
        d3.select(this).style("fill", "#4299e1");
      })
      .transition()
      .duration(800)
      .attr("y", d => y(d.length))
      .attr("height", d => height - margin.bottom - y(d.length));

  }, [data, cellType]);

  return (
    <div style={{ width: '100%', height: '100%', minHeight: '350px' }}>
      <h3 style={{ color: '#2b6cb0', textAlign: 'center', marginBottom: '10px' }}>
        {cellType === 'all'
          ? "Distribuzione di Tutte le Popolazioni Cellulari"
          : `Distribuzione delle frequenze per ${cellType.toUpperCase()}`}
      </h3>
      <svg ref={svgRef}></svg>
    </div>
  );
}

export default DistributionChart;
