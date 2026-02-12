let smoothDownload = null;
let smoothUpload = null;
let smoothMax = 10;
const ALPHA = 0.25;
const MAX_ALPHA = 0.2;

const ifaceSelect = document.getElementById("ifaceSelect");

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
    window.networkAPI.selectInterface(e.target.value);
});



const ctx = document.getElementById("netChart").getContext("2d");

const data = {
    labels: [],
    datasets: [
        {
            label: "Download (Mbps)",
            data: [],
            tension: 0.4,
            pointRadius: 0,
            borderWidth: 2
        },
        {
            label: "Upload (Mbps)",
            data: [],
            tension: 0.4,
            pointRadius: 0,
            borderWidth: 2
        }
    ]
};

const chart = new Chart(ctx, {
    type: "line",
    data,
    options: {
        animation: false,
        scales: {
            y: {
                grid: { color: "rgba(255,255,255,0.05)" },
                beginAtZero: true,
                max: smoothMax
            },
            x: {
                grid: { display: false }
            }
        }
    }
});

window.networkAPI.onData((net) => {
    const time = new Date(net.timestamp).toLocaleTimeString();

    const rawDown = Number(net.download);
    const rawUp = Number(net.upload);

    // EMA for speeds
    smoothDownload =
        smoothDownload === null
            ? rawDown
            : ALPHA * rawDown + (1 - ALPHA) * smoothDownload;

    smoothUpload =
        smoothUpload === null
            ? rawUp
            : ALPHA * rawUp + (1 - ALPHA) * smoothUpload;

    const currentPeak = Math.max(smoothDownload, smoothUpload);

    // EMA for Y-axis max (+ headroom)
    const targetMax = Math.max(5, currentPeak * 1.25);

    smoothMax =
        smoothMax === null
            ? targetMax
            : MAX_ALPHA * targetMax + (1 - MAX_ALPHA) * smoothMax;

    // Push data
    chart.data.labels.push(time);
    chart.data.datasets[0].data.push(smoothDownload.toFixed(2));
    chart.data.datasets[1].data.push(smoothUpload.toFixed(2));

    // Apply Y-axis scaling
    chart.options.scales.y.max = smoothMax;

    if (chart.data.labels.length > 60) {
        chart.data.labels.shift();
        chart.data.datasets.forEach(ds => ds.data.shift());
    }

    chart.update();
});


ifaceSelect.addEventListener("change", (e) => {
    smoothDownload = null;
    smoothUpload = null;
    smoothMax = 10;

    chart.data.labels = [];
    chart.data.datasets.forEach(d => d.data = []);

    window.networkAPI.selectInterface(e.target.value);
});
