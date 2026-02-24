let smoothDownload = null;
let smoothUpload = null;
let smoothMax = 10;

const ALPHA = 0.25;
const MAX_ALPHA = 0.2;

const ifaceSelect = document.getElementById("ifaceSelect");
const ctx = document.getElementById("netChart").getContext("2d");
const liveDown = document.getElementById("liveDown");
const liveUp = document.getElementById("liveUp");

/* ---------------- INTERFACE SELECT ---------------- */

(async () => {
    const interfaces = await window.networkAPI.getInterfaces();

    interfaces.forEach(i => {
        const option = document.createElement("option");
        option.value = i.name;
        option.textContent = `${i.name} (${i.type})`;
        ifaceSelect.appendChild(option);
    });

    if (interfaces.length > 0) {
        ifaceSelect.value = interfaces[0].name;
        window.networkAPI.selectInterface(interfaces[0].name);
    }
})();

ifaceSelect.addEventListener("change", (e) => {
    smoothDownload = null;
    smoothUpload = null;
    smoothMax = 10;

    chart.data.labels = [];
    chart.data.datasets[0].data = [];

    window.networkAPI.selectInterface(e.target.value);
});

/* ---------------- GITHUB STYLE GLOW ---------------- */

const gradient = ctx.createLinearGradient(0, 0, 0, 300);
gradient.addColorStop(0, "rgba(0,255,157,0.35)");
gradient.addColorStop(1, "rgba(0,255,157,0)");

const glowPlugin = {
    id: "glow",
    beforeDatasetsDraw(chart) {
        const { ctx } = chart;
        ctx.save();
        ctx.shadowColor = "#00ff9d";
        ctx.shadowBlur = 15;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
    },
    afterDatasetsDraw(chart) {
        chart.ctx.restore();
    }
};

/* ---------------- CHART CONFIG ---------------- */

const chart = new Chart(ctx, {
    type: "line",
    data: {
        labels: [],
        datasets: [
            {
                data: [],
                borderColor: "#00ff9d",
                backgroundColor: gradient,
                borderWidth: 2,
                fill: true,
                tension: 0.45,
                cubicInterpolationMode: 'monotone',
                pointRadius: 0
            }
        ]
    },
    options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        layout: {
            padding: {
                top: 20,
                bottom: 0,
                left: 0,
                right: 0
            }
        },
        plugins: {
            legend: { display: false },
            tooltip: { enabled: false }
        },
        scales: {
            x: { display: false },
            y: { display: false, beginAtZero: true }
        }
    },
    plugins: [glowPlugin]
});

/* ---------------- DATA UPDATE ---------------- */

window.networkAPI.onData((net) => {
    const rawDown = Number(net.download);
    const rawUp = Number(net.upload);

    smoothDownload =
        smoothDownload === null
            ? rawDown
            : ALPHA * rawDown + (1 - ALPHA) * smoothDownload;

    smoothUpload =
        smoothUpload === null
            ? rawUp
            : ALPHA * rawUp + (1 - ALPHA) * smoothUpload;


    liveDown.textContent = smoothDownload.toFixed(2);
    liveUp.textContent = smoothUpload.toFixed(2);

    const currentPeak = smoothDownload;
    const targetMax = Math.max(5, currentPeak * 1.4);

    smoothMax =
        smoothMax === null
            ? targetMax
            : MAX_ALPHA * targetMax + (1 - MAX_ALPHA) * smoothMax;

    chart.data.labels.push("");
    chart.data.datasets[0].data.push(smoothDownload);

    chart.options.scales.y.max = smoothMax;

    if (chart.data.labels.length > 60) {
        chart.data.labels.shift();
        chart.data.datasets[0].data.shift();
    }

    chart.update();
});

window.addEventListener("resize", () => {
    chart.resize();
});
