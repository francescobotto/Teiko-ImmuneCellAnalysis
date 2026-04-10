import { useRef, useEffect } from 'react';
import * as d3 from 'd3';

function MicroPieChart({ data, highlightPopulation }) {
    const svgRef = useRef();

    useEffect(() => {
        if (!data || data.length === 0) return;

        const width = 100;
        const height = 100;
        const radius = Math.min(width, height) / 2;

        const container = d3.select(svgRef.current);
        container.selectAll("*").remove();

        d3.selectAll(".micro-pie-tooltip").remove();

        const tooltip = d3.select("body").append("div")
            .attr("class", "micro-pie-tooltip")
            .style("position", "absolute")
            .style("visibility", "hidden")
            .style("opacity", 0)
            .style("background", "white")
            .style("padding", "6px 10px")
            .style("border", "1px solid #ccc")
            .style("border-radius", "4px")
            .style("font-size", "12px")
            .style("color", "#333")
            .style("box-shadow", "0 2px 6px rgba(0,0,0,0.15)")
            .style("pointer-events", "none")
            .style("z-index", 1000);

        const svg = container
            .attr("width", width)
            .attr("height", height)
            .append("g")
            .attr("transform", `translate(${width / 2},${height / 2})`);

        const pie = d3.pie()
            .value(d => parseFloat(d.percentage))
            .sort((a, b) => parseFloat(b.percentage) - parseFloat(a.percentage));

        const arc = d3.arc()
            .innerRadius(radius * 0.5)
            .outerRadius(radius - 2);

        const arcs = svg.selectAll("arc")
            .data(pie(data))
            .enter()
            .append("g")
            .attr("class", "arc");

        arcs.append("path")
            .attr("d", arc)
            .attr("fill", d => d.data.population === highlightPopulation ? "#1a202c" : "#e2e8f0")
            .attr("stroke", "#ffffff")
            .style("stroke-width", "1.5px")
            .style("transition", "fill 0.3s ease")
            .on("mouseover", function (event, d) {
                const isHighlight = d.data.population === highlightPopulation;
                tooltip.style("visibility", "visible").transition().duration(200).style("opacity", 1);
                tooltip.html(`
                    <strong style="color: #2d3748">${d.data.population.toUpperCase()}</strong><br/>
                    <hr style="border:0;border-top:1px solid #ccc;margin:5px 0"/>
                    ${parseFloat(d.data.percentage).toFixed(2)}%
                `);
            })
            .on("mousemove", (event) => {
                tooltip.style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 20) + "px");
            })
            .on("mouseout", function (event, d) {
                tooltip.transition().duration(300).style("opacity", 0).on("end", () => tooltip.style("visibility", "hidden"));
            });

        svg.append("text")
            .attr("text-anchor", "middle")
            .style("dominant-baseline", "central")
            .style("font-size", "11px")
            .style("font-weight", "bold")
            .style("fill", "#4a5568")
            .style("letter-spacing", "0.5px")
            .text("Cells");


        return () => {
            d3.selectAll(".micro-pie-tooltip").remove();
        };

    }, [data, highlightPopulation]);

    return <svg ref={svgRef}></svg>;
}

export default MicroPieChart;
