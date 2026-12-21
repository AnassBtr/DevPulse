"use strict";
const $ = (id) => document.getElementById(id);
const metrics = ["Processor", "Memory", "Graphics", "Storage", "Network"];
const colors = ["#43cd9d", "#9985f9", "#f7ab57", "#4eb7ec", "#ff748d"];
let paused = false,
  historyRows = [],
  generation = 0;
function sample() {
  return [
    15 + Math.random() * 48,
    55 + Math.random() * 7,
    10 + Math.random() * 23,
    72,
    Math.random() * 8,
  ];
}
function render() {
  $("cards").innerHTML = metrics
    .map((label, i) => {
      const value = historyRows.at(-1)[i],
        points = historyRows
          .map((row, j) =>
            [
              (60 - historyRows.length + j) * 10,
              105 -
                (row[i] || 0) * (i === 4 ? 95 / Math.max(1, ...historyRows.map((r) => r[i])) : 1),
            ].join(),
          )
          .join(" ");
      return (
        '<article><div class="spread"><h2>' +
        label +
        '</h2><span style="color:' +
        colors[i] +
        '">●</span></div><strong>' +
        (value == null ? "—" : value.toFixed(1)) +
        "</strong> <small>" +
        (value == null ? "No reading" : i === 4 ? "MiB/s" : "%") +
        '</small><svg viewBox="0 0 590 110" preserveAspectRatio="none"><polygon fill="' +
        colors[i] +
        '22" points="590,110 ' +
        (60 - historyRows.length) * 10 +
        ",110 " +
        points +
        '"/><polyline stroke="' +
        colors[i] +
        '" fill="none" stroke-width="2.5" vector-effect="non-scaling-stroke" points="' +
        points +
        '"/></svg></article>'
      );
    })
    .join("");
}
async function tick() {
  if (paused) return;
  const token = generation,
    demo = $("mode").selectedIndex;
  try {
    const data = demo ? sample() : await (await fetch("/metrics")).json();
    if (token !== generation || paused) return;
    if (!Array.isArray(data)) throw Error();
    historyRows.push(data);
    historyRows = historyRows.slice(-60);
    render();
    $("status").textContent = demo ? "Sample data" : "Live · " + new Date().toLocaleTimeString();
  } catch {
    if (token === generation)
      $("status").textContent = "Disconnected · run npm start or choose sample data";
  }
}
$("mode").onchange = () => {
  generation++;
  historyRows = $("mode").selectedIndex ? Array.from({ length: 59 }, sample) : [];
  $("cards").replaceChildren();
  paused = false;
  $("pause").textContent = "Pause";
  tick();
};
$("pause").onclick = () => {
  paused = !paused;
  $("pause").textContent = paused ? "Resume" : "Pause";
  if (!paused) tick();
};
$("theme").onclick = () => {
  $("theme").textContent = document.body.classList.toggle("light") ? "Dark theme" : "Light theme";
};
if (
  location.protocol === "file:" ||
  location.hash === "#demo" ||
  location.hostname.endsWith(".github.io")
) {
  $("mode").selectedIndex = 1;
  $("mode").disabled = location.hostname.endsWith(".github.io");
}
$("mode").onchange();
setInterval(tick, 1000);
