/**
 * KuKirin Manager - Dedykowana Aplikacja Kontroli i Tuningu
 * Core Application Logic (Web Bluetooth Integration & High-Fidelity Simulator)
 */

// --- BLE UUID Definitions ---
const BLE_PROTOCOLS = {
    kukirin_g2: {
        serviceUuid: '0000ffe0-0000-1000-8000-00805f9b34fb',
        characteristicUuid: '0000ffe1-0000-1000-8000-00805f9b34fb'
    },
    kukirin_g2_pro: {
        serviceUuid: '0000ffe0-0000-1000-8000-00805f9b34fb',
        characteristicUuid: '0000ffe1-0000-1000-8000-00805f9b34fb'
    },
    kukirin_g2_max: {
        serviceUuid: '0000ffe0-0000-1000-8000-00805f9b34fb',
        characteristicUuid: '0000ffe1-0000-1000-8000-00805f9b34fb'
    },
    kukirin_g2_master: {
        serviceUuid: '0000ffe0-0000-1000-8000-00805f9b34fb',
        characteristicUuid: '0000ffe1-0000-1000-8000-00805f9b34fb'
    },
    kukirin_g3: {
        serviceUuid: '0000ffe0-0000-1000-8000-00805f9b34fb',
        characteristicUuid: '0000ffe1-0000-1000-8000-00805f9b34fb'
    },
    kukirin_g3_pro: {
        serviceUuid: '0000ffe0-0000-1000-8000-00805f9b34fb',
        characteristicUuid: '0000ffe1-0000-1000-8000-00805f9b34fb'
    },
    kukirin_g4: {
        serviceUuid: '0000ffe0-0000-1000-8000-00805f9b34fb',
        characteristicUuid: '0000ffe1-0000-1000-8000-00805f9b34fb'
    },
    kukirin_g4_max: {
        serviceUuid: '0000ffe0-0000-1000-8000-00805f9b34fb',
        characteristicUuid: '0000ffe1-0000-1000-8000-00805f9b34fb'
    }
};

const BRAND_LIMITS = {
    kukirin_g2: {
        locked: { eco: 15, sport: 22, race: 25 },
        unlocked: { eco: 20, sport: 30, race: 35 }
    },
    kukirin_g2_pro: {
        locked: { eco: 15, sport: 22, race: 25 },
        unlocked: { eco: 25, sport: 35, race: 45 }
    },
    kukirin_g2_max: {
        locked: { eco: 15, sport: 22, race: 25 },
        unlocked: { eco: 25, sport: 35, race: 45 }
    },
    kukirin_g2_master: {
        locked: { eco: 15, sport: 25, race: 25 },
        unlocked: { eco: 25, sport: 45, race: 60 }
    },
    kukirin_g3: {
        locked: { eco: 15, sport: 22, race: 25 },
        unlocked: { eco: 25, sport: 38, race: 50 }
    },
    kukirin_g3_pro: {
        locked: { eco: 15, sport: 25, race: 25 },
        unlocked: { eco: 25, sport: 45, race: 65 }
    },
    kukirin_g4: {
        locked: { eco: 15, sport: 22, race: 25 },
        unlocked: { eco: 30, sport: 50, race: 70 }
    },
    kukirin_g4_max: {
        locked: { eco: 15, sport: 25, race: 25 },
        unlocked: { eco: 30, sport: 55, race: 75 }
    }
};

// --- App State ---
const state = {
    connected: false,
    demoMode: true,
    scooterBrand: 'kukirin_g2_pro',
    speed: 0,
    battery: 85,
    temperature: 28,
    mode: 'eco', // eco, sport, race
    lightsOn: false,
    locked: false,
    speedLimitUnlocked: false,
    policeMode: false,
    serialNumber: 'KUKIRING2P10283',
    speedLimit: 20, // current speed limit in km/h
    odometer: 124.8,
    voltage: 48.0,
    current: 0.0,
    power: 0,
    chargeCycles: 42,
    firmwareVersion: '1.5.4',
    
    // Decoded KuKirin settings from UART
    poleCount: 30,
    wheelInches: 100,
    rekupLevel: 2,
    accLevel: 4,
    batteryVolts: 48,
    
    // BLE connection references
    device: null,
    server: null,
    service: null,
    writeCharacteristic: null,
    notifyCharacteristic: null
};

// --- DOM Elements ---
const elements = {
    btnConnect: document.getElementById('btn-connect'),
    btnDisconnect: document.getElementById('btn-disconnect'),
    demoModeToggle: document.getElementById('demo-mode-toggle'),
    scooterBrand: document.getElementById('scooter-brand'),
    connectionIndicator: document.getElementById('connection-indicator'),
    connectionText: document.getElementById('connection-text'),
    headerBatteryPercent: document.getElementById('header-battery-percent'),
    
    // Dashboard Elements
    dashboardSpeed: document.getElementById('dashboard-speed'),
    speedGaugeFill: document.getElementById('speed-gauge-fill'),
    dashboardModeBadge: document.getElementById('dashboard-mode-badge'),
    
    // Stat elements
    statBattery: document.getElementById('stat-battery'),
    statTemp: document.getElementById('stat-temp'),
    statRange: document.getElementById('stat-range'),
    
    // Modes
    modeEco: document.getElementById('mode-eco'),
    ecoModeDesc: document.getElementById('eco-mode-desc'),
    modeSport: document.getElementById('mode-sport'),
    sportModeDesc: document.getElementById('sport-mode-desc'),
    modeRace: document.getElementById('mode-race'),
    raceModeDesc: document.getElementById('race-mode-desc'),
    
    // Action Buttons
    btnToggleLights: document.getElementById('btn-toggle-lights'),
    lightsStatus: document.getElementById('lights-status'),
    btnToggleLock: document.getElementById('btn-toggle-lock'),
    lockStatus: document.getElementById('lock-status'),
    lockIcon: document.getElementById('lock-icon'),
    btnQuickUnlock: document.getElementById('btn-quick-unlock'),
    speedLimitStatus: document.getElementById('speed-limit-status'),
    
    // Simulator controls panel
    simulatorControlsPanel: document.getElementById('simulator-controls-panel'),
    simSpeedSlider: document.getElementById('sim-speed-slider'),
    simSpeedVal: document.getElementById('sim-speed-val'),
    simBatterySlider: document.getElementById('sim-battery-slider'),
    simBatteryVal: document.getElementById('sim-battery-val'),
    simTempSlider: document.getElementById('sim-temp-slider'),
    simTempVal: document.getElementById('sim-temp-val'),
    
    // Telemetry Panel
    telOdo: document.getElementById('tel-odo'),
    telVoltage: document.getElementById('tel-voltage'),
    telCurrent: document.getElementById('tel-current'),
    telPower: document.getElementById('tel-power'),
    telChargeCycles: document.getElementById('tel-charge-cycles'),
    telController: document.getElementById('tel-controller'),
    telSerial: document.getElementById('tel-serial'),
    
    // KuKirin Tuning panel
    policeModeToggle: document.getElementById('police-mode-toggle'),
    btnToggleSpeedLimit: document.getElementById('btn-toggle-speed-limit'),
    policeBadge: document.getElementById('police-badge'),
    pVoltage: document.getElementById('p-voltage'),
    pWheel: document.getElementById('p-wheel'),
    pPoles: document.getElementById('p-poles'),
    pMode: document.getElementById('p-mode'),
    pRecup: document.getElementById('p-recup'),
    pAcc: document.getElementById('p-acc'),
    tuningStatusMessage: document.getElementById('tuning-status-message'),
    
    // Terminal Log
    terminalOutput: document.getElementById('terminal-output'),
    btnClearTerminal: document.getElementById('btn-clear-terminal'),
    safetyAlert: document.getElementById('safety-alert')
};

// --- Speed Gauge Circle math config ---
// The path describes a circular arc. The circumference of our dasharray path is ~380.
// Offset 380 = 0% filled, Offset 0 = 100% filled.
const MAX_GAUGE_OFFSET = 380;
const MIN_GAUGE_OFFSET = 0;

// --- Initialize Event Listeners ---
function init() {
    // Bluetooth Connection Buttons
    elements.btnConnect.addEventListener('click', handleConnect);
    elements.btnDisconnect.addEventListener('click', handleDisconnect);
    
    // Demo switch
    elements.demoModeToggle.addEventListener('change', (e) => {
        setDemoMode(e.target.checked);
    });
    
    // Brand selection
    elements.scooterBrand.addEventListener('change', (e) => {
        state.scooterBrand = e.target.value;
        
        // Reset speed limit state to locked defaults for new brand
        state.speedLimitUnlocked = false;
        const brandLimits = BRAND_LIMITS[state.scooterBrand] || BRAND_LIMITS.kukirin_g2_pro;
        state.speedLimit = brandLimits.locked.race;
        
        logToTerminal(`[SYS] Zmieniono docelowy model na: ${e.target.value.toUpperCase()}`, 'info');
        updateBrandInfo();
        updateUI();
    });
    
    // Ride mode clicks
    elements.modeEco.addEventListener('click', () => setRideMode('eco'));
    elements.modeSport.addEventListener('click', () => setRideMode('sport'));
    elements.modeRace.addEventListener('click', () => setRideMode('race'));
    
    // Quick Actions
    elements.btnToggleLights.addEventListener('click', toggleLights);
    elements.btnToggleLock.addEventListener('click', toggleLock);
    elements.btnQuickUnlock.addEventListener('click', triggerQuickUnlock);
    
    // Simulator input change
    elements.simSpeedSlider.addEventListener('input', handleSimSpeedChange);
    elements.simBatterySlider.addEventListener('input', handleSimBatteryChange);
    elements.simTempSlider.addEventListener('input', handleSimTempChange);
    
    // Police Mode & tuning
    if (elements.policeModeToggle) {
        elements.policeModeToggle.addEventListener('change', (e) => {
            togglePoliceMode(e.target.checked);
        });
    }
    if (elements.btnToggleSpeedLimit) {
        elements.btnToggleSpeedLimit.addEventListener('click', () => {
            togglePoliceMode(!state.policeMode);
        });
    }
    
    elements.btnClearTerminal.addEventListener('click', () => {
        elements.terminalOutput.innerHTML = '';
        logToTerminal('[SYS] Konsola wyczyszczona.', 'info');
    });

    // Run initial UI updates
    updateUI();
    updateBrandInfo();
}

// --- Update Brand Info in Terminal ---
function updateBrandInfo() {
    const brand = state.scooterBrand;
    const limits = BRAND_LIMITS[brand] || BRAND_LIMITS.kukirin_g2_pro;
    logToTerminal(`[SYS] Model: ${brand.toUpperCase()} | Locked ECO: ${limits.locked.eco}, SPORT: ${limits.locked.sport}, RACE: ${limits.locked.race} km/h`, 'info');
    logToTerminal(`[SYS] Unlocked ECO: ${limits.unlocked.eco}, SPORT: ${limits.unlocked.sport}, RACE: ${limits.unlocked.race} km/h`, 'info');
}

// --- Terminal Logger ---
function logToTerminal(message, type = 'tx') {
    const line = document.createElement('div');
    line.className = `log-line ${type}`;
    
    // Format timestamp
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}.${now.getMilliseconds().toString().padStart(3, '0')}`;
    
    line.textContent = `[${timeStr}] ${message}`;
    elements.terminalOutput.appendChild(line);
    
    // Auto Scroll to bottom
    elements.terminalOutput.scrollTop = elements.terminalOutput.scrollHeight;
}

// --- Hex formatting utility ---
function toHexString(byteArray) {
    return Array.from(byteArray, byte => {
        return ('0' + (byte & 0xFF).toString(16)).slice(-2).toUpperCase();
    }).join(' ');
}

// Convert byte array to space-separated hex string (required by native Capacitor BLE plugin)
function toHexStringForBLE(byteArray) {
    return Array.from(byteArray, byte => {
        return ('0' + (byte & 0xFF).toString(16)).slice(-2);
    }).join(' ');
}



// --- Set Demo Mode State ---
function setDemoMode(enabled) {
    state.demoMode = enabled;
    if (enabled) {
        logToTerminal('[SYS] Włączono tryb demonstracyjny.', 'info');
        elements.simulatorControlsPanel.style.display = 'block';
        if (state.connected) {
            handleDisconnect();
        }
        state.connected = true;
        updateConnectionStateUI();
        simulateTelemetry();
    } else {
        logToTerminal('[SYS] Wyłączono tryb demonstracyjny. Połączenie z rzeczywistym BLE aktywne.', 'info');
        elements.simulatorControlsPanel.style.display = 'none';
        handleDisconnect();
    }
}

// --- Update Brand Info UI ---
function updateBrandInfo() {
    elements.telController.textContent = 'KuKirin UART BLE Controller';
    elements.telSerial.textContent = state.serialNumber;
}

function hexStringToByteArray(hexString) {
    if (!hexString) return new Uint8Array(0);
    const hex = hexString.replace(/\s+/g, '');
    const bytes = [];
    for (let i = 0; i < hex.length; i += 2) {
        bytes.push(parseInt(hex.substr(i, 2), 16));
    }
    return new Uint8Array(bytes);
}

// (toHexStringForBLE defined above - single definition used for all native BLE writes)

// --- Unified BLE Wrapper (PWA/Web + Native Capacitor App) ---
const BLE = {
    _foundDevices: {},
    _scanListener: null,
    _disconnectListener: null,
    _notificationListener: null,
    _webService: null,
    _resolvedServiceUuid: null,
    _resolvedWriteUuid: null,
    _resolvedNotifyUuid: null,
    
    isNative() {
        return (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() !== 'web');
    },
    
    async initialize() {
        if (this.isNative()) {
            try {
                await window.Capacitor.Plugins.BluetoothLe.initialize();
                logToTerminal('[BLE] Zainicjalizowano natywny moduł BLE.', 'info');
            } catch (e) {
                logToTerminal(`[BLE] Błąd inicjalizacji natywnego BLE: ${e.message}`, 'err');
            }
        }
    },
    
    // Show scanner modal
    _showScanner() {
        const overlay = document.getElementById('ble-scanner-overlay');
        const list = document.getElementById('ble-device-list');
        const status = document.getElementById('ble-scanner-status');
        overlay.classList.remove('hidden');
        list.innerHTML = '';
        status.className = 'ble-scanner-status';
        status.innerHTML = '<div class="ble-spinner"></div><span>Szukam urządzeń Bluetooth w pobliżu...</span>';
        this._foundDevices = {};
    },
    
    _hideScanner() {
        document.getElementById('ble-scanner-overlay').classList.add('hidden');
    },
    
    _addDeviceToList(device) {
        const id = device.deviceId;
        if (this._foundDevices[id]) return; // already listed
        this._foundDevices[id] = device;
        
        const list = document.getElementById('ble-device-list');
        const name = device.localName || device.name || 'Nieznane urządzenie';
        const rssi = device.rssi || -999;
        
        let rssiClass = '';
        let rssiText = '';
        if (rssi > -60) { rssiClass = ''; rssiText = `${rssi} dBm`; }
        else if (rssi > -80) { rssiClass = 'weak'; rssiText = `${rssi} dBm`; }
        else if (rssi > -900) { rssiClass = 'very-weak'; rssiText = `${rssi} dBm`; }
        else { rssiClass = 'very-weak'; rssiText = '?'; }
        
        const item = document.createElement('div');
        item.className = 'ble-device-item';
        item.dataset.deviceId = id;
        item.innerHTML = `
            <div class="ble-device-icon">📡</div>
            <div class="ble-device-info">
                <div class="ble-device-name">${name}</div>
                <div class="ble-device-id">${id}</div>
            </div>
            <div class="ble-device-rssi ${rssiClass}">${rssiText}</div>
        `;
        list.appendChild(item);
        
        logToTerminal(`[SCAN] Znaleziono: ${name} (${id}) RSSI: ${rssi}`, 'info');
    },
    
    _updateScanStatus(count) {
        const status = document.getElementById('ble-scanner-status');
        if (count > 0) {
            status.className = 'ble-scanner-status done';
            status.innerHTML = `<span>✅ Znaleziono ${count} urządzeń. Dotknij aby połączyć.</span>`;
        } else {
            status.className = 'ble-scanner-status empty';
            status.innerHTML = `<span>⚠️ Nie znaleziono urządzeń. Upewnij się, że hulajnoga jest włączona.</span>`;
        }
    },
    
    async requestDevice(serviceUuid) {
        if (this.isNative()) {
            await this.initialize();
            
            // Request permissions
            if (window.Capacitor.Plugins.BluetoothLe.requestPermissions) {
                try {
                    await window.Capacitor.Plugins.BluetoothLe.requestPermissions();
                    logToTerminal('[BLE] Nadano uprawnienia Bluetooth na urządzeniu.', 'info');
                } catch (err) {
                    logToTerminal(`[BLE] Błąd uprawnień: ${err.message}`, 'warn');
                }
            }
            
            // Show scanner modal and start scanning
            this._showScanner();
            logToTerminal('[BLE] Rozpoczęto skanowanie BLE (wszystkie urządzenia)...', 'info');
            
            // Set up scan listener
            if (this._scanListener) {
                await this._scanListener.remove();
            }
            this._scanListener = await window.Capacitor.Plugins.BluetoothLe.addListener('onScanResult', (result) => {
                this._addDeviceToList(result.device || result);
            });
            
            // Start scanning for ALL devices (no service filter)
            try {
                await window.Capacitor.Plugins.BluetoothLe.requestLEScan({
                    allowDuplicates: false
                });
            } catch (scanErr) {
                logToTerminal(`[BLE] Błąd skanowania: ${scanErr.message}`, 'err');
            }
            
            // Auto-stop scan after 8 seconds
            const scanTimeout = setTimeout(async () => {
                try {
                    await window.Capacitor.Plugins.BluetoothLe.stopLEScan();
                } catch (e) {}
                if (this._scanListener) {
                    await this._scanListener.remove();
                    this._scanListener = null;
                }
                const count = Object.keys(this._foundDevices).length;
                this._updateScanStatus(count);
                logToTerminal(`[BLE] Skanowanie zakończone. Znaleziono ${count} urządzeń.`, 'info');
            }, 8000);
            
            // Wait for user to pick a device
            return new Promise((resolve, reject) => {
                const list = document.getElementById('ble-device-list');
                const closeBtn = document.getElementById('ble-scanner-close');
                const scanAgainBtn = document.getElementById('btn-scan-again');
                
                const cleanup = () => {
                    list.removeEventListener('click', onDeviceClick);
                    closeBtn.removeEventListener('click', onClose);
                    scanAgainBtn.removeEventListener('click', onScanAgain);
                    clearTimeout(scanTimeout);
                };
                
                const onDeviceClick = async (e) => {
                    const item = e.target.closest('.ble-device-item');
                    if (!item) return;
                    const deviceId = item.dataset.deviceId;
                    const device = this._foundDevices[deviceId];
                    if (!device) return;
                    
                    cleanup();
                    try {
                        await window.Capacitor.Plugins.BluetoothLe.stopLEScan();
                    } catch (e) {}
                    if (this._scanListener) {
                        await this._scanListener.remove();
                        this._scanListener = null;
                    }
                    this._hideScanner();
                    
                    const name = device.localName || device.name || 'Hulajnoga';
                    logToTerminal(`[BLE] Wybrano urządzenie: ${name} (${deviceId})`, 'info');
                    resolve({
                        id: deviceId,
                        name: name,
                        isNative: true
                    });
                };
                
                const onClose = async () => {
                    cleanup();
                    try {
                        await window.Capacitor.Plugins.BluetoothLe.stopLEScan();
                    } catch (e) {}
                    if (this._scanListener) {
                        await this._scanListener.remove();
                        this._scanListener = null;
                    }
                    this._hideScanner();
                    reject(new Error('Anulowano skanowanie'));
                };
                
                const onScanAgain = async () => {
                    clearTimeout(scanTimeout);
                    try {
                        await window.Capacitor.Plugins.BluetoothLe.stopLEScan();
                    } catch (e) {}
                    if (this._scanListener) {
                        await this._scanListener.remove();
                        this._scanListener = null;
                    }
                    // Restart scan
                    this._showScanner();
                    logToTerminal('[BLE] Ponowne skanowanie...', 'info');
                    
                    this._scanListener = await window.Capacitor.Plugins.BluetoothLe.addListener('onScanResult', (result) => {
                        this._addDeviceToList(result.device || result);
                    });
                    
                    try {
                        await window.Capacitor.Plugins.BluetoothLe.requestLEScan({
                            allowDuplicates: false
                        });
                    } catch (e) {}
                    
                    setTimeout(async () => {
                        try {
                            await window.Capacitor.Plugins.BluetoothLe.stopLEScan();
                        } catch (e) {}
                        if (this._scanListener) {
                            await this._scanListener.remove();
                            this._scanListener = null;
                        }
                        const count = Object.keys(this._foundDevices).length;
                        this._updateScanStatus(count);
                    }, 8000);
                    
                    // Re-attach click listeners
                    list.addEventListener('click', onDeviceClick);
                };
                
                list.addEventListener('click', onDeviceClick);
                closeBtn.addEventListener('click', onClose);
                scanAgainBtn.addEventListener('click', onScanAgain);
            });
            
        } else {
            // Web Bluetooth — use native browser picker (shows all devices)
            const options = {
                acceptAllDevices: true,
                optionalServices: [
                    serviceUuid,
                    '0000ffe0-0000-1000-8000-00805f9b34fb',
                    '0000fff0-0000-1000-8000-00805f9b34fb',
                    '6e400001-b5a3-f393-e0a9-e50e24dcca9e'
                ]
            };
            logToTerminal(`[BLE] Oczekiwanie na wybór urządzenia (Web Bluetooth API)...`, 'info');
            const device = await navigator.bluetooth.requestDevice(options);
            logToTerminal(`[BLE] Wybrano urządzenie: ${device.name || 'Hulajnoga'}`, 'info');
            return device;
        }
    },
    
    async connect(device, serviceUuid, onDisconnect) {
        if (device.isNative) {
            const key = `disconnected|${device.id}`;
            if (this._disconnectListener) {
                await this._disconnectListener.remove();
            }
            this._disconnectListener = await window.Capacitor.Plugins.BluetoothLe.addListener(key, () => {
                onDisconnect();
            });
            
            await window.Capacitor.Plugins.BluetoothLe.connect({ deviceId: device.id });
            logToTerminal('[BLE] Natywne połączenie nawiązane.', 'info');
            
            // Auto-discover services
            logToTerminal('[BLE] Odkrywanie usług i charakterystyk...', 'info');
            const result = await window.Capacitor.Plugins.BluetoothLe.getServices({ deviceId: device.id });
            const services = result.services || [];
            
            logToTerminal(`[BLE] Znaleziono ${services.length} usług na urządzeniu.`, 'info');
            
            // Try to find the right service/characteristic
            const knownServiceUuids = [
                '0000ffe0-0000-1000-8000-00805f9b34fb', // HM-10, JDY, KuKirin standard BLE
                '0000fff0-0000-1000-8000-00805f9b34fb', // alternate KuKirin
                '6e400001-b5a3-f393-e0a9-e50e24dcca9e', // Nordic UART
                serviceUuid                              // configured protocol UUID
            ];
            
            let foundService = null;
            let foundWriteChar = null;
            let foundNotifyChar = null;
            
            for (const svc of services) {
                const svcUuid = (svc.uuid || '').toLowerCase();
                logToTerminal(`[BLE]   Usługa: ${svcUuid}`, 'info');
                
                for (const ch of (svc.characteristics || [])) {
                    const chUuid = (ch.uuid || '').toLowerCase();
                    const props = ch.properties || {};
                    logToTerminal(`[BLE]     Char: ${chUuid} [${Object.keys(props).filter(k => props[k]).join(', ')}]`, 'info');
                }
                
                if (knownServiceUuids.some(u => svcUuid.includes(u.substring(4, 8).toLowerCase()))) {
                    foundService = svc;
                    for (const ch of (svc.characteristics || [])) {
                        const props = ch.properties || {};
                        if (props.write || props.writeWithoutResponse) foundWriteChar = ch;
                        if (props.notify || props.indicate) foundNotifyChar = ch;
                    }
                    if (foundWriteChar && foundNotifyChar) break;
                }
            }
            
            // Fallback: if no known service found, use the first service that has writable+notifiable chars
            if (!foundService || !foundWriteChar) {
                for (const svc of services) {
                    for (const ch of (svc.characteristics || [])) {
                        const props = ch.properties || {};
                        if ((props.write || props.writeWithoutResponse) && !foundWriteChar) {
                            foundService = svc;
                            foundWriteChar = ch;
                        }
                        if ((props.notify || props.indicate) && !foundNotifyChar) {
                            foundNotifyChar = ch;
                        }
                    }
                    if (foundWriteChar) break;
                }
            }
            
            if (foundService) {
                this._resolvedServiceUuid = foundService.uuid;
                this._resolvedWriteUuid = foundWriteChar ? foundWriteChar.uuid : null;
                this._resolvedNotifyUuid = foundNotifyChar ? foundNotifyChar.uuid : null;
                logToTerminal(`[BLE] ✅ Usługa: ${foundService.uuid}`, 'rx');
                if (foundWriteChar) logToTerminal(`[BLE] ✅ Write Char: ${foundWriteChar.uuid}`, 'rx');
                if (foundNotifyChar) logToTerminal(`[BLE] ✅ Notify Char: ${foundNotifyChar.uuid}`, 'rx');
            } else {
                logToTerminal('[BLE] ⚠️ Nie znaleziono kompatybilnych usług BLE na urządzeniu.', 'warn');
            }
            
            return {};
        } else {
            device.addEventListener('gattserverdisconnected', onDisconnect);
            const server = await device.gatt.connect();
            
            // Try to find the right service
            let service = null;
            const tryUuids = [
                serviceUuid,
                '0000ffe0-0000-1000-8000-00805f9b34fb',
                '0000fff0-0000-1000-8000-00805f9b34fb',
                '6e400001-b5a3-f393-e0a9-e50e24dcca9e'
            ];
            
            for (const uuid of tryUuids) {
                try {
                    service = await server.getPrimaryService(uuid);
                    logToTerminal(`[BLE] Znaleziono usługę: ${uuid}`, 'rx');
                    this._resolvedServiceUuid = uuid;
                    break;
                } catch (e) {
                    // try next
                }
            }
            
            if (!service) {
                throw new Error('Nie znaleziono kompatybilnej usługi BLE');
            }
            
            this._webService = service;
            logToTerminal('[BLE] Połączenie GATT Web nawiązane.', 'info');
            return { server, service };
        }
    },
    
    async disconnect(device) {
        if (device.isNative) {
            if (this._disconnectListener) {
                await this._disconnectListener.remove();
                this._disconnectListener = null;
            }
            await window.Capacitor.Plugins.BluetoothLe.disconnect({ deviceId: device.id });
        } else {
            if (device && device.gatt && device.gatt.connected) {
                device.gatt.disconnect();
            }
        }
        this._resolvedServiceUuid = null;
        this._resolvedWriteUuid = null;
        this._resolvedNotifyUuid = null;
    },
    
    async startNotifications(device, serviceUuid, characteristicUuid, callback) {
        // Use auto-discovered UUIDs if available
        const svcUuid = this._resolvedServiceUuid || serviceUuid;
        const charUuid = this._resolvedNotifyUuid || characteristicUuid;
        
        if (device.isNative) {
            const key = `notification|${device.id}|${svcUuid}|${charUuid}`;
            if (this._notificationListener) {
                await this._notificationListener.remove();
            }
            this._notificationListener = await window.Capacitor.Plugins.BluetoothLe.addListener(key, (event) => {
                const bytes = hexStringToByteArray(event.value);
                callback(bytes);
            });
            await window.Capacitor.Plugins.BluetoothLe.startNotifications({
                deviceId: device.id,
                service: svcUuid,
                characteristic: charUuid
            });
            logToTerminal(`[BLE] Nasłuchiwanie notyfikacji na ${charUuid}`, 'info');
        } else {
            const characteristic = await this._webService.getCharacteristic(charUuid);
            await characteristic.startNotifications();
            characteristic.addEventListener('characteristicvaluechanged', (event) => {
                const value = event.target.value;
                callback(new Uint8Array(value.buffer));
            });
            logToTerminal(`[BLE] Nasłuchiwanie notyfikacji Web na ${charUuid}`, 'info');
            return characteristic;
        }
    },
    
    async write(device, serviceUuid, characteristicUuid, byteArray) {
        // Use auto-discovered UUIDs if available
        const svcUuid = this._resolvedServiceUuid || serviceUuid;
        const charUuid = this._resolvedWriteUuid || characteristicUuid;
        
        if (!svcUuid || !charUuid) {
            logToTerminal(`[BLE] Zapis pominięty: brak UUID (Svc: ${svcUuid}, Char: ${charUuid})`, 'warn');
            return false;
        }
        
        if (device.isNative) {
            // Native Capacitor BLE plugin requires space-separated hex string
            const hexString = toHexStringForBLE(byteArray);
            logToTerminal(`[BLE] Native write hex: ${hexString}`, 'tx');
            try {
                // Try normal write first
                await window.Capacitor.Plugins.BluetoothLe.write({
                    deviceId: device.id,
                    service: svcUuid,
                    characteristic: charUuid,
                    value: hexString
                });
                return true;
            } catch (writeErr) {
                logToTerminal(`[BLE] Zapis standardowy nieudany: ${writeErr.message}. Próba zapisu bez odpowiedzi...`, 'warn');
                try {
                    await window.Capacitor.Plugins.BluetoothLe.writeWithoutResponse({
                        deviceId: device.id,
                        service: svcUuid,
                        characteristic: charUuid,
                        value: hexString
                    });
                    logToTerminal(`[BLE] Zapis bez odpowiedzi powiódł się.`, 'info');
                    return true;
                } catch (writeWithoutRespErr) {
                    logToTerminal(`[BLE] Zapis bez odpowiedzi również nieudany: ${writeWithoutRespErr.message}`, 'err');
                    return false;
                }
            }
        } else {
            if (!this._webService) {
                logToTerminal(`[BLE] Błąd Web: brak aktywnej usługi.`, 'err');
                return false;
            }
            try {
                const characteristic = await this._webService.getCharacteristic(charUuid);
                try {
                    await characteristic.writeValueWithResponse(byteArray);
                    return true;
                } catch (e) {
                    logToTerminal(`[BLE] writeValueWithResponse nieudany, próba writeValueWithoutResponse...`, 'warn');
                    await characteristic.writeValueWithoutResponse(byteArray);
                    return true;
                }
            } catch (webWriteErr) {
                logToTerminal(`[BLE] Zapis Web nieudany: ${webWriteErr.message}`, 'err');
                return false;
            }
        }
    }
};

let telemetryPollInterval = null;

function startTelemetryPolling() {
    if (telemetryPollInterval) {
        clearInterval(telemetryPollInterval);
    }
    
    telemetryPollInterval = setInterval(async () => {
        if (!state.connected || state.demoMode) {
            clearInterval(telemetryPollInterval);
            telemetryPollInterval = null;
            return;
        }
        
        try {
            const brand = state.scooterBrand;
            const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.kukirin_g2_pro;
            const writeUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
            
            if (writeUuid && state.device) {
                // Poll KuKirin telemetry status command
                const encoder = new TextEncoder();
                await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode("POLL\nSTATUS\n"));
            }
        } catch (err) {
            console.error('Telemetry polling error:', err);
        }
    }, 400); // Poll every 400ms for responsive updates
}

function stopTelemetryPolling() {
    if (telemetryPollInterval) {
        clearInterval(telemetryPollInterval);
        telemetryPollInterval = null;
    }
}

// --- Connection Handlers ---
async function handleConnect() {
    if (state.demoMode) {
        logToTerminal('[SYS] Łączenie z symulatorem hulajnogi...', 'info');
        setTimeout(() => {
            state.connected = true;
            logToTerminal('[SYS] Połączono z Wirtualnym Kontrolerem!', 'rx');
            logToTerminal(`[RX] Status: OK, Prędkość: 0 km/h`, 'rx');
            updateConnectionStateUI();
            simulateTelemetry();
        }, 800);
        return;
    }

    logToTerminal('[SYS] Wyszukiwanie urządzeń Bluetooth...', 'info');
    const brand = state.scooterBrand;
    const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.kukirin_g2_pro;
    
    try {
        state.device = await BLE.requestDevice(protocol.serviceUuid);
        logToTerminal(`[BLE] Wybrano urządzenie: ${state.device.name}. Nawiązywanie połączenia...`, 'info');
        
        await BLE.connect(state.device, protocol.serviceUuid, onDeviceDisconnected);
        
        // Start notifications if we have a notify characteristic
        const notifyUuid = BLE._resolvedNotifyUuid || protocol.characteristicUuid || protocol.writeUuid;
        if (notifyUuid) {
            try {
                await BLE.startNotifications(state.device, protocol.serviceUuid, notifyUuid, handleNotificationsData);
                logToTerminal('[BLE] Notyfikacje BLE aktywne.', 'rx');
            } catch (notifErr) {
                logToTerminal(`[BLE] Ostrzeżenie: Nie udało się włączyć notyfikacji: ${notifErr.message}`, 'warn');
            }
        }
        
        state.connected = true;
        logToTerminal('[BLE] Połączenie z hulajnogą zostało pomyślnie zestawione!', 'rx');
        
        // Send initial handshakes for KuKirin telemetry
        const targetWriteUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
        if (targetWriteUuid) {
            logToTerminal('[TX] Wysyłanie inicjalizacji protokołu telemetrycznego...', 'tx');
            const encoder = new TextEncoder();
            await BLE.write(state.device, protocol.serviceUuid, targetWriteUuid, encoder.encode("POLL\n"));
        }
        
        // Start the polling loop for responsive status updates
        startTelemetryPolling();
        
        updateConnectionStateUI();
        
    } catch (error) {
        logToTerminal(`[ERR] Błąd połączenia Bluetooth: ${error.message}`, 'err');
        console.error('BLE connection error:', error);
    }
}

async function handleDisconnect() {
    logToTerminal('[SYS] Rozłączanie...', 'info');
    
    if (state.device) {
        try {
            await BLE.disconnect(state.device);
        } catch (e) {
            console.error('BLE disconnect error:', e);
        }
    }
    
    onDeviceDisconnected();
}

function onDeviceDisconnected() {
    state.connected = false;
    state.device = null;
    
    // Stop telemetry polling loop
    stopTelemetryPolling();
    
    logToTerminal('[SYS] Hulajnoga została rozłączona.', 'warn');
    updateConnectionStateUI();
    resetTelemetryToNull();
}

function updateConnectionStateUI() {
    if (state.connected) {
        elements.connectionIndicator.className = 'connection-status connected';
        elements.connectionText.textContent = state.demoMode ? 'DEMO (Połączono)' : 'Połączono';
        elements.btnConnect.disabled = true;
        elements.btnDisconnect.disabled = false;
    } else {
        elements.connectionIndicator.className = 'connection-status disconnected';
        elements.connectionText.textContent = 'Rozłączono';
        elements.btnConnect.disabled = false;
        elements.btnDisconnect.disabled = true;
    }
}

let bleRxBuffer = [];

function handleNotificationsData(byteArray) {
    logToTerminal(`[RX RAW] Otrzymano bajty: ${toHexString(byteArray)}`, 'rx');
    
    // Add to buffer
    for (let i = 0; i < byteArray.length; i++) {
        bleRxBuffer.push(byteArray[i]);
    }
    
    // Process packets in buffer
    while (bleRxBuffer.length > 0) {
        const idxTX = bleRxBuffer.indexOf(0x01);
        const idxRX = bleRxBuffer.indexOf(0x02);
        
        let startIdx = -1;
        let isTX = false;
        
        if (idxTX !== -1 && idxRX !== -1) {
            if (idxTX < idxRX) {
                startIdx = idxTX;
                isTX = true;
            } else {
                startIdx = idxRX;
                isTX = false;
            }
        } else if (idxTX !== -1) {
            startIdx = idxTX;
            isTX = true;
        } else if (idxRX !== -1) {
            startIdx = idxRX;
            isTX = false;
        }
        
        if (startIdx === -1) {
            bleRxBuffer = [];
            break;
        }
        
        if (startIdx > 0) {
            bleRxBuffer.splice(0, startIdx);
        }
        
        if (isTX) {
            if (bleRxBuffer.length < 2) break;
            if (bleRxBuffer[1] !== 0x14) {
                bleRxBuffer.shift();
                continue;
            }
            if (bleRxBuffer.length < 20) break;
            
            const packet = bleRxBuffer.splice(0, 20);
            parseKuKirinTXPacket(packet);
        } else {
            if (bleRxBuffer.length < 2) break;
            if (bleRxBuffer[1] !== 0x0E) {
                bleRxBuffer.shift();
                continue;
            }
            if (bleRxBuffer.length < 16) break;
            
            const packet = bleRxBuffer.splice(0, 16);
            parseKuKirinRXPacket(packet);
        }
    }
}

function parseKuKirinTXPacket(data) {
    const poleCount = data[6] | (data[7] << 8);
    const wheelConfig = data[8] | (data[9] << 8);
    const wheelInches = (wheelConfig > 658) ? (wheelConfig - 658) / 2 : 100;
    const recupAccByte = data[10];
    const rekupLevel = (recupAccByte >> 4) & 0x0F;
    const accLevel = recupAccByte & 0x0F;
    
    const batteryConfig = data[14] | (data[15] << 8);
    const batteryVolts = (batteryConfig > 60) ? (batteryConfig + 60) / 10 : 48;
    const throttle = (data[16] << 8) | data[17];
    const driveMode = data[4];
    
    state.poleCount = poleCount;
    state.wheelInches = wheelInches;
    state.rekupLevel = rekupLevel;
    state.accLevel = accLevel;
    state.batteryVolts = batteryVolts;
    state.throttle = throttle;
    
    let modeStr = 'eco';
    if (driveMode === 0x0A) modeStr = 'sport';
    if (driveMode === 0x0F) modeStr = 'race';
    state.mode = modeStr;
    
    if (elements.pVoltage) elements.pVoltage.textContent = `${batteryVolts} V`;
    if (elements.pWheel) elements.pWheel.textContent = `${(wheelInches / 10).toFixed(1)}"`;
    if (elements.pPoles) elements.pPoles.textContent = poleCount;
    if (elements.pMode) elements.pMode.textContent = modeStr.toUpperCase();
    if (elements.pRecup) elements.pRecup.textContent = `L${rekupLevel}`;
    if (elements.pAcc) elements.pAcc.textContent = `L${accLevel}`;
    
    const functionBitmask = data[5];
    state.lightsOn = (functionBitmask & 0x20) !== 0;
    
    updateUI();
}

function parseKuKirinRXPacket(data) {
    const speedRaw = (data[8] << 8) | data[9];
    let calculatedSpeed = 0;
    
    if (speedRaw > 0 && speedRaw <= 3500) {
        const poleCount = state.poleCount || 30;
        const wheelCircumferenceInches = state.wheelInches || 100;
        
        const poleAdjustment = 30.0 / poleCount;
        const wheelAdjustment = 100.0 / wheelCircumferenceInches;
        const adjustedConstant = 2550.0 * poleAdjustment * wheelAdjustment;
        
        calculatedSpeed = adjustedConstant / speedRaw;
        if (calculatedSpeed < 1.0) {
            calculatedSpeed = 0;
        }
    }
    
    state.speed = calculatedSpeed;
    
    const systemStatus = data[4];
    state.brakeActive = (systemStatus === 0xE0 || (systemStatus & 0x20) !== 0);
    
    updateUI();
}

// --- Reset telemetry when disconnected ---
function resetTelemetryToNull() {
    state.speed = 0;
    state.battery = 85; // keep default
    state.temperature = 28;
    
    elements.dashboardSpeed.textContent = '0';
    elements.speedGaugeFill.style.strokeDashoffset = MAX_GAUGE_OFFSET;
    
    elements.statBattery.textContent = '-- %';
    elements.statTemp.textContent = '-- °C';
    elements.statRange.textContent = '-- km';
    elements.headerBatteryPercent.textContent = '--%';
}

// --- Dynamic Color Customizer ---
function updateAccentTheme() {
    let accent, glow;
    
    if (state.mode === 'eco') {
        accent = 'var(--accent-green)';
        glow = '0 0 15px rgba(48, 209, 88, 0.4)';
    } else if (state.mode === 'sport') {
        accent = 'var(--accent-orange)';
        glow = '0 0 15px rgba(255, 159, 10, 0.4)';
    } else {
        // race
        accent = 'var(--accent-red)';
        glow = '0 0 15px rgba(255, 55, 95, 0.5)';
    }
    
    document.documentElement.style.setProperty('--current-accent', accent);
    document.documentElement.style.setProperty('--current-glow', glow);
    
    // Update badge on speedometer
    elements.dashboardModeBadge.textContent = state.mode.toUpperCase();
}

// --- UI Sync Function ---
function updateUI() {
    const currentLimits = state.speedLimitUnlocked ? BRAND_LIMITS[state.scooterBrand].unlocked : BRAND_LIMITS[state.scooterBrand].locked;

    // Update simulator slider max dynamically to match highest limit
    if (elements.simSpeedSlider) {
        elements.simSpeedSlider.max = currentLimits.race;
    }

    // 1. Odometer & Speed
    elements.dashboardSpeed.textContent = Math.round(state.speed);
    
    // Fill circular Speedometer gauge
    // Calculation: max speed represented is currentLimits.race
    const speedRatio = Math.min(state.speed / currentLimits.race, 1);
    const strokeOffset = MAX_GAUGE_OFFSET - (speedRatio * (MAX_GAUGE_OFFSET - MIN_GAUGE_OFFSET));
    elements.speedGaugeFill.style.strokeDashoffset = strokeOffset;
    
    // 2. Battery Percentage
    const roundedBattery = Math.round(state.battery);
    elements.statBattery.textContent = `${roundedBattery} %`;
    elements.headerBatteryPercent.textContent = `${roundedBattery}%`;
    
    // 3. Temperature
    elements.statTemp.textContent = `${state.temperature} °C`;
    
    // 4. Estimate Range
    // Simple math formula: 40km max range, battery percent scale
    const estRange = Math.round((state.battery / 100) * 45);
    elements.statRange.textContent = `${estRange} km`;
    
    // 5. Modes Active state & Speed limit labels based on Brand limits
    elements.modeEco.classList.toggle('active', state.mode === 'eco');
    elements.modeSport.classList.toggle('active', state.mode === 'sport');
    elements.modeRace.classList.toggle('active', state.mode === 'race');
    
    elements.ecoModeDesc.textContent = `Max ${currentLimits.eco} km/h`;
    elements.sportModeDesc.textContent = `Max ${currentLimits.sport} km/h`;
    elements.raceModeDesc.textContent = `Max ${currentLimits.race} km/h`;
    
    // 6. Lights Toggle active state
    elements.btnToggleLights.classList.toggle('active', state.lightsOn);
    elements.lightsStatus.textContent = state.lightsOn ? 'WŁ' : 'WYŁ';
    
    // 7. Lock Toggle active state
    elements.btnToggleLock.classList.toggle('active', state.locked);
    elements.lockStatus.textContent = state.locked ? 'ZABLOKOWANA' : 'ODBLOKOWANA';
    if (state.locked) {
        elements.lockIcon.innerHTML = `<path fill="currentColor" d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2-2-2 2 .9 2 2-.9 2 2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>`;
    } else {
        elements.lockIcon.innerHTML = `<path fill="currentColor" d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6zm9 14H6V10h12v10zm-6-3c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/>`;
    }
    
    // 8. Unlocked indicator active state
    elements.btnQuickUnlock.classList.toggle('unlocked', state.speedLimitUnlocked);
    elements.speedLimitStatus.textContent = state.policeMode ? `POLICYJNY 20 km/h` : (state.speedLimitUnlocked ? `ODBLOKOWANO ${currentLimits.race} km/h` : `LIMIT ${currentLimits.race} km/h`);
    
    // Safety Alert visibility
    if (state.speedLimitUnlocked && state.speed > 20) {
        elements.safetyAlert.classList.remove('hidden');
    } else {
        elements.safetyAlert.classList.add('hidden');
    }
    
    // Update theme accents
    updateAccentTheme();
    
    // Update detailed telemetry values
    elements.telOdo.textContent = `${state.odometer.toFixed(1)} km`;
    elements.telVoltage.textContent = `${state.voltage.toFixed(1)} V`;
    elements.telCurrent.textContent = `${state.current.toFixed(1)} A`;
    elements.telPower.textContent = `${state.power} W`;
    elements.telChargeCycles.textContent = state.chargeCycles;
    elements.telSerial.textContent = state.serialNumber;
}

// --- Toggle Headlight ---
async function toggleLights() {
    if (!state.connected) {
        logToTerminal('[SYS] Błąd: Brak połączenia z hulajnogą. Nie można wysłać polecenia.', 'err');
        return;
    }
    
    state.lightsOn = !state.lightsOn;
    logToTerminal(`[SYS] Reflektor: ${state.lightsOn ? 'Włączanie' : 'Wyłączanie'}...`, 'info');
    
    const brand = state.scooterBrand;
    const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.kukirin_g2_pro;
    
    const cmd = state.lightsOn ? "LIGHT_ON\n" : "LIGHT_OFF\n";
    const encoder = new TextEncoder();
    logToTerminal(`[TX] Wysyłanie polecenia ASCII: ${cmd.trim()}`, 'tx');
    
    if (!state.demoMode) {
        const writeUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
        if (writeUuid) {
            await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode(cmd));
        }
    } else {
        setTimeout(() => {
            logToTerminal(`[RX] Status świateł potwierdzony`, 'rx');
        }, 100);
    }
    
    updateUI();
}

// --- Toggle Anti-Theft Lock ---
async function toggleLock() {
    if (!state.connected) {
        logToTerminal('[SYS] Błąd: Brak połączenia z hulajnogą. Nie można wysłać polecenia.', 'err');
        return;
    }
    
    state.locked = !state.locked;
    logToTerminal(`[SYS] Blokada antykradzieżowa: ${state.locked ? 'Włączanie' : 'Wyłączanie'}...`, 'info');
    
    const brand = state.scooterBrand;
    const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.kukirin_g2_pro;
    
    const cmd = state.locked ? "LOCK\n" : "UNLOCK\n";
    const encoder = new TextEncoder();
    logToTerminal(`[TX] Wysyłanie polecenia ASCII: ${cmd.trim()}`, 'tx');
    
    if (!state.demoMode) {
        const writeUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
        if (writeUuid) {
            await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode(cmd));
        }
    }
    
    // If locked, drop speed to 0 in simulator
    if (state.locked && state.demoMode) {
        state.speed = 0;
        elements.simSpeedSlider.value = 0;
        elements.simSpeedVal.textContent = '0 km/h';
    }
    
    updateUI();
}

// --- Quick speed limit toggle button ---
async function triggerQuickUnlock() {
    togglePoliceMode(!state.policeMode);
}

// --- Set Riding Mode (Eco, Sport, Race) ---
async function setRideMode(mode) {
    if (!state.connected) {
        logToTerminal('[SYS] Błąd: Brak połączenia z hulajnogą. Nie można zmienić trybu.', 'err');
        return;
    }
    
    state.mode = mode;
    logToTerminal(`[SYS] Zmiana trybu jazdy na: ${mode.toUpperCase()}`, 'info');
    
    const brand = state.scooterBrand;
    const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.kukirin_g2_pro;
    
    try {
        let cmd = "MODE_ECO\nMODE_1\n";
        if (mode === 'sport') cmd = "MODE_SPORT\nMODE_2\n";
        if (mode === 'race') cmd = "MODE_RACE\nMODE_3\n";
        
        const encoder = new TextEncoder();
        logToTerminal(`[TX] Wysyłanie polecenia ASCII: ${cmd.trim().replace('\n', ' / ')}`, 'tx');
        
        if (!state.demoMode) {
            const writeUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
            if (writeUuid) {
                const cmdLines = cmd.split('\n');
                for (const line of cmdLines) {
                    if (line) {
                        await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode(line + "\n"));
                    }
                }
            }
        }
    } catch (err) {
        logToTerminal(`[SYS] Błąd podczas zmiany trybu: ${err.message}`, 'err');
    }
    
    // Auto-adjust simulated maximum limits based on mode
    if (state.demoMode) {
        const currentLimits = state.speedLimitUnlocked ? BRAND_LIMITS[state.scooterBrand].unlocked : BRAND_LIMITS[state.scooterBrand].locked;
        let maxLimit = currentLimits[mode];
        
        if (state.speed > maxLimit) {
            state.speed = maxLimit;
            elements.simSpeedSlider.value = maxLimit;
            elements.simSpeedVal.textContent = `${maxLimit} km/h`;
        }
    }
    
    updateUI();
}

// --- Serial Select change handler ---
function handleSerialSelectChange(e) {
    const val = e.target.value;
    if (val === 'custom') {
        elements.customSerialInputWrapper.classList.remove('hidden');
        elements.customSerialInput.value = state.serialNumber;
    } else {
        elements.customSerialInputWrapper.classList.add('hidden');
    }
}

// --- Check Serial and update Unlocked state ---
function checkSerialAndUnlockState() {
    const fourthChar = state.serialNumber.charAt(4);
    if (fourthChar === 'S' || fourthChar === 'G' || fourthChar === 'P' || fourthChar === 'X') {
        state.speedLimitUnlocked = true;
        state.speedLimit = fourthChar === 'S' ? 30 : 25;
    } else {
        state.speedLimitUnlocked = false;
        state.speedLimit = 20;
    }
}

// --- Police Mode (Tryb Policyjny) Toggle ---
async function togglePoliceMode(enabled) {
    state.policeMode = enabled;
    
    // Update badge and switch status
    if (elements.policeBadge) {
        if (enabled) {
            elements.policeBadge.textContent = 'Tryb Policyjny: WŁ';
            elements.policeBadge.style.backgroundColor = 'var(--accent-red)';
            elements.policeBadge.style.color = '#fff';
        } else {
            elements.policeBadge.textContent = 'Tryb Policyjny: WYŁ';
            elements.policeBadge.style.backgroundColor = '';
            elements.policeBadge.style.color = '';
        }
    }
    
    if (elements.policeModeToggle) {
        elements.policeModeToggle.checked = enabled;
    }
    
    if (enabled) {
        state.speedLimitUnlocked = false;
        state.speedLimit = 20;
        if (elements.tuningStatusMessage) {
            elements.tuningStatusMessage.textContent = 'Tryb Policyjny Aktywny: zablokowano do 20 km/h';
            elements.tuningStatusMessage.className = 'tuning-status-log error';
        }
        logToTerminal('[SYS] Tryb Policyjny AKTYWNY. Ograniczono prędkość do 20 km/h.', 'warn');
        
        if (!state.demoMode && state.connected) {
            try {
                const protocol = BLE_PROTOCOLS[state.scooterBrand] || BLE_PROTOCOLS.kukirin_g2_pro;
                const writeUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
                if (writeUuid) {
                    const encoder = new TextEncoder();
                    logToTerminal('[TX] Wysyłanie polecenia blokady prędkości (Police Mode)...', 'tx');
                    await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode("SPEED_LIMIT_20\nSPEED_LOCK\nLIMIT_20\n"));
                }
            } catch (err) {
                console.error('Failed to write police lock command:', err);
            }
        }
    } else {
        state.speedLimitUnlocked = true;
        const limits = BRAND_LIMITS[state.scooterBrand] || BRAND_LIMITS.kukirin_g2_pro;
        state.speedLimit = limits.unlocked.race;
        if (elements.tuningStatusMessage) {
            elements.tuningStatusMessage.textContent = `Tryb Policyjny Wyłączony: odblokowano do ${state.speedLimit} km/h`;
            elements.tuningStatusMessage.className = 'tuning-status-log success';
        }
        logToTerminal(`[SYS] Tryb Policyjny WYŁĄCZONY. Odblokowano pełną prędkość: ${state.speedLimit} km/h.`, 'info');
        
        if (!state.demoMode && state.connected) {
            try {
                const protocol = BLE_PROTOCOLS[state.scooterBrand] || BLE_PROTOCOLS.kukirin_g2_pro;
                const writeUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
                if (writeUuid) {
                    const encoder = new TextEncoder();
                    logToTerminal('[TX] Wysyłanie polecenia zdjęcia limitu prędkości...', 'tx');
                    await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode("SPEED_UNLIMITED\nSPEED_UNLIMIT\nSPEED_UNLOCK\nSPEED_LIMIT_OFF\nUNLIMIT\n"));
                }
            } catch (err) {
                console.error('Failed to write police unlock command:', err);
            }
        }
    }
    
    // In simulator mode, restrict speed slider max and reset current speed if exceeding new max
    const limits = state.speedLimitUnlocked ? BRAND_LIMITS[state.scooterBrand].unlocked : BRAND_LIMITS[state.scooterBrand].locked;
    const maxSpeed = enabled ? 20 : limits.race;
    if (elements.simSpeedSlider) {
        elements.simSpeedSlider.max = maxSpeed;
        if (parseFloat(elements.simSpeedSlider.value) > maxSpeed) {
            elements.simSpeedSlider.value = maxSpeed;
            state.speed = maxSpeed;
            elements.simSpeedVal.textContent = `${maxSpeed} km/h`;
        }
    }
    
    updateUI();
}

// --- Simulator Control Handlers ---
function handleSimSpeedChange(e) {
    if (state.locked) {
        // Locked: speed slider returns to 0
        elements.simSpeedSlider.value = 0;
        logToTerminal('[SYS] Hulajnoga jest zablokowana! Odblokuj ją, aby móc jechać.', 'warn');
        return;
    }
    
    const val = parseFloat(e.target.value);
    
    // Check speed limit restriction depending on mode and unlock status
    const currentLimits = state.speedLimitUnlocked ? BRAND_LIMITS[state.scooterBrand].unlocked : BRAND_LIMITS[state.scooterBrand].locked;
    let maxAllowedSpeed = currentLimits[state.mode];
    
    if (val > maxAllowedSpeed) {
        // Cap speed slider at max allowed speed
        state.speed = maxAllowedSpeed;
        elements.simSpeedSlider.value = maxAllowedSpeed;
        elements.simSpeedVal.textContent = `${maxAllowedSpeed} km/h (Limit trybu)`;
    } else {
        state.speed = val;
        elements.simSpeedVal.textContent = `${val} km/h`;
    }
    
    // Simulate real-time current (amps) and power (watts) based on throttle/speed load
    if (state.speed > 0) {
        state.current = 2.0 + (state.speed * 0.45); // e.g. 2A to 20A load
        state.power = Math.round(state.voltage * state.current);
    } else {
        state.current = 0.0;
        state.power = 0;
    }
    
    updateUI();
}

function handleSimBatteryChange(e) {
    const val = parseInt(e.target.value, 10);
    state.battery = val;
    elements.simBatteryVal.textContent = `${val} %`;
    
    // Voltage changes relative to battery status (e.g. full is 42V, empty is 30V)
    state.voltage = 30 + (val / 100) * 12;
    
    updateUI();
}

function handleSimTempChange(e) {
    const val = parseInt(e.target.value, 10);
    state.temperature = val;
    elements.simTempVal.textContent = `${val} °C`;
    updateUI();
}

// --- Simulated background telemetry ticks (simulating active rider) ---
let telemetryInterval = null;
function simulateTelemetry() {
    if (telemetryInterval) clearInterval(telemetryInterval);
    
    telemetryInterval = setInterval(() => {
        if (!state.connected || !state.demoMode) {
            clearInterval(telemetryInterval);
            return;
        }
        
        // If speed > 0, accumulate odometer and drain battery slightly
        if (state.speed > 0 && !state.locked) {
            // Odometer increases
            state.odometer += (state.speed / 3600) * 2; // scale speed to miles/km per second
            
            // Battery drains slightly
            const drainRate = (state.speed / 40) * 0.015;
            state.battery = Math.max(0, state.battery - drainRate);
            elements.simBatterySlider.value = Math.round(state.battery);
            elements.simBatteryVal.textContent = `${Math.round(state.battery)} %`;
            
            // Voltage drops slightly under load
            state.voltage = (30 + (state.battery / 100) * 12) - (state.current * 0.05);
            
            // Temp rises slightly under load, drops towards ambient (25C) when slow
            if (state.speed > 25) {
                state.temperature = Math.min(80, state.temperature + 0.05);
            } else {
                // cool down slowly
                state.temperature = Math.max(state.temperature - 0.02, 28);
            }
            elements.simTempSlider.value = Math.round(state.temperature);
            elements.simTempVal.textContent = `${Math.round(state.temperature)} °C`;
        } else {
            // Cool down slowly
            if (state.temperature > 28) {
                state.temperature = Math.max(state.temperature - 0.04, 28);
                elements.simTempSlider.value = Math.round(state.temperature);
                elements.simTempVal.textContent = `${Math.round(state.temperature)} °C`;
            }
        }
        
        updateUI();
    }, 1000);
}

// --- Initialize ---
document.addEventListener('DOMContentLoaded', init);
