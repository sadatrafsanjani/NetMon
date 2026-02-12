const { app, BrowserWindow } = require('electron/main')
const path = require('node:path')
const si = require("systeminformation");
const { ipcMain } = require("electron");

/* =================== VARIABLES =================== */
let mainWindow;
let selectedInterface = null;
let lastStats = null;

/* =================== WINDOW =================== */
const createWindow = () => {
    mainWindow = new BrowserWindow({
        width: 400,
        height: 300,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: true,
            preload: path.join(__dirname, './asset/js/preload.js')
        },
        electron: path.join(__dirname, 'node_modules', '.bin', 'electron')
    })

    //mainWindow.webContents.openDevTools();
    mainWindow.loadFile('index.html');
    mainWindow.removeMenu();
}

app.whenReady().then(() => {

    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow()
        }
    })
})

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit()
    }
})


ipcMain.handle("get-interfaces", async () => {
    const interfaces = await si.networkInterfaces();

    return interfaces
        .filter(i => i.operstate === "up" && !i.internal)
        .map(i => ({
            name: i.iface,
            type: i.type,
            ip: i.ip4
        }));
});


ipcMain.on("select-interface", (_, iface) => {
    selectedInterface = iface;
    lastStats = null;
});


setInterval(async () => {
    try {
        if (!selectedInterface || !mainWindow) return;

        const stats = await si.networkStats(selectedInterface);
        if (!stats || stats.length === 0) return;

        const net = stats[0];

        if (lastStats) {
            const download =
                ((net.rx_bytes - lastStats.rx_bytes) * 8) / (1024 * 1024);

            const upload =
                ((net.tx_bytes - lastStats.tx_bytes) * 8) / (1024 * 1024);

            mainWindow.webContents.send("network-data", {
                download: download.toFixed(2),
                upload: upload.toFixed(2),
                timestamp: Date.now()
            });
        }

        lastStats = net;
    } catch (e) {
        console.error("Network monitor error:", e);
    }
}, 1000);


