const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld("networkAPI", {
    getInterfaces: () => ipcRenderer.invoke("get-interfaces"),
    selectInterface: (iface) => ipcRenderer.send("select-interface", iface),
    onData: (callback) =>
        ipcRenderer.on("network-data", (_, data) => callback(data))
});
