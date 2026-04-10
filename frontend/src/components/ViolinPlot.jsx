import { useRef, useEffect } from 'react';
import * as d3 from 'd3';

function ViolinPlot({ data, fullData, cellType }) {
  const svgRef = useRef();

  useEffect(() => {
    if (!data || data.length === 0 || cellType === 'all') {
      d3.select(svgRef.current).selectAll("*").remove();
      return;
    }

    const container = d3.select(svgRef.current);
    container.selectAll("*").remove();

    d3.selectAll(".violinchart-tooltip").remove();

    const tooltip2 = d3.select("body").append("div")
      .attr("class", "violinchart-tooltip")
      .style("position", "absolute")
      .style("visibility", "hidden")
      .style("opacity", 0)
      .style("background", "white")
      .style("color", "#333")
      .style("padding", "6px 10px")
      .style("border", "1px solid #ccc")
      .style("border-radius", "4px")
      .style("font-size", "12px")
      .style("white-space", "nowrap")
      .style("box-shadow", "0 2px 6px rgba(0,0,0,0.15)")
      .style("pointer-events", "none")
      .style("z-index", 1000);

    const width = 350;
    const height = 360;
    const margin = { top: 10, right: 15, bottom: 90, left: 50 };

    const svg = container
      .attr("width", "100%")
      .attr("height", "100%")
      .attr("viewBox", `0 0 ${width} ${height}`)
      .style("background-color", "#ffffff")
      .style("border-radius", "6px")
      .style("margin-top", "5px");

    const validData = data.filter(d => d.percentage !== undefined && !isNaN(d.percentage));
    const responders = validData.filter(d => d.response === 'yes');
    const nonResponders = validData.filter(d => d.response === 'no');

    // Match BoxPlot's Y global limit
    let globalMaxPerc = 100;
    if (fullData && fullData.length > 0) {
      const allValidData = fullData.filter(d => !isNaN(parseFloat(d.percentage)));
      const grouped = d3.groups(allValidData, d => d.population, d => d.response);
      let globalBoxMax = 0;
      grouped.forEach(([population, responseGroups]) => {
        responseGroups.forEach(([response, records]) => {
          const vals = records.map(d => parseFloat(d.percentage)).sort(d3.ascending);
          if (vals.length === 0) return;
          const q1 = d3.quantile(vals, 0.25) || 0;
          const q3 = d3.quantile(vals, 0.75) || 0;
          const iqr = q3 - q1;
          const maxAllowed = q3 + 1.5 * iqr;
          const max = Math.min(d3.max(vals), maxAllowed);
          if (max > globalBoxMax) globalBoxMax = max;
        });
      });
      globalMaxPerc = globalBoxMax * 1.05 || 100;
    }

    const y = d3.scaleLinear().domain([0, globalMaxPerc]).range([height - margin.bottom, margin.top]);

    svg.append("g").attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(5).tickSizeOuter(0))
      .selectAll("text").attr("font-size", 9).attr("fill", "#718096");

    const xAxisScale = d3.scaleBand().domain([cellType.toUpperCase()]).range([margin.left, width - margin.right]);

    const xAxisGroup = svg.append("g")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(xAxisScale).tickSize(0));

    xAxisGroup.select(".domain").attr("stroke", "#1a202c");

    xAxisGroup.selectAll("text")
      .attr("transform", "translate(0, 15)")
      .style("text-anchor", "middle")
      .attr("font-size", 12)
      .attr("font-weight", "bold")
      .attr("fill", "#000000");

    const histogram = d3.bin().domain(y.domain()).thresholds(y.ticks(25));
    const binsResponders = histogram(responders.map(d => parseFloat(d.percentage)));
    const binsNonResponders = histogram(nonResponders.map(d => parseFloat(d.percentage)));
    const maxCount = d3.max([...binsResponders, ...binsNonResponders], d => d.length) || 1;

    const xDist = d3.scaleLinear().domain([0, maxCount]).range([0, 120]);
    const centerX = margin.left + (width - margin.left - margin.right) / 2;
    const group = svg.append("g").attr("transform", `translate(${centerX}, 0)`);

    const renderViolinHalf = (bins, direction, color, strokeColor, label, meanVal) => {
      const subGroup = group.append("g")
        .on("mouseover", (event) => {
          const labelColor = label === 'Responders' ? '#38a169' : '#e53e3e';
          tooltip2.style("visibility", "visible").transition().duration(200).style("opacity", 1);
          tooltip2.html(`
            <strong style="color:${labelColor}">${cellType.toUpperCase()}</strong><br/>
            <hr style="border:0;border-top:1px solid #ccc;margin:5px 0"/>
            <strong>Mean: ${meanVal.toFixed(2)}%</strong>
          `);
        })
        .on("mousemove", (event) => {
          tooltip2.style("left", (event.pageX + 10) + "px").style("top", (event.pageY - 25) + "px");
        })
        .on("mouseout", () => {
          tooltip2.transition().duration(300).style("opacity", 0).on("end", () => tooltip2.style("visibility", "hidden"));
        });

      subGroup.selectAll("rect")
        .data(bins)
        .enter()
        .append("rect")
        .attr("x", 0).attr("y", d => y(d.x1)).attr("width", 0).attr("height", d => Math.max(1, y(d.x0) - y(d.x1)))
        .style("fill", color).style("stroke", strokeColor).style("stroke-width", 0.5).style("opacity", 0.8)
        .transition().duration(800)
        .attr("x", d => direction === 'left' ? -xDist(d.length) : 0)
        .attr("width", d => xDist(d.length));
    };

    const meanR = d3.mean(responders, d => parseFloat(d.percentage)) || 0;
    const meanNR = d3.mean(nonResponders, d => parseFloat(d.percentage)) || 0;

    renderViolinHalf(binsResponders, 'left', "#48bb78", "#2f855a", "Responders", meanR);
    renderViolinHalf(binsNonResponders, 'right', "#f56565", "#c53030", "Non-Responders", meanNR);

    group.append("line").attr("x1", 0).attr("x2", 0).attr("y1", margin.top).attr("y2", height - margin.bottom).attr("stroke", "#e2e8f0").attr("stroke-width", 1).style("pointer-events", "none");

    if (meanR > 0) {
      group.append("line").attr("x1", -125).attr("x2", 0).attr("y1", y(meanR)).attr("y2", y(meanR)).attr("stroke", "#22543d").attr("stroke-width", 1.5).attr("stroke-dasharray", "4,2").style("pointer-events", "none");
    }
    if (meanNR > 0) {
      group.append("line").attr("x1", 0).attr("x2", 125).attr("y1", y(meanNR)).attr("y2", y(meanNR)).attr("stroke", "#742a2a").attr("stroke-width", 1.5).attr("stroke-dasharray", "4,2").style("pointer-events", "none");
    }

    return () => { d3.selectAll(".violinchart-tooltip").remove(); };

  }, [data, cellType]);

  if (cellType === 'all') return null;

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <svg ref={svgRef}></svg>
    </div>
  );
}

export default ViolinPlot;
