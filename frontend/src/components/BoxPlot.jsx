import { useRef, useEffect } from 'react';
import * as d3 from 'd3';

function BoxPlot({ data, pValues, isLoadingPValues }) {
    const svgRef = useRef();

    useEffect(() => {
        if (!data || data.length === 0) return;

        const validData = data.filter(d =>
            d.percentage !== undefined &&
            !isNaN(d.percentage) &&
            (d.response === 'yes' || d.response === 'no')
        );

        if (validData.length === 0) return;

        const container = d3.select(svgRef.current);
        container.selectAll("*").remove();

        d3.selectAll(".box-tooltip").remove();

        const tooltip = d3.select("body").append("div")
            .attr("class", "plotchart-tooltip")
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


        const width = 750;
        const height = 360;
        const margin = { top: 10, right: 30, bottom: 90, left: 50 };

        const svg = container
            .attr("width", "100%")
            .attr("height", "100%")
            .attr("viewBox", `0 0 ${width} ${height}`)
            .style("background-color", "#ffffff")
            .style("border-radius", "8px")
            .style("margin-top", "5px");

        // Statistics
        const grouped = d3.groups(validData, d => d.population, d => d.response);
        const boxData = [];

        grouped.forEach(([population, responseGroups]) => {
            responseGroups.forEach(([response, records]) => {
                const vals = records.map(d => parseFloat(d.percentage)).sort(d3.ascending);
                if (vals.length === 0) return;

                const q1 = d3.quantile(vals, 0.25) || 0;
                const median = d3.quantile(vals, 0.5) || 0;
                const q3 = d3.quantile(vals, 0.75) || 0;
                const mean = d3.mean(vals) || 0;
                const iqr = q3 - q1;

                const minAllowed = q1 - 1.5 * iqr;
                const maxAllowed = q3 + 1.5 * iqr;
                const min = Math.max(d3.min(vals), minAllowed);
                const max = Math.min(d3.max(vals), maxAllowed);

                boxData.push({
                    population, response,
                    q1, median, q3, mean, min, max,
                    n: vals.length
                });
            });
        });

        const populations = Array.from(new Set(boxData.map(d => d.population))).sort();
        const maxPerc = d3.max(boxData, d => d.max) * 1.05 || 100;

        const x0 = d3.scaleBand().domain(populations).range([margin.left, width - margin.right]).paddingInner(0.2);
        const x1 = d3.scaleBand().domain(['yes', 'no']).range([0, x0.bandwidth()]).padding(0.1);
        const y = d3.scaleLinear().domain([0, maxPerc]).range([height - margin.bottom, margin.top]);

        // X-Axis
        svg.append("g")
            .attr("transform", `translate(0,${height - margin.bottom})`)
            .call(d3.axisBottom(x0).tickSizeOuter(0))
            .selectAll("text")
            .attr("transform", "translate(0, 15)")
            .style("text-anchor", "middle")
            .attr("font-size", 12)
            .attr("font-weight", "bold")
            .attr("fill", "#000000");

        // P-Value labels
        svg.append("g")
            .selectAll(".pval")
            .data(populations)
            .enter()
            .append("text")
            .attr("x", d => x0(d) + x0.bandwidth() / 2)
            .attr("y", height - margin.bottom + 55)
            .style("text-anchor", "middle")
            .attr("font-size", 12)
            .attr("font-weight", "bold")
            .text(d => {
                if (isLoadingPValues) return "Calc...";
                if (pValues && typeof pValues[d] !== 'undefined') {
                    const pValNum = pValues[d];
                    return pValNum < 0.001 ? "p < 0.001" : `p = ${pValNum.toFixed(4)}`;
                }
                return "N/A";
            })
            .attr("fill", "#718096");

        svg.append("g")
            .attr("transform", `translate(${margin.left},0)`)
            .call(d3.axisLeft(y).ticks(6))
            .append("text").attr("transform", "rotate(-90)").attr("y", -35).attr("x", -(height / 2))
            .attr("fill", "#718096").attr("font-size", 12).attr("font-weight", "bold").attr("text-anchor", "middle")
            .text("Frequency (%)");

        const boxWidth = x1.bandwidth();
        const gWrap = svg.selectAll(".box-group")
            .data(boxData)
            .enter()
            .append("g")
            .attr("class", "box-group")
            .attr("transform", d => `translate(${x0(d.population) + x1(d.response)},0)`);

        const getColor = (resp) => resp === 'yes' ? "#48bb78" : "#f56565";
        const getStroke = (resp) => resp === 'yes' ? "#276749" : "#9b2c2c";

        gWrap.each(function (d) {
            const g = d3.select(this);
            const color = getColor(d.response);
            const stroke = getStroke(d.response);

            g.append("rect")
                .attr("x", 0)
                .attr("y", margin.top)
                .attr("width", boxWidth)
                .attr("height", height - margin.bottom - margin.top)
                .style("fill", "transparent")
                .on("mouseover", (event) => {
                    tooltip.style("visibility", "visible").transition().duration(200).style("opacity", 1);
                    tooltip.html(`
                    <strong style="color:${d.response === 'yes' ? '#38a169' : '#e53e3e'}">
                        ${d.population.toUpperCase()} 
                    </strong><br/>
                    <hr style="border:0;border-top:1px solid #ccc;margin:5px 0"/>
                    Max: ${d.max.toFixed(2)}%<br/>
                    Q3 (75°): ${d.q3.toFixed(2)}%<br/>
                    <strong>Mean: ${d.mean.toFixed(2)}%</strong><br/>
                    Q1 (25°): ${d.q1.toFixed(2)}%<br/>
                    Min: ${d.min.toFixed(2)}%<br/>
                `);
                })
                .on("mousemove", (event) => {
                    tooltip.style("left", (event.pageX + 15) + "px")
                        .style("top", (event.pageY - 40) + "px");
                })
                .on("mouseout", () => {
                    tooltip.transition().duration(300).style("opacity", 0).on("end", () => tooltip.style("visibility", "hidden"));
                });

            // Box and whiskers
            g.append("line")
                .attr("x1", boxWidth / 2).attr("x2", boxWidth / 2)
                .attr("y1", y(d.min)).attr("y2", y(d.max))
                .attr("stroke", stroke).attr("stroke-width", 1.5).style("opacity", 0).transition().duration(800).style("opacity", 1);

            g.append("rect")
                .attr("x", 0).attr("y", y(d.median)).attr("width", boxWidth).attr("height", 0)
                .style("fill", color).style("stroke", stroke).style("stroke-width", 1).style("opacity", 0.9)
                .style("pointer-events", "none")
                .transition().duration(800)
                .attr("y", y(d.q3)).attr("height", Math.max(1, y(d.q1) - y(d.q3)));

            g.append("line")
                .attr("x1", 0).attr("x2", boxWidth)
                .attr("y1", y(d.median)).attr("y2", y(d.median))
                .attr("stroke", "#1a202c").attr("stroke-width", 2).style("opacity", 0).transition().duration(800).style("opacity", 1);

            g.append("line").attr("x1", boxWidth * 0.25).attr("x2", boxWidth * 0.75).attr("y1", y(d.min)).attr("y2", y(d.min))
                .attr("stroke", stroke).attr("stroke-width", 1.5).style("opacity", 0).transition().duration(800).style("opacity", 1);

            g.append("line").attr("x1", boxWidth * 0.25).attr("x2", boxWidth * 0.75).attr("y1", y(d.max)).attr("y2", y(d.max))
                .attr("stroke", stroke).attr("stroke-width", 1.5).style("opacity", 0).transition().duration(800).style("opacity", 1);
        });

        return () => { d3.selectAll(".plotchart-tooltip").remove(); };

    }, [data, pValues, isLoadingPValues]);

    return (
        <div style={{ width: '100%', height: '100%' }}>
            <svg ref={svgRef}></svg>
        </div>
    );
}

export default BoxPlot;
