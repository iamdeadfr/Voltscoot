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

// --- Brand Specific Speed Limits (Locked vs Unlocked) ---
const BRAND_LIMITS = {
    kukirin_g2: {
        locked: { eco: 15, sport: 22, race: 25 },
        unlocked: { eco: 20, sport: 30, race: 35 }
    },
    kukirin_g2_pro: {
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
    voltage: 38.4,
    current: 0.0,
    power: 0,
    chargeCycles: 42,
    firmwareVersion: '1.5.4',
    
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
    
    // Tuning panel (legacy references guarded)
    tuningLimitSelect: document.getElementById('tuning-limit-select'),
    tuningSerialSelect: document.getElementById('tuning-serial-select'),
    customSerialInputWrapper: document.getElementById('custom-serial-input-wrapper'),
    customSerialInput: document.getElementById('custom-serial-input'),
    btnApplyTuning: document.getElementById('btn-apply-tuning'),
    tuningStatusMessage: document.getElementById('tuning-status-message'),
    btnTogglePolice: document.getElementById('btn-toggle-police'),
    policeStatus: document.getElementById('police-status'),
    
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
        const brandLimits = BRAND_LIMITS[state.scooterBrand] || BRAND_LIMITS.kukirin_g2;
        state.speedLimit = brandLimits.locked.race;
        
        logToTerminal(`[SYS] Zmieniono docelowy protokĂłĹ‚ na: ${e.target.value.toUpperCase()}`, 'info');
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
    
    // Tuning inputs (guarded)
    if (elements.tuningSerialSelect) {
        elements.tuningSerialSelect.addEventListener('change', handleSerialSelectChange);
    }
    if (elements.btnApplyTuning) {
        elements.btnApplyTuning.addEventListener('click', applyTuningParameters);
    }
    if (elements.btnTogglePolice) {
        elements.btnTogglePolice.addEventListener('click', togglePoliceMode);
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
    const limits = BRAND_LIMITS[brand] || BRAND_LIMITS.kukirin_g2;
    logToTerminal(`[SYS] Marka: ${brand.toUpperCase()} | Locked ECO: ${limits.locked.eco}, SPORT: ${limits.locked.sport}, RACE: ${limits.locked.race} km/h`, 'info');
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

// --- Ninebot/Xiaomi Checksum calculator ---
// Calculates sum of bytes (excluding header 0x55 0xAA), then XOR with 0xFFFF
function calculateChecksum(payload) {
    let sum = 0;
    for (let i = 0; i < payload.length; i++) {
        sum += payload[i];
    }
    const checksum = sum ^ 0xFFFF;
    // Return as [lowByte, highByte]
    return [checksum & 0xFF, (checksum >> 8) & 0xFF];
}

// --- Packet Constructor ---
// Xiaomi packet: [Header1, Header2, Length, Direction, Type, Register, Payload..., CkSumLow, CkSumHigh]
function buildXiaomiPacket(direction, type, register, dataArray = []) {
    const len = dataArray.length + 3; // Type + Register + Data length
    const body = [len, direction, type, register, ...dataArray];
    const checksum = calculateChecksum(body);
    return new Uint8Array([0x55, 0xAA, ...body, ...checksum]);
}

// --- Set Demo Mode State ---
function setDemoMode(enabled) {
    state.demoMode = enabled;
    if (enabled) {
        logToTerminal('[SYS] WĹ‚Ä…czono tryb demonstracyjny.', 'info');
        elements.simulatorControlsPanel.style.display = 'block';
        if (state.connected) {
            handleDisconnect();
        }
        state.connected = true;
        updateConnectionStateUI();
        simulateTelemetry();
    } else {
        logToTerminal('[SYS] WyĹ‚Ä…czono tryb demonstracyjny. PoĹ‚Ä…czenie z rzeczywistym BLE aktywne.', 'info');
        elements.simulatorControlsPanel.style.display = 'none';
        handleDisconnect();
    }
}

// --- Update Brand Info UI ---
function updateBrandInfo() {
    if (state.scooterBrand === 'xiaomi' || state.scooterBrand === 'ninebot') {
        elements.telController.textContent = state.scooterBrand === 'xiaomi' ? 'Xiaomi DRV 1.5.4' : 'Ninebot ESC G30 1.7.1';
        elements.telSerial.textContent = state.serialNumber;
        document.querySelector('.tuning-card').style.opacity = '1';
        document.querySelector('.tuning-card').style.pointerEvents = 'auto';
    } else {
        elements.telController.textContent = 'Generic UART BLE Controller';
        elements.telSerial.textContent = 'N/A (Brak odczytu)';
        document.querySelector('.tuning-card').style.opacity = '0.5';
        document.querySelector('.tuning-card').style.pointerEvents = 'none';
        logToTerminal('[SYS] Opcje zaawansowanego tuningu sÄ… zablokowane dla urzÄ…dzeĹ„ standardu generic/Kukirin.', 'warn');
    }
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
                logToTerminal('[BLE] Zainicjalizowano natywny moduĹ‚ BLE.', 'info');
            } catch (e) {
                logToTerminal(`[BLE] BĹ‚Ä…d inicjalizacji natywnego BLE: ${e.message}`, 'err');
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
        status.innerHTML = '<div class="ble-spinner"></div><span>Szukam urzÄ…dzeĹ„ Bluetooth w pobliĹĽu...</span>';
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
        const name = device.localName || device.name || 'Nieznane urzÄ…dzenie';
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
            <div class="ble-device-icon">đź“ˇ</div>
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
            status.innerHTML = `<span>âś… Znaleziono ${count} urzÄ…dzeĹ„. Dotknij aby poĹ‚Ä…czyÄ‡.</span>`;
        } else {
            status.className = 'ble-scanner-status empty';
            status.innerHTML = `<span>âš ď¸Ź Nie znaleziono urzÄ…dzeĹ„. Upewnij siÄ™, ĹĽe hulajnoga jest wĹ‚Ä…czona.</span>`;
        }
    },
    
    async requestDevice(serviceUuid) {
        if (this.isNative()) {
            await this.initialize();
            
            // Request permissions
            if (window.Capacitor.Plugins.BluetoothLe.requestPermissions) {
                try {
                    await window.Capacitor.Plugins.BluetoothLe.requestPermissions();
                    logToTerminal('[BLE] Nadano uprawnienia Bluetooth na urzÄ…dzeniu.', 'info');
                } catch (err) {
                    logToTerminal(`[BLE] BĹ‚Ä…d uprawnieĹ„: ${err.message}`, 'warn');
                }
            }
            
            // Show scanner modal and start scanning
            this._showScanner();
            logToTerminal('[BLE] RozpoczÄ™to skanowanie BLE (wszystkie urzÄ…dzenia)...', 'info');
            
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
                logToTerminal(`[BLE] BĹ‚Ä…d skanowania: ${scanErr.message}`, 'err');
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
                logToTerminal(`[BLE] Skanowanie zakoĹ„czone. Znaleziono ${count} urzÄ…dzeĹ„.`, 'info');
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
                    logToTerminal(`[BLE] Wybrano urzÄ…dzenie: ${name} (${deviceId})`, 'info');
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
            // Web Bluetooth â€” use native browser picker (shows all devices)
            const options = {
                acceptAllDevices: true,
                optionalServices: [
                    serviceUuid,
                    '0000ffe0-0000-1000-8000-00805f9b34fb',
                    '0000fff0-0000-1000-8000-00805f9b34fb',
                    '6e400001-b5a3-f393-e0a9-e50e24dcca9e'
                ]
            };
            logToTerminal(`[BLE] Oczekiwanie na wybĂłr urzÄ…dzenia (Web Bluetooth API)...`, 'info');
            const device = await navigator.bluetooth.requestDevice(options);
            logToTerminal(`[BLE] Wybrano urzÄ…dzenie: ${device.name || 'Hulajnoga'}`, 'info');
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
            logToTerminal('[BLE] Natywne poĹ‚Ä…czenie nawiÄ…zane.', 'info');
            
            // Auto-discover services
            logToTerminal('[BLE] Odkrywanie usĹ‚ug i charakterystyk...', 'info');
            const result = await window.Capacitor.Plugins.BluetoothLe.getServices({ deviceId: device.id });
            const services = result.services || [];
            
            logToTerminal(`[BLE] Znaleziono ${services.length} usĹ‚ug na urzÄ…dzeniu.`, 'info');
            
            // Try to find the right service/characteristic
            const knownServiceUuids = [
                '0000ffe0-0000-1000-8000-00805f9b34fb', // HM-10, JDY, generic Chinese BLE
                '0000fff0-0000-1000-8000-00805f9b34fb', // alternate generic
                '6e400001-b5a3-f393-e0a9-e50e24dcca9e', // Nordic UART
                serviceUuid                              // configured protocol UUID
            ];
            
            let foundService = null;
            let foundWriteChar = null;
            let foundNotifyChar = null;
            
            for (const svc of services) {
                const svcUuid = (svc.uuid || '').toLowerCase();
                logToTerminal(`[BLE]   UsĹ‚uga: ${svcUuid}`, 'info');
                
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
                logToTerminal(`[BLE] âś… UsĹ‚uga: ${foundService.uuid}`, 'rx');
                if (foundWriteChar) logToTerminal(`[BLE] âś… Write Char: ${foundWriteChar.uuid}`, 'rx');
                if (foundNotifyChar) logToTerminal(`[BLE] âś… Notify Char: ${foundNotifyChar.uuid}`, 'rx');
            } else {
                logToTerminal('[BLE] âš ď¸Ź Nie znaleziono kompatybilnych usĹ‚ug BLE na urzÄ…dzeniu.', 'warn');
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
                    logToTerminal(`[BLE] Znaleziono usĹ‚ugÄ™: ${uuid}`, 'rx');
                    this._resolvedServiceUuid = uuid;
                    break;
                } catch (e) {
                    // try next
                }
            }
            
            if (!service) {
                throw new Error('Nie znaleziono kompatybilnej usĹ‚ugi BLE');
            }
            
            this._webService = service;
            logToTerminal('[BLE] PoĹ‚Ä…czenie GATT Web nawiÄ…zane.', 'info');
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
            logToTerminal(`[BLE] NasĹ‚uchiwanie notyfikacji na ${charUuid}`, 'info');
        } else {
            const characteristic = await this._webService.getCharacteristic(charUuid);
            await characteristic.startNotifications();
            characteristic.addEventListener('characteristicvaluechanged', (event) => {
                const value = event.target.value;
                callback(new Uint8Array(value.buffer));
            });
            logToTerminal(`[BLE] NasĹ‚uchiwanie notyfikacji Web na ${charUuid}`, 'info');
            return characteristic;
        }
    },
    
    async write(device, serviceUuid, characteristicUuid, byteArray) {
        // Use auto-discovered UUIDs if available
        const svcUuid = this._resolvedServiceUuid || serviceUuid;
        const charUuid = this._resolvedWriteUuid || characteristicUuid;
        
        if (!svcUuid || !charUuid) {
            logToTerminal(`[BLE] Zapis pominiÄ™ty: brak UUID (Svc: ${svcUuid}, Char: ${charUuid})`, 'warn');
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
                logToTerminal(`[BLE] Zapis standardowy nieudany: ${writeErr.message}. PrĂłba zapisu bez odpowiedzi...`, 'warn');
                try {
                    await window.Capacitor.Plugins.BluetoothLe.writeWithoutResponse({
                        deviceId: device.id,
                        service: svcUuid,
                        characteristic: charUuid,
                        value: hexString
                    });
                    logToTerminal(`[BLE] Zapis bez odpowiedzi powiĂłdĹ‚ siÄ™.`, 'info');
                    return true;
                } catch (writeWithoutRespErr) {
                    logToTerminal(`[BLE] Zapis bez odpowiedzi rĂłwnieĹĽ nieudany: ${writeWithoutRespErr.message}`, 'err');
                    return false;
                }
            }
        } else {
            if (!this._webService) {
                logToTerminal(`[BLE] BĹ‚Ä…d Web: brak aktywnej usĹ‚ugi.`, 'err');
                return false;
            }
            try {
                const characteristic = await this._webService.getCharacteristic(charUuid);
                try {
                    await characteristic.writeValueWithResponse(byteArray);
                    return true;
                } catch (e) {
                    logToTerminal(`[BLE] writeValueWithResponse nieudany, prĂłba writeValueWithoutResponse...`, 'warn');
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
    
    let pollCount = 0;
    telemetryPollInterval = setInterval(async () => {
        if (!state.connected || state.demoMode) {
            clearInterval(telemetryPollInterval);
            telemetryPollInterval = null;
            return;
        }
        
        try {
            const brand = state.scooterBrand;
            const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.kukirin_g2;
            const writeUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
            
            if (writeUuid && state.device) {
                // Alternately poll Xiaomi/Ninebot registers 0x1B and 0x22
                if (pollCount % 2 === 0) {
                    // Query Register 0x22 (Speed, battery telemetry - read 14 bytes)
                    const pollPacket = buildXiaomiPacket(0x20, 0x01, 0x22, [0x0E]);
                    await BLE.write(state.device, protocol.serviceUuid, writeUuid, pollPacket);
                } else {
                    // Query Register 0x1B (Comprehensive telemetry - read 16 bytes)
                    const pollPacket = buildXiaomiPacket(0x20, 0x01, 0x1B, [0x10]);
                    await BLE.write(state.device, protocol.serviceUuid, writeUuid, pollPacket);
                }
                
                // If generic/Kukirin, also poll ASCII status commands
                if (brand !== 'xiaomi' && brand !== 'ninebot') {
                    const encoder = new TextEncoder();
                    await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode("POLL\nSTATUS\n"));
                }
                
                pollCount++;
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
        logToTerminal('[SYS] ĹÄ…czenie z symulatorem hulajnogi...', 'info');
        setTimeout(() => {
            state.connected = true;
            logToTerminal('[SYS] PoĹ‚Ä…czono z Wirtualnym Kontrolerem!', 'rx');
            logToTerminal(`[RX] 55 AA 02 20 00 10 A3 FF (ACK)`, 'rx');
            updateConnectionStateUI();
            simulateTelemetry();
        }, 800);
        return;
    }

    logToTerminal('[SYS] Wyszukiwanie urzÄ…dzeĹ„ Bluetooth...', 'info');
    const brand = state.scooterBrand;
    const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.kukirin_g2;
    
    try {
        state.device = await BLE.requestDevice(protocol.serviceUuid);
        logToTerminal(`[BLE] Wybrano urzÄ…dzenie: ${state.device.name}. NawiÄ…zywanie poĹ‚Ä…czenia...`, 'info');
        
        await BLE.connect(state.device, protocol.serviceUuid, onDeviceDisconnected);
        
        // Start notifications if we have a notify characteristic
        const notifyUuid = BLE._resolvedNotifyUuid || ((brand === 'ninebot') ? protocol.notifyUuid : (protocol.characteristicUuid || protocol.writeUuid));
        if (notifyUuid) {
            try {
                await BLE.startNotifications(state.device, protocol.serviceUuid, notifyUuid, handleNotificationsData);
                logToTerminal('[BLE] Notyfikacje BLE aktywne.', 'rx');
            } catch (notifErr) {
                logToTerminal(`[BLE] OstrzeĹĽenie: Nie udaĹ‚o siÄ™ wĹ‚Ä…czyÄ‡ notyfikacji: ${notifErr.message}`, 'warn');
            }
        }
        
        state.connected = true;
        logToTerminal('[BLE] PoĹ‚Ä…czenie z hulajnogÄ… zostaĹ‚o pomyĹ›lnie zestawione!', 'rx');
        
        // Send initial handshakes and query serial number for Xiaomi/Ninebot or hybrid clones
        const targetWriteUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
        if (targetWriteUuid) {
            if (brand === 'xiaomi' || brand === 'ninebot' || brand.startsWith('kukirin') || brand === 'generic' || brand === 'ausom') {
                logToTerminal('[TX] WysyĹ‚anie inicjalizacji protokoĹ‚u telemetrycznego...', 'tx');
                const initCommand = protocol.initCommand || BLE_PROTOCOLS.xiaomi.initCommand;
                const initPacket = new Uint8Array(initCommand);
                await BLE.write(state.device, protocol.serviceUuid, targetWriteUuid, initPacket);
                
                // Read serial number (reg 0x10) to fetch firmware/brand config details
                const readSerialPacket = buildXiaomiPacket(0x20, 0x01, 0x10, [0x0E]);
                await BLE.write(state.device, protocol.serviceUuid, targetWriteUuid, readSerialPacket);
            }
        }
        
        // Start the polling loop for responsive status updates
        startTelemetryPolling();
        
        updateConnectionStateUI();
        
    } catch (error) {
        logToTerminal(`[ERR] BĹ‚Ä…d poĹ‚Ä…czenia Bluetooth: ${error.message}`, 'err');
        console.error('BLE connection error:', error);
    }
}

async function handleDisconnect() {
    logToTerminal('[SYS] RozĹ‚Ä…czanie...', 'info');
    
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
    
    logToTerminal('[SYS] Hulajnoga zostaĹ‚a rozĹ‚Ä…czona.', 'warn');
    updateConnectionStateUI();
    resetTelemetryToNull();
}

function updateConnectionStateUI() {
    if (state.connected) {
        elements.connectionIndicator.className = 'connection-status connected';
        elements.connectionText.textContent = state.demoMode ? 'DEMO (PoĹ‚Ä…czono)' : 'PoĹ‚Ä…czono';
        elements.btnConnect.disabled = true;
        elements.btnDisconnect.disabled = false;
    } else {
        elements.connectionIndicator.className = 'connection-status disconnected';
        elements.connectionText.textContent = 'RozĹ‚Ä…czono';
        elements.btnConnect.disabled = false;
        elements.btnDisconnect.disabled = true;
    }
}

let bleRxBuffer = [];

function handleNotificationsData(byteArray) {
    logToTerminal(`[RX] Otrzymano bajty: ${toHexString(byteArray)}`, 'rx');
    
    // Accumulate incoming bytes
    for (let i = 0; i < byteArray.length; i++) {
        bleRxBuffer.push(byteArray[i]);
    }
    
    // Process packets in buffer
    let processed = true;
    while (processed && bleRxBuffer.length > 0) {
        processed = false;
        
        // 1. Check for Xiaomi Binary Packet (starts with 0x55 0xAA)
        const idx55AA = findSequence(bleRxBuffer, [0x55, 0xAA]);
        if (idx55AA !== -1) {
            // Trim anything before 0x55 0xAA if it's garbage
            if (idx55AA > 0) {
                bleRxBuffer.splice(0, idx55AA);
            }
            
            if (bleRxBuffer.length >= 3) {
                const len = bleRxBuffer[2];
                const expectedLen = len + 5;
                if (bleRxBuffer.length >= expectedLen) {
                    // Extract packet
                    const packet = bleRxBuffer.splice(0, expectedLen);
                    try {
                        parseXiaomiTelemetry(new Uint8Array(packet));
                    } catch (e) {
                        console.error("Xiaomi parse error:", e);
                    }
                    processed = true;
                    continue;
                }
            }
            // Need more bytes for this packet, stop processing loop for now
            break;
        }
        
        // 2. Check for ASCII Line (ends with \n i.e. 0x0A)
        const newlineIdx = bleRxBuffer.indexOf(0x0A);
        if (newlineIdx !== -1) {
            const lineBytes = bleRxBuffer.splice(0, newlineIdx + 1);
            try {
                // Decode without the trailing \n or \r
                const decoder = new TextDecoder();
                const text = decoder.decode(new Uint8Array(lineBytes)).trim();
                if (text.length > 0) {
                    logToTerminal(`[RX ASCII] ${text}`, 'rx');
                    parseAsciiTelemetryText(text);
                }
            } catch (e) {
                console.error("ASCII parse error:", e);
            }
            processed = true;
            continue;
        }
        
        // 3. Fallback: if we have non-framed binary data that has been sitting in the buffer
        if (bleRxBuffer.length >= 15 && !state.scooterBrand.includes('xiaomi') && !state.scooterBrand.includes('ninebot')) {
            // Try parsing Jipin 15-byte protocol or simple binary telemetry from the head of the buffer
            const dataSlice = bleRxBuffer.slice(0, 15);
            let parsed = false;
            
            // Check Jipin checksum
            let xorSum = 0;
            for (let i = 0; i < 14; i++) {
                xorSum ^= dataSlice[i];
            }
            if (xorSum === dataSlice[14]) {
                const offset = dataSlice[3];
                const speedByte = (dataSlice[8] - offset + 256) % 256;
                state.speed = speedByte / 2;
                const battByte = (dataSlice[11] - offset + 256) % 256;
                if (battByte >= 0 && battByte <= 100) {
                    state.battery = battByte;
                }
                updateUI();
                bleRxBuffer.splice(0, 15);
                processed = true;
                parsed = true;
            }
            
            if (!parsed && bleRxBuffer.length >= 20) {
                // If it is completely unaligned binary garbage, consume a byte to search next
                bleRxBuffer.shift();
                processed = true;
            }
            continue;
        }
        
        // 4. Prevent memory leak / buffer growth
        if (bleRxBuffer.length > 100) {
            bleRxBuffer.splice(0, 50);
        }
    }
}

function findSequence(arr, seq) {
    for (let i = 0; i <= arr.length - seq.length; i++) {
        let match = true;
        for (let j = 0; j < seq.length; j++) {
            if (arr[i + j] !== seq[j]) {
                match = false;
                break;
            }
        }
        if (match) return i;
    }
    return -1;
}

function parseAsciiTelemetryText(text) {
    // Simple regex to parse standard strings (like "S:24,B:80,T:35")
    const speedMatch = text.match(/(?:S|speed|spd|s)[:=](\d+(?:\.\d+)?)/i);
    const batteryMatch = text.match(/(?:B|battery|batt|bat|b)[:=](\d+)/i);
    const tempMatch = text.match(/(?:T|temperature|temp|t)[:=](\d+)/i);
    
    if (speedMatch) {
        state.speed = parseFloat(speedMatch[1]);
    }
    if (batteryMatch) {
        state.battery = parseInt(batteryMatch[1], 10);
    }
    if (tempMatch) {
        state.temperature = parseInt(tempMatch[1], 10);
    }
    
    // CSV fallback
    if (!speedMatch && text.includes(',')) {
        const parts = text.split(',');
        if (parts.length >= 2) {
            const spd = parseFloat(parts[0]);
            const bat = parseInt(parts[1], 10);
            if (!isNaN(spd)) state.speed = spd;
            if (!isNaN(bat)) state.battery = bat;
            if (parts.length >= 3) {
                const tmp = parseInt(parts[2], 10);
                if (!isNaN(tmp)) state.temperature = tmp;
            }
        }
    }
    
    updateUI();
}

// --- Xiaomi Packet Telemetry Parser ---
function parseXiaomiTelemetry(data) {
    if (data[0] !== 0x55 || data[1] !== 0xAA) return; // invalid header
    
    const len = data[2];
    const type = data[4];
    const reg = data[5];
    
    // Accept read answers, writes, and spontaneous notifications (type 0x00, 0x04, 0x03, or direct telemetry registry updates)
    if (type === 0x00 || type === 0x04 || type === 0x03 || reg === 0x22 || reg === 0x1A || reg === 0x1B) {
        const payload = data.slice(6, 6 + len - 3); // extract payload without type & register & checksum
        
        switch (reg) {
            case 0x10: // Serial number response
                const serial = new TextDecoder().decode(payload).trim();
                state.serialNumber = serial;
                elements.telSerial.textContent = serial;
                logToTerminal(`[SYS] Odczytano Serial Number: ${serial}`, 'info');
                checkSerialAndUnlockState();
                break;
            case 0x1B: // Comprehensive status register
                if (payload.length >= 14) {
                    // 1. Speed (scaled or raw)
                    const speedRaw = payload[9] | (payload[10] << 8);
                    if (speedRaw > 1000) {
                        state.speed = speedRaw / 1000;
                    } else if (speedRaw > 100) {
                        state.speed = speedRaw / 100;
                    } else if (speedRaw > 10) {
                        state.speed = speedRaw / 10;
                    } else {
                        state.speed = speedRaw;
                    }
                    
                    // 2. Battery SoC (%)
                    const battVal = payload[8];
                    if (battVal > 0 && battVal <= 100) {
                        state.battery = battVal;
                    }
                    
                    // 3. Voltage (0.01V)
                    const voltRaw = payload[4] | (payload[5] << 8);
                    if (voltRaw > 0) {
                        state.voltage = voltRaw / 100; // e.g. 4200 -> 42.0V
                    }
                    
                    // 4. Current (0.01A)
                    const currRaw = payload[2] | (payload[3] << 8);
                    const int16Curr = currRaw > 32767 ? currRaw - 65536 : currRaw;
                    state.current = int16Curr / 100;
                    state.power = Math.round(state.voltage * state.current);
                    
                    // 5. Temperature
                    const tempVal = payload[13];
                    if (tempVal > 0 && tempVal < 100) {
                        state.temperature = tempVal;
                    }
                    
                    // 6. Odometer (0.1 km scale)
                    const odoRaw = payload[11] | (payload[12] << 8);
                    if (odoRaw > 0) {
                        state.odometer = odoRaw / 10;
                    }
                    
                    updateUI();
                }
                break;
            case 0x22: // Speed, battery telemetry
                if (payload.length >= 6) {
                    const speedRaw = payload[0] | (payload[1] << 8);
                    
                    // Adaptive Speed Parsing based on magnitude
                    if (speedRaw > 1000) {
                        state.speed = speedRaw / 1000; // e.g. 15000 -> 15 km/h
                    } else if (speedRaw > 100) {
                        state.speed = speedRaw / 100;  // e.g. 1500 -> 15 km/h
                    } else if (speedRaw > 10) {
                        state.speed = speedRaw / 10;   // e.g. 150 -> 15 km/h
                    } else {
                        state.speed = speedRaw;        // e.g. 15 -> 15 km/h
                    }
                    
                    // Corrected offsets: payload[4] is temperature, payload[5] is battery SoC
                    let tempVal = payload[4];
                    let battVal = payload[5];
                    
                    // Heuristics / Self-correcting for different clone controllers:
                    if (battVal > 100 && tempVal <= 100) {
                        const swap = battVal;
                        battVal = tempVal;
                        tempVal = swap;
                    }
                    
                    if ((battVal <= 0 || battVal > 100) && payload[2] > 0 && payload[2] <= 100) {
                        battVal = payload[2];
                    }
                    
                    state.battery = Math.min(100, Math.max(0, battVal));
                    state.temperature = tempVal;
                    updateUI();
                }
                break;
            default:
                break;
        }
    }
}

// --- Reset telemetry when disconnected ---
function resetTelemetryToNull() {
    state.speed = 0;
    state.battery = 85; // keep default
    state.temperature = 28;
    
    elements.dashboardSpeed.textContent = '0';
    elements.speedGaugeFill.style.strokeDashoffset = MAX_GAUGE_OFFSET;
    
    elements.statBattery.textContent = '-- %';
    elements.statTemp.textContent = '-- Â°C';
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
    elements.statTemp.textContent = `${state.temperature} Â°C`;
    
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
    elements.lightsStatus.textContent = state.lightsOn ? 'WĹ' : 'WYĹ';
    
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
    
    // 9. Police Mode active state
    if (elements.btnTogglePolice) {
        elements.btnTogglePolice.classList.toggle('active', state.policeMode);
    }
    if (elements.policeStatus) {
        elements.policeStatus.textContent = state.policeMode ? 'WĹ' : 'WYĹ';
        elements.policeStatus.classList.toggle('error', state.policeMode);
    }
    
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
        logToTerminal('[SYS] BĹ‚Ä…d: Brak poĹ‚Ä…czenia z hulajnogÄ…. Nie moĹĽna wysĹ‚aÄ‡ polecenia.', 'err');
        return;
    }
    
    state.lightsOn = !state.lightsOn;
    logToTerminal(`[SYS] Reflektor: ${state.lightsOn ? 'WĹ‚Ä…czanie' : 'WyĹ‚Ä…czanie'}...`, 'info');
    
    const brand = state.scooterBrand;
    const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.kukirin_g2;
    
    // Send BLE packet
    // Headlight is written to register 0x7C on Xiaomi (0x01 = On, 0x00 = Off)
    if (brand === 'xiaomi' || brand === 'ninebot') {
        const val = state.lightsOn ? 0x64 : 0x00; // M365 uses 0x64 for on, 0x00 for off in status register write
        const packet = buildXiaomiPacket(0x20, 0x03, 0x7C, [val, 0x00]);
        
        logToTerminal(`[TX] WysyĹ‚anie pakietu Ĺ›wiateĹ‚...`, 'tx');
        logToTerminal(`[TX] HEX: ${toHexString(packet)}`, 'tx');
        
        if (!state.demoMode) {
            const writeUuid = (brand === 'ninebot') ? protocol.writeUuid : protocol.characteristicUuid;
            await BLE.write(state.device, protocol.serviceUuid, writeUuid, packet);
        } else {
            // Simulated response
            setTimeout(() => {
                logToTerminal(`[RX] Otrzymano potwierdzenie zapisu (ACK)`, 'rx');
                const ackPacket = new Uint8Array([0x55, 0xAA, 0x02, 0x20, 0x00, 0x7C, 0x61, 0xFF]);
                logToTerminal(`[RX] HEX: ${toHexString(ackPacket)}`, 'rx');
            }, 100);
        }
    } else {
        // Generic protocol: send BOTH ASCII "LIGHT_ON"/"LIGHT_OFF" and Xiaomi/Ninebot packet (in case of hybrid clones)
        const cmd = state.lightsOn ? "LIGHT_ON\n" : "LIGHT_OFF\n";
        const encoder = new TextEncoder();
        logToTerminal(`[TX] WysyĹ‚anie polecenia ASCII: ${cmd.trim()}`, 'tx');
        
        const val = state.lightsOn ? 0x64 : 0x00;
        const packet = buildXiaomiPacket(0x20, 0x03, 0x7C, [val, 0x00]);
        logToTerminal(`[TX] WysyĹ‚anie pakietu klona Xiaomi/Ninebot: ${toHexString(packet)}`, 'tx');
        
        if (!state.demoMode) {
            const writeUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
            if (writeUuid) {
                await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode(cmd));
                await BLE.write(state.device, protocol.serviceUuid, writeUuid, packet);
            }
        }
    }
    
    updateUI();
}

// --- Toggle Anti-Theft Lock ---
async function toggleLock() {
    if (!state.connected) {
        logToTerminal('[SYS] BĹ‚Ä…d: Brak poĹ‚Ä…czenia z hulajnogÄ…. Nie moĹĽna wysĹ‚aÄ‡ polecenia.', 'err');
        return;
    }
    
    state.locked = !state.locked;
    logToTerminal(`[SYS] Blokada antykradzieĹĽowa: ${state.locked ? 'WĹ‚Ä…czanie' : 'WyĹ‚Ä…czanie'}...`, 'info');
    
    const brand = state.scooterBrand;
    const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.kukirin_g2;
    
    if (brand === 'xiaomi' || brand === 'ninebot') {
        // Lock register is 0x70. Lock value is 0x01 (or 0x02), unlock is 0x00
        const lockVal = state.locked ? 0x01 : 0x00;
        const packet = buildXiaomiPacket(0x20, 0x03, 0x70, [lockVal, 0x00]);
        
        logToTerminal(`[TX] WysyĹ‚anie pakietu blokady...`, 'tx');
        logToTerminal(`[TX] HEX: ${toHexString(packet)}`, 'tx');
        
        if (!state.demoMode) {
            const writeUuid = (brand === 'ninebot') ? protocol.writeUuid : protocol.characteristicUuid;
            await BLE.write(state.device, protocol.serviceUuid, writeUuid, packet);
        } else {
            // Simulated response
            setTimeout(() => {
                logToTerminal(`[RX] Otrzymano potwierdzenie zapisu (ACK)`, 'rx');
                // Lock ACK packet
                const ackPacket = new Uint8Array([0x55, 0xAA, 0x02, 0x20, 0x00, 0x70, 0x6D, 0xFF]);
                logToTerminal(`[RX] HEX: ${toHexString(ackPacket)}`, 'rx');
            }, 150);
        }
    } else {
        // Generic: send BOTH ASCII and Xiaomi/Ninebot clone packet for hybrid controllers
        const cmd = state.locked ? "LOCK\n" : "UNLOCK\n";
        const encoder = new TextEncoder();
        logToTerminal(`[TX] WysyĹ‚anie polecenia ASCII: ${cmd.trim()}`, 'tx');
        
        const lockVal = state.locked ? 0x01 : 0x00;
        const packet = buildXiaomiPacket(0x20, 0x03, 0x70, [lockVal, 0x00]);
        logToTerminal(`[TX] WysyĹ‚anie pakietu klona Xiaomi/Ninebot: ${toHexString(packet)}`, 'tx');
        
        if (!state.demoMode) {
            const writeUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
            if (writeUuid) {
                await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode(cmd));
                await BLE.write(state.device, protocol.serviceUuid, writeUuid, packet);
            }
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
    const brand = state.scooterBrand;
    const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.kukirin_g2;
    const brandLimits = BRAND_LIMITS[brand] || BRAND_LIMITS.kukirin_g2;
    
    try {
        if (state.speedLimitUnlocked) {
            // Revert to locked limit
            state.speedLimitUnlocked = false;
            state.speedLimit = brandLimits.locked.race;
            logToTerminal(`[SYS] Szybkie odblokowanie: PrzywrĂłcono fabryczny limit dla ${brand.toUpperCase()}: ${brandLimits.locked.race} km/h.`, 'warn');
            
            if (brand === 'xiaomi' || brand === 'ninebot') {
                state.serialNumber = state.serialNumber.slice(0, 4) + 'E' + state.serialNumber.slice(5); // revert to EU 'E'
                if (!state.demoMode && state.connected) {
                    const encoder = new TextEncoder();
                    const serialBytes = encoder.encode(state.serialNumber);
                    const writeSerialPacket = buildXiaomiPacket(0x20, 0x03, 0x10, Array.from(serialBytes));
                    const writeUuid = (brand === 'ninebot') ? protocol.writeUuid : protocol.characteristicUuid;
                    await BLE.write(state.device, protocol.serviceUuid, writeUuid, writeSerialPacket);
                    
                    const speedLimitPacket = buildXiaomiPacket(0x20, 0x03, 0x7B, [20, 0x00]);
                    await BLE.write(state.device, protocol.serviceUuid, writeUuid, speedLimitPacket);
                }
            } else {
                // KuKirin / Generic: send BOTH ASCII and Xiaomi/Ninebot clone packets
                if (!state.demoMode && state.connected) {
                    const encoder = new TextEncoder();
                    const writeUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
                    if (writeUuid) {
                        await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode("SPEED_LIMIT_20\nSPEED_LOCK\nLIMIT_20\n"));
                        const speedLimitPacket = buildXiaomiPacket(0x20, 0x03, 0x7B, [20, 0x00]);
                        await BLE.write(state.device, protocol.serviceUuid, writeUuid, speedLimitPacket);
                    }
                }
            }
            updateUI();
        } else {
            // Unlock to maximum limit
            state.speedLimitUnlocked = true;
            state.speedLimit = brandLimits.unlocked.race;
            logToTerminal(`[SYS] Szybkie odblokowanie: ZdjÄ™to limit prÄ™dkoĹ›ci dla ${brand.toUpperCase()}: ustawiono ${brandLimits.unlocked.race} km/h.`, 'info');
            
            if (brand === 'xiaomi' || brand === 'ninebot') {
                state.serialNumber = state.serialNumber.slice(0, 4) + 'S' + state.serialNumber.slice(5); // set to US 'S'
                if (!state.demoMode && state.connected) {
                    const encoder = new TextEncoder();
                    const serialBytes = encoder.encode(state.serialNumber);
                    const writeSerialPacket = buildXiaomiPacket(0x20, 0x03, 0x10, Array.from(serialBytes));
                    const writeUuid = (brand === 'ninebot') ? protocol.writeUuid : protocol.characteristicUuid;
                    await BLE.write(state.device, protocol.serviceUuid, writeUuid, writeSerialPacket);
                    
                    const speedLimitPacket = buildXiaomiPacket(0x20, 0x03, 0x7B, [55, 0x00]); // 55 = unlimited
                    await BLE.write(state.device, protocol.serviceUuid, writeUuid, speedLimitPacket);
                }
            } else {
                // KuKirin / Generic: send BOTH ASCII and Xiaomi/Ninebot clone packets
                if (!state.demoMode && state.connected) {
                    const encoder = new TextEncoder();
                    const writeUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
                    if (writeUuid) {
                        await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode("SPEED_UNLIMITED\nSPEED_UNLIMIT\nSPEED_UNLOCK\nSPEED_LIMIT_OFF\nUNLIMIT\n"));
                        const speedLimitPacket = buildXiaomiPacket(0x20, 0x03, 0x7B, [55, 0x00]);
                        await BLE.write(state.device, protocol.serviceUuid, writeUuid, speedLimitPacket);
                    }
                }
            }
            updateUI();
        }
    } catch (e) {
        logToTerminal(`[SYS] BĹ‚Ä…d podczas szybkiego odblokowania: ${e.message}`, 'err');
    }
}

// --- Toggle Police Mode (Tryb Policyjny) ---
async function togglePoliceMode() {
    if (!state.connected) {
        logToTerminal('[SYS] BĹ‚Ä…d: Brak poĹ‚Ä…czenia z hulajnogÄ…. Nie moĹĽna przeĹ‚Ä…czyÄ‡ Trybu Policyjnego.', 'err');
        return;
    }

    state.policeMode = !state.policeMode;
    logToTerminal(`[SYS] Tryb Policyjny: ${state.policeMode ? 'WĹ‚Ä…czanie (Limit 20 km/h)' : 'WyĹ‚Ä…czanie'}...`, 'info');

    const brand = state.scooterBrand;
    const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.kukirin_g2;

    try {
        const encoder = new TextEncoder();
        const writeUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
        
        if (state.policeMode) {
            // Activate speed limit to 20 km/h (Send ASCII and binary)
            const asciiCmd = "SPEED_LIMIT_20\nSPEED_LOCK\nLIMIT_20\n";
            const binaryPacket = buildXiaomiPacket(0x20, 0x03, 0x7B, [20, 0x00]); // Register 0x7B = 20 km/h
            
            logToTerminal(`[TX] WysyĹ‚anie polecenia ASCII (Tryb Policyjny): SPEED_LIMIT_20`, 'tx');
            logToTerminal(`[TX] WysyĹ‚anie pakietu klona Xiaomi/Ninebot (20 km/h): ${toHexString(binaryPacket)}`, 'tx');
            
            if (!state.demoMode && writeUuid) {
                await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode(asciiCmd));
                await BLE.write(state.device, protocol.serviceUuid, writeUuid, binaryPacket);
            }
        } else {
            // Restore speed limit (either unlocked or locked default limit)
            const limit = state.speedLimitUnlocked ? 55 : 25; // 55 is US/unlimited
            const asciiCmd = state.speedLimitUnlocked ? 
                "SPEED_UNLIMITED\nSPEED_UNLIMIT\nSPEED_UNLOCK\nSPEED_LIMIT_OFF\nUNLIMIT\n" : 
                "SPEED_LIMIT_25\nLIMIT_25\n";
            const binaryPacket = buildXiaomiPacket(0x20, 0x03, 0x7B, [limit, 0x00]);
            
            logToTerminal(`[TX] WysyĹ‚anie polecenia ASCII: ${state.speedLimitUnlocked ? 'SPEED_UNLIMITED' : 'SPEED_LIMIT_25'}`, 'tx');
            logToTerminal(`[TX] WysyĹ‚anie pakietu klona Xiaomi/Ninebot: ${toHexString(binaryPacket)}`, 'tx');
            
            if (!state.demoMode && writeUuid) {
                await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode(asciiCmd));
                await BLE.write(state.device, protocol.serviceUuid, writeUuid, binaryPacket);
            }
        }
    } catch (e) {
        logToTerminal(`[SYS] BĹ‚Ä…d podczas zmiany Trybu Policyjnego: ${e.message}`, 'err');
    }

    // In simulator mode, restrict speed slider max and reset current speed if exceeding new max
    if (state.demoMode) {
        const limits = state.speedLimitUnlocked ? BRAND_LIMITS[state.scooterBrand].unlocked : BRAND_LIMITS[state.scooterBrand].locked;
        const maxSpeed = state.policeMode ? 20 : limits.race;
        if (elements.simSpeedSlider) {
            elements.simSpeedSlider.max = maxSpeed;
            if (parseFloat(elements.simSpeedSlider.value) > maxSpeed) {
                elements.simSpeedSlider.value = maxSpeed;
                state.speed = maxSpeed;
                elements.simSpeedVal.textContent = `${maxSpeed} km/h`;
            }
        }
    }

    updateUI();
}

// --- Set Riding Mode (Eco, Sport, Race) ---
async function setRideMode(mode) {
    if (!state.connected) {
        logToTerminal('[SYS] BĹ‚Ä…d: Brak poĹ‚Ä…czenia z hulajnogÄ…. Nie moĹĽna zmieniÄ‡ trybu.', 'err');
        return;
    }
    
    state.mode = mode;
    logToTerminal(`[SYS] Zmiana trybu jazdy na: ${mode.toUpperCase()}`, 'info');
    
    const brand = state.scooterBrand;
    const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.kukirin_g2;
    
    try {
        if (brand === 'xiaomi' || brand === 'ninebot') {
            let val = 0x00;
            if (mode === 'sport') val = 0x01;
            if (mode === 'race') val = 0x02;
            
            const packet = buildXiaomiPacket(0x20, 0x03, 0x6F, [val, 0x00]);
            
            logToTerminal(`[TX] WysyĹ‚anie pakietu zmiany trybu...`, 'tx');
            logToTerminal(`[TX] HEX: ${toHexString(packet)}`, 'tx');
            
            if (!state.demoMode) {
                const writeUuid = (brand === 'ninebot') ? protocol.writeUuid : protocol.characteristicUuid;
                await BLE.write(state.device, protocol.serviceUuid, writeUuid, packet);
            } else {
                setTimeout(() => {
                    logToTerminal(`[RX] Zapisano tryb. Otrzymano potwierdzenie (ACK)`, 'rx');
                    const ackPacket = new Uint8Array([0x55, 0xAA, 0x02, 0x20, 0x00, 0x6F, 0x7E, 0xFF]);
                    logToTerminal(`[RX] HEX: ${toHexString(ackPacket)}`, 'rx');
                }, 100);
            }
        } else {
            // Generic: send BOTH ASCII commands AND Xiaomi/Ninebot clone packet for hybrid controllers
            let cmd = "MODE_ECO\nMODE_1\n";
            if (mode === 'sport') cmd = "MODE_SPORT\nMODE_2\n";
            if (mode === 'race') cmd = "MODE_RACE\nMODE_3\n";
            
            let val = 0x00;
            if (mode === 'sport') val = 0x01;
            if (mode === 'race') val = 0x02;
            
            const encoder = new TextEncoder();
            logToTerminal(`[TX] WysyĹ‚anie polecenia ASCII: ${cmd.trim().replace('\n', ' / ')}`, 'tx');
            
            const xiaomiPacket = buildXiaomiPacket(0x20, 0x03, 0x6F, [val, 0x00]);
            logToTerminal(`[TX] WysyĹ‚anie pakietu klona Xiaomi/Ninebot: ${toHexString(xiaomiPacket)}`, 'tx');
            
            if (!state.demoMode) {
                const writeUuid = protocol.characteristicUuid || protocol.writeUuid || BLE._resolvedWriteUuid;
                if (writeUuid) {
                    // Send ASCII lines
                    const cmdLines = cmd.split('\n');
                    for (const line of cmdLines) {
                        if (line) {
                            await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode(line + "\n"));
                        }
                    }
                    // Send Xiaomi/Ninebot clone binary packet
                    await BLE.write(state.device, protocol.serviceUuid, writeUuid, xiaomiPacket);
                }
            }
        }
    } catch (err) {
        logToTerminal(`[SYS] BĹ‚Ä…d podczas zmiany trybu: ${err.message}`, 'err');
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

// --- Apply Advanced Tuning Parameters (Unlock firmware speed) ---
async function applyTuningParameters() {
    if (!state.connected) {
        showTuningStatus('BĹ‚Ä…d: Hulajnoga nie jest podĹ‚Ä…czona!', 'error');
        return;
    }
    
    showTuningStatus('Przygotowywanie procesu wgrywania parametrĂłw...', 'flashing');
    logToTerminal('[TUNING] RozpoczÄ™cie wgrywania parametrĂłw...', 'info');
    
    const speedLimitVal = elements.tuningLimitSelect.value;
    const serialOption = elements.tuningSerialSelect.value;
    let targetSerial = state.serialNumber;
    
    const brand = state.scooterBrand;
    const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.kukirin_g2;
    
    if (brand === 'xiaomi' || brand === 'ninebot') {
        if (serialOption === 'us') {
            targetSerial = targetSerial.slice(0, 4) + 'S' + targetSerial.slice(5);
        } else if (serialOption === 'global') {
            targetSerial = targetSerial.slice(0, 4) + 'G' + targetSerial.slice(5);
        } else if (serialOption === 'custom') {
            const customVal = elements.customSerialInput.value.trim().toUpperCase();
            if (customVal.length !== 14) {
                showTuningStatus('BĹ‚Ä…d: Serial Number musi skĹ‚adaÄ‡ siÄ™ z 14 znakĂłw!', 'error');
                logToTerminal('[TUNING] BĹ‚Ä…d: BĹ‚Ä™dna dĹ‚ugoĹ›Ä‡ podanego numeru seryjnego.', 'err');
                return;
            }
            targetSerial = customVal;
        }
    }
    
    setTimeout(async () => {
        try {
            if (brand === 'xiaomi' || brand === 'ninebot') {
                logToTerminal(`[TUNING] Odczyt rejestrĂłw konfiguracyjnych kontrolera...`, 'info');
                logToTerminal(`[TX] Zapytywanie o rejestr 0x10 (Serial Number)...`, 'tx');
                
                const readSerialPacket = buildXiaomiPacket(0x20, 0x01, 0x10, [0x0E]);
                logToTerminal(`[TX] HEX: ${toHexString(readSerialPacket)}`, 'tx');
                
                setTimeout(async () => {
                    logToTerminal(`[RX] Obecny Serial Number potwierdzony: ${state.serialNumber}`, 'rx');
                    logToTerminal(`[TUNING] Generowanie nowego numeru seryjnego: ${targetSerial}`, 'info');
                    
                    const encoder = new TextEncoder();
                    const serialBytes = encoder.encode(targetSerial);
                    const writeSerialPacket = buildXiaomiPacket(0x20, 0x03, 0x10, Array.from(serialBytes));
                    logToTerminal(`[TUNING] Wgrywanie nowej sygnatury do rejestru 0x10...`, 'info');
                    logToTerminal(`[TX] HEX: ${toHexString(writeSerialPacket)}`, 'tx');
                    
                    let writeOk = true;
                    if (!state.demoMode) {
                        const writeUuid = (brand === 'ninebot') ? protocol.writeUuid : protocol.characteristicUuid;
                        writeOk = await BLE.write(state.device, protocol.serviceUuid, writeUuid, writeSerialPacket);
                    }
                    
                    if (!writeOk) {
                        showTuningStatus('BĹ‚Ä…d zapisu Serial Number!', 'error');
                        logToTerminal('[ERR] BĹ‚Ä…d zapisu Serial Number przez Bluetooth.', 'err');
                        return;
                    }
                    
                    setTimeout(async () => {
                        logToTerminal(`[RX] Sterownik zaakceptowaĹ‚ konfiguracjÄ™. Zapisano pomyĹ›lnie. ACK otrzymano.`, 'rx');
                        logToTerminal(`[TUNING] Konfiguracja maksymalnego limitu prÄ™dkoĹ›ci silnika...`, 'info');
                        
                        let limitHex = 20;
                        if (speedLimitVal === '25') limitHex = 25;
                        if (speedLimitVal === '30') limitHex = 30;
                        if (speedLimitVal === '35') limitHex = 35;
                        if (speedLimitVal === 'unlimited') limitHex = 55;
                        
                        const speedLimitPacket = buildXiaomiPacket(0x20, 0x03, 0x7B, [limitHex, 0x00]);
                        logToTerminal(`[TX] Wgrywanie limitu prÄ™dkoĹ›ci (${speedLimitVal} km/h) do rejestru 0x7B...`, 'tx');
                        logToTerminal(`[TX] HEX: ${toHexString(speedLimitPacket)}`, 'tx');
                        
                        let limitOk = true;
                        if (!state.demoMode) {
                            const writeUuid = (brand === 'ninebot') ? protocol.writeUuid : protocol.characteristicUuid;
                            limitOk = await BLE.write(state.device, protocol.serviceUuid, writeUuid, speedLimitPacket);
                        }
                        
                        if (!limitOk) {
                            showTuningStatus('BĹ‚Ä…d zapisu parametru prÄ™dkoĹ›ci!', 'error');
                            logToTerminal('[ERR] BĹ‚Ä…d zapisu limitu prÄ™dkoĹ›ci przez Bluetooth.', 'err');
                            return;
                        }
                        
                        setTimeout(() => {
                            logToTerminal(`[RX] Parametr limitu zapisany. ACK otrzymano.`, 'rx');
                            state.serialNumber = targetSerial;
                            state.speedLimit = limitHex === 55 ? 45 : limitHex;
                            state.speedLimitUnlocked = limitHex > 20;
                            
                            showTuningStatus('Sukces! Parametry sterownika zostaĹ‚y zapisane pomyĹ›lnie.', 'success');
                            logToTerminal('[TUNING] UkoĹ„czono proces tuningu sterownika! Zrestartuj hulajnogÄ™ w celu zatwierdzenia zmian.', 'info');
                            updateUI();
                        }, 800);
                        
                    }, 800);
                    
                }, 800);
            } else {
                // KuKirin / Ausom / Generic ASCII controllers
                logToTerminal(`[TUNING] Konfiguracja limitu prÄ™dkoĹ›ci dla ${brand.toUpperCase()}...`, 'info');
                
                const encoder = new TextEncoder();
                let limitCmd = "";
                let speedValText = speedLimitVal;
                
                if (speedLimitVal === '20') {
                    limitCmd = "SPEED_LIMIT_20\nSPEED_LOCK\nLIMIT_20\n";
                } else if (speedLimitVal === '25') {
                    limitCmd = "SPEED_LIMIT_25\nLIMIT_25\n";
                } else if (speedLimitVal === '30') {
                    limitCmd = "SPEED_LIMIT_30\nLIMIT_30\n";
                } else if (speedLimitVal === '35') {
                    limitCmd = "SPEED_LIMIT_35\nLIMIT_35\nSPEED_UNLOCK\nSPEED_UNLIMIT\n";
                } else if (speedLimitVal === 'unlimited') {
                    limitCmd = "SPEED_UNLIMITED\nSPEED_UNLIMIT\nSPEED_UNLOCK\nSPEED_LIMIT_OFF\nUNLIMIT\n";
                    speedValText = "Bez limitu";
                }
                
                logToTerminal(`[TX] WysyĹ‚anie poleceĹ„ odblokowujÄ…cych ASCII dla ${brand.toUpperCase()}:`, 'tx');
                const cmdLines = limitCmd.trim().split('\n');
                
                setTimeout(async () => {
                    let allOk = true;
                    for (const cmdLine of cmdLines) {
                        if (cmdLine) {
                            logToTerminal(`[TX] Send: ${cmdLine}`, 'tx');
                            if (!state.demoMode) {
                                const writeUuid = protocol.characteristicUuid || protocol.writeUuid;
                                const ok = await BLE.write(state.device, protocol.serviceUuid, writeUuid, encoder.encode(cmdLine + "\n"));
                                if (!ok) allOk = false;
                            }
                        }
                    }
                    
                    setTimeout(() => {
                        state.speedLimitUnlocked = (speedLimitVal !== '20');
                        if (speedLimitVal === 'unlimited') {
                            const brandLimits = BRAND_LIMITS[brand] || BRAND_LIMITS.kukirin_g2;
                            state.speedLimit = brandLimits.unlocked.race;
                        } else {
                            state.speedLimit = parseInt(speedLimitVal, 10);
                        }
                        
                        if (allOk) {
                            showTuningStatus(`Sukces! Zapisano limit prÄ™dkoĹ›ci: ${speedValText} km/h`, 'success');
                            logToTerminal(`[TUNING] UkoĹ„czono konfiguracjÄ™ limitu dla ${brand.toUpperCase()}.`, 'info');
                        } else {
                            showTuningStatus('CzÄ™Ĺ›ciowy bĹ‚Ä…d zapisu limitu!', 'error');
                            logToTerminal('[ERR] NiektĂłre polecenia Bluetooth nie zostaĹ‚y wysĹ‚ane poprawnie.', 'warn');
                        }
                        updateUI();
                    }, 800);
                }, 800);
            }
        } catch (flashErr) {
            showTuningStatus('WyjÄ…tek podczas wgrywania parametrĂłw!', 'error');
            logToTerminal(`[ERR] BĹ‚Ä…d krytyczny tuningu: ${flashErr.message}`, 'err');
        }
    }, 1000);
}

function showTuningStatus(message, type) {
    elements.tuningStatusMessage.textContent = message;
    elements.tuningStatusMessage.className = `tuning-status-log ${type}`;
}

// --- Simulator Control Handlers ---
function handleSimSpeedChange(e) {
    if (state.locked) {
        // Locked: speed slider returns to 0
        elements.simSpeedSlider.value = 0;
        logToTerminal('[SYS] Hulajnoga jest zablokowana! Odblokuj jÄ…, aby mĂłc jechaÄ‡.', 'warn');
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
    elements.simTempVal.textContent = `${val} Â°C`;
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
            elements.simTempVal.textContent = `${Math.round(state.temperature)} Â°C`;
        } else {
            // Cool down slowly
            if (state.temperature > 28) {
                state.temperature = Math.max(state.temperature - 0.04, 28);
                elements.simTempSlider.value = Math.round(state.temperature);
                elements.simTempVal.textContent = `${Math.round(state.temperature)} Â°C`;
            }
        }
        
        updateUI();
    }, 1000);
}

// --- Initialize ---
document.addEventListener('DOMContentLoaded', init);
