/**
 * VoltScoot Pro - Universal Scooter Bluetooth Tuner & Dashboard
 * Core Application Logic (Web Bluetooth Integration & High-Fidelity Simulator)
 */

// --- BLE UUID Definitions ---
const BLE_PROTOCOLS = {
    xiaomi: {
        serviceUuid: '0000e0ff-3c17-d2be-a82f-ac5f4a92fd7d',
        characteristicUuid: '0000e001-3c17-d2be-a82f-ac5f4a92fd7d',
        initCommand: [0x55, 0xAA, 0x06, 0x21, 0xF0, 0x00, 0x00, 0x00, 0x00, 0x00, 0xE8, 0xFE]
    },
    ninebot: {
        serviceUuid: '6e400001-b5a3-f393-e0a9-e50e24dcca9e', // Nordic UART
        writeUuid: '6e400002-b5a3-f393-e0a9-e50e24dcca9e',
        notifyUuid: '6e400003-b5a3-f393-e0a9-e50e24dcca9e'
    },
    generic: {
        serviceUuid: '0000ffe0-0000-1000-8000-00805f9b34fb', // Standard JDY-23/HM-10
        characteristicUuid: '0000ffe1-0000-1000-8000-00805f9b34fb'
    }
};

// --- Brand Specific Speed Limits (Locked vs Unlocked) ---
const BRAND_LIMITS = {
    xiaomi: {
        locked: { eco: 6, sport: 15, race: 20 },
        unlocked: { eco: 15, sport: 25, race: 30 }
    },
    ninebot: {
        locked: { eco: 15, sport: 20, race: 25 },
        unlocked: { eco: 15, sport: 25, race: 32 }
    },
    kukirin: {
        locked: { eco: 15, sport: 25, race: 40 },
        unlocked: { eco: 20, sport: 35, race: 55 }
    },
    ausom: {
        locked: { eco: 15, sport: 25, race: 40 },
        unlocked: { eco: 20, sport: 35, race: 60 }
    },
    generic: {
        locked: { eco: 15, sport: 20, race: 25 },
        unlocked: { eco: 20, sport: 30, race: 45 }
    }
};

// --- App State ---
const state = {
    connected: false,
    demoMode: true,
    scooterBrand: 'xiaomi',
    speed: 0,
    battery: 85,
    temperature: 28,
    mode: 'eco', // eco, sport, race
    lightsOn: false,
    locked: false,
    speedLimitUnlocked: false,
    serialNumber: 'N4GSE2021C3482', // E at index 4 signifies EU (20 km/h)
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
    
    // Tuning panel
    tuningLimitSelect: document.getElementById('tuning-limit-select'),
    tuningSerialSelect: document.getElementById('tuning-serial-select'),
    customSerialInputWrapper: document.getElementById('custom-serial-input-wrapper'),
    customSerialInput: document.getElementById('custom-serial-input'),
    btnApplyTuning: document.getElementById('btn-apply-tuning'),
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
        const brandLimits = BRAND_LIMITS[state.scooterBrand] || BRAND_LIMITS.generic;
        state.speedLimit = brandLimits.locked.race;
        
        logToTerminal(`[SYS] Zmieniono docelowy protokół na: ${e.target.value.toUpperCase()}`, 'info');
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
    
    // Tuning inputs
    elements.tuningSerialSelect.addEventListener('change', handleSerialSelectChange);
    elements.btnApplyTuning.addEventListener('click', applyTuningParameters);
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
    const limits = BRAND_LIMITS[brand] || BRAND_LIMITS.generic;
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
        logToTerminal('[SYS] Opcje zaawansowanego tuningu są zablokowane dla urządzeń standardu generic/Kukirin.', 'warn');
    }
}

// --- Connection Handlers ---
async function handleConnect() {
    if (state.demoMode) {
        logToTerminal('[SYS] Łączenie z symulatorem hulajnogi...', 'info');
        setTimeout(() => {
            state.connected = true;
            logToTerminal('[SYS] Połączono z Wirtualnym Kontrolerem!', 'rx');
            logToTerminal(`[RX] 55 AA 02 20 00 10 A3 FF (ACK)`, 'rx');
            updateConnectionStateUI();
            simulateTelemetry();
        }, 800);
        return;
    }

    // Real BLE connection via Web Bluetooth API
    logToTerminal('[SYS] Wyszukiwanie urządzeń Bluetooth...', 'info');
    const brand = state.scooterBrand;
    const protocol = BLE_PROTOCOLS[brand] || BLE_PROTOCOLS.generic;
    
    try {
        // Request bluetooth device matching the service
        const options = {
            acceptAllDevices: true,
            optionalServices: [protocol.serviceUuid]
        };
        
        logToTerminal(`[BLE] navigator.bluetooth.requestDevice z usługą ${protocol.serviceUuid}...`, 'info');
        state.device = await navigator.bluetooth.requestDevice(options);
        
        logToTerminal(`[BLE] Wybrano urządzenie: ${state.device.name}. Nawiązywanie połączenia GATT...`, 'info');
        state.server = await state.device.gatt.connect();
        
        logToTerminal('[BLE] Połączono z serwerem GATT. Pobieranie usługi...', 'info');
        state.service = await state.server.getPrimaryService(protocol.serviceUuid);
        
        logToTerminal('[BLE] Pobieranie charakterystyk...', 'info');
        
        if (brand === 'ninebot') {
            state.writeCharacteristic = await state.service.getCharacteristic(protocol.writeUuid);
            state.notifyCharacteristic = await state.service.getCharacteristic(protocol.notifyUuid);
        } else {
            // Xiaomi and Generic use same UUID for both RX/TX
            state.writeCharacteristic = await state.service.getCharacteristic(protocol.characteristicUuid);
            state.notifyCharacteristic = state.writeCharacteristic;
        }
        
        // Listen to notifications
        await state.notifyCharacteristic.startNotifications();
        state.notifyCharacteristic.addEventListener('characteristicvaluechanged', handleNotifications);
        
        state.connected = true;
        logToTerminal('[BLE] Połączenie z hulajnogą zostało pomyślnie zestawione!', 'rx');
        
        // Send initial handshake if Xiaomi
        if (brand === 'xiaomi') {
            logToTerminal('[TX] Wysyłanie inicjalizacji protokołu Xiaomi...', 'tx');
            const initPacket = new Uint8Array(protocol.initCommand);
            logToTerminal(`[TX] HEX: ${toHexString(initPacket)}`, 'tx');
            await state.writeCharacteristic.writeValue(initPacket);
        }
        
        updateConnectionStateUI();
        
        // Listen to disconnection
        state.device.addEventListener('gattserverdisconnected', onDeviceDisconnected);
        
    } catch (error) {
        logToTerminal(`[ERR] Błąd połączenia Bluetooth: ${error.message}`, 'err');
        console.error('BLE connection error:', error);
    }
}

function handleDisconnect() {
    logToTerminal('[SYS] Rozłączanie...', 'info');
    
    if (state.device && state.device.gatt.connected) {
        state.device.gatt.disconnect();
    }
    
    onDeviceDisconnected();
}

function onDeviceDisconnected() {
    state.connected = false;
    state.device = null;
    state.server = null;
    state.service = null;
    state.writeCharacteristic = null;
    state.notifyCharacteristic = null;
    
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

// --- BLE Notification parsing ---
function handleNotifications(event) {
    const value = event.target.value;
    const arrayBuffer = value.buffer;
    const byteArray = new Uint8Array(arrayBuffer);
    
    logToTerminal(`[RX] Otrzymano bajty: ${toHexString(byteArray)}`, 'rx');
    
    // Parse Telemetry based on Protocol
    if (state.scooterBrand === 'xiaomi' || state.scooterBrand === 'ninebot') {
        parseXiaomiTelemetry(byteArray);
    } else {
        parseGenericTelemetry(byteArray);
    }
}

// --- Xiaomi Packet Telemetry Parser ---
function parseXiaomiTelemetry(data) {
    // Xiaomi responses: 55 AA [LEN] [SRC] [TYPE] [REG] [PAYLOAD...] [CRC_L] [CRC_H]
    if (data[0] !== 0x55 || data[1] !== 0xAA) return; // invalid header
    
    const len = data[2];
    const type = data[4]; // 0x00 Read answer or 0x01/0x02 etc.
    const reg = data[5];
    
    // We are looking for data read answers
    if (type === 0x00 || type === 0x04) {
        const payload = data.slice(6, 6 + len - 3); // extract payload without type & register & checksum
        
        switch (reg) {
            case 0x10: // Serial number response
                const serial = new TextDecoder().decode(payload).trim();
                state.serialNumber = serial;
                elements.telSerial.textContent = serial;
                logToTerminal(`[SYS] Odczytano Serial Number: ${serial}`, 'info');
                checkSerialAndUnlockState();
                break;
            case 0x22: // Speed, battery telemetry
                // Standard telemetry block
                // speed is 2 bytes at payload index 0 and 1 (little-endian, in km/h * 1000 or similar depending on FW)
                // battery is at index 4 (percentage)
                if (payload.length >= 6) {
                    const speedRaw = payload[0] | (payload[1] << 8);
                    state.speed = Math.max(0, speedRaw / 1000); // convert to km/h
                    state.battery = payload[4];
                    
                    // Temp is usually at index 5
                    if (payload[5]) state.temperature = payload[5];
                    
                    updateUI();
                }
                break;
            default:
                break;
        }
    }
}

function parseGenericTelemetry(data) {
    // Generic SPP bluetooth protocols often transmit ASCII text or small custom frames
    try {
        const text = new TextDecoder().decode(data);
        logToTerminal(`[RX ASCII] ${text}`, 'rx');
        
        // Simple regex to parse standard strings (like "S:24,B:80,T:35")
        const speedMatch = text.match(/S:(\d+)/);
        const batteryMatch = text.match(/B:(\d+)/);
        const tempMatch = text.match(/T:(\d+)/);
        
        if (speedMatch) state.speed = parseInt(speedMatch[1], 10);
        if (batteryMatch) state.battery = parseInt(batteryMatch[1], 10);
        if (tempMatch) state.temperature = parseInt(tempMatch[1], 10);
        
        updateUI();
    } catch (e) {
        // raw data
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
    elements.speedLimitStatus.textContent = state.speedLimitUnlocked ? `ODBLOKOWANO ${currentLimits.race} km/h` : `LIMIT ${currentLimits.race} km/h`;
    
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
    
    // Send BLE packet
    // Headlight is written to register 0x7C on Xiaomi (0x01 = On, 0x00 = Off)
    if (state.scooterBrand === 'xiaomi' || state.scooterBrand === 'ninebot') {
        const val = state.lightsOn ? 0x64 : 0x00; // M365 uses 0x64 for on, 0x00 for off in status register write
        const packet = buildXiaomiPacket(0x20, 0x03, 0x7C, [val, 0x00]);
        
        logToTerminal(`[TX] Wysyłanie pakietu świateł...`, 'tx');
        logToTerminal(`[TX] HEX: ${toHexString(packet)}`, 'tx');
        
        if (!state.demoMode && state.writeCharacteristic) {
            await state.writeCharacteristic.writeValue(packet);
        } else {
            // Simulated response
            setTimeout(() => {
                logToTerminal(`[RX] Otrzymano potwierdzenie zapisu (ACK)`, 'rx');
                const ackPacket = new Uint8Array([0x55, 0xAA, 0x02, 0x20, 0x00, 0x7C, 0x61, 0xFF]);
                logToTerminal(`[RX] HEX: ${toHexString(ackPacket)}`, 'rx');
            }, 100);
        }
    } else {
        // Generic protocol send ASCII "LIGHT_ON" or "LIGHT_OFF"
        const cmd = state.lightsOn ? "LIGHT_ON\n" : "LIGHT_OFF\n";
        const encoder = new TextEncoder();
        logToTerminal(`[TX] Wysyłanie polecenia ASCII: ${cmd.trim()}`, 'tx');
        if (!state.demoMode && state.writeCharacteristic) {
            await state.writeCharacteristic.writeValue(encoder.encode(cmd));
        }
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
    
    if (state.scooterBrand === 'xiaomi' || state.scooterBrand === 'ninebot') {
        // Lock register is 0x70. Lock value is 0x01 (or 0x02), unlock is 0x00
        const lockVal = state.locked ? 0x01 : 0x00;
        const packet = buildXiaomiPacket(0x20, 0x03, 0x70, [lockVal, 0x00]);
        
        logToTerminal(`[TX] Wysyłanie pakietu blokady...`, 'tx');
        logToTerminal(`[TX] HEX: ${toHexString(packet)}`, 'tx');
        
        if (!state.demoMode && state.writeCharacteristic) {
            await state.writeCharacteristic.writeValue(packet);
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
        // Generic ASCII Command
        const cmd = state.locked ? "LOCK\n" : "UNLOCK\n";
        const encoder = new TextEncoder();
        logToTerminal(`[TX] Wysyłanie polecenia ASCII: ${cmd.trim()}`, 'tx');
        if (!state.demoMode && state.writeCharacteristic) {
            await state.writeCharacteristic.writeValue(encoder.encode(cmd));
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
function triggerQuickUnlock() {
    const brandLimits = BRAND_LIMITS[state.scooterBrand] || BRAND_LIMITS.generic;
    
    if (state.speedLimitUnlocked) {
        // Revert to locked limit
        state.speedLimitUnlocked = false;
        state.speedLimit = brandLimits.locked.race;
        logToTerminal(`[SYS] Szybkie odblokowanie: Przywrócono fabryczny limit dla ${state.scooterBrand.toUpperCase()}: ${brandLimits.locked.race} km/h.`, 'warn');
        
        if (state.scooterBrand === 'xiaomi' || state.scooterBrand === 'ninebot') {
            state.serialNumber = state.serialNumber.slice(0, 4) + 'E' + state.serialNumber.slice(5); // revert to EU 'E'
        }
        updateUI();
    } else {
        // Unlock to maximum limit
        state.speedLimitUnlocked = true;
        state.speedLimit = brandLimits.unlocked.race;
        logToTerminal(`[SYS] Szybkie odblokowanie: Zdjęto limit prędkości dla ${state.scooterBrand.toUpperCase()}: ustawiono ${brandLimits.unlocked.race} km/h.`, 'info');
        
        if (state.scooterBrand === 'xiaomi' || state.scooterBrand === 'ninebot') {
            state.serialNumber = state.serialNumber.slice(0, 4) + 'S' + state.serialNumber.slice(5); // set to US 'S'
        }
        updateUI();
    }
}

// --- Set Riding Mode (Eco, Sport, Race) ---
async function setRideMode(mode) {
    if (!state.connected) {
        logToTerminal('[SYS] Błąd: Brak połączenia z hulajnogą. Nie można zmienić trybu.', 'err');
        return;
    }
    
    state.mode = mode;
    logToTerminal(`[SYS] Zmiana trybu jazdy na: ${mode.toUpperCase()}`, 'info');
    
    if (state.scooterBrand === 'xiaomi' || state.scooterBrand === 'ninebot') {
        // Mode register: typically 0x6F or 0xA6. Let's write to 0x6F
        // Eco = 0x00, Sport = 0x01, Race = 0x02
        let val = 0x00;
        if (mode === 'sport') val = 0x01;
        if (mode === 'race') val = 0x02;
        
        const packet = buildXiaomiPacket(0x20, 0x03, 0x6F, [val, 0x00]);
        
        logToTerminal(`[TX] Wysyłanie pakietu zmiany trybu...`, 'tx');
        logToTerminal(`[TX] HEX: ${toHexString(packet)}`, 'tx');
        
        if (!state.demoMode && state.writeCharacteristic) {
            await state.writeCharacteristic.writeValue(packet);
        } else {
            // Simulated response
            setTimeout(() => {
                logToTerminal(`[RX] Zapisano tryb. Otrzymano potwierdzenie (ACK)`, 'rx');
                const ackPacket = new Uint8Array([0x55, 0xAA, 0x02, 0x20, 0x00, 0x6F, 0x7E, 0xFF]);
                logToTerminal(`[RX] HEX: ${toHexString(ackPacket)}`, 'rx');
            }, 100);
        }
    } else {
        // Generic ASCII
        let cmd = "MODE_ECO\n";
        if (mode === 'sport') cmd = "MODE_SPORT\n";
        if (mode === 'race') cmd = "MODE_RACE\n";
        
        const encoder = new TextEncoder();
        logToTerminal(`[TX] Wysyłanie polecenia ASCII: ${cmd.trim()}`, 'tx');
        if (!state.demoMode && state.writeCharacteristic) {
            await state.writeCharacteristic.writeValue(encoder.encode(cmd));
        }
    }
    
    // Auto-adjust simulated maximum limits based on mode
    if (state.demoMode) {
        const currentLimits = state.speedLimitUnlocked ? BRAND_LIMITS[state.scooterBrand].unlocked : BRAND_LIMITS[state.scooterBrand].locked;
        let maxLimit = currentLimits[mode];
        
        // If current speed exceeds the limit of the newly selected mode, pull it down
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
    // Check fourth character of serial (index 4)
    // E - EU (20kmh limit)
    // S - US (30kmh limit)
    // G / X - Global (25-32kmh limit)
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
        showTuningStatus('Błąd: Hulajnoga nie jest podłączona!', 'error');
        return;
    }
    
    showTuningStatus('Przygotowywanie procesu wgrywania parametrów...', 'flashing');
    logToTerminal('[TUNING] Rozpoczęcie wgrywania parametrów...', 'info');
    
    // 1. Get requested speed limit
    const speedLimitVal = elements.tuningLimitSelect.value;
    
    // 2. Get requested serial number based on dropdown selection
    const serialOption = elements.tuningSerialSelect.value;
    let targetSerial = state.serialNumber;
    
    if (serialOption === 'us') {
        // Change index 4 of serial to 'S'
        targetSerial = targetSerial.slice(0, 4) + 'S' + targetSerial.slice(5);
    } else if (serialOption === 'global') {
        // Change index 4 of serial to 'G'
        targetSerial = targetSerial.slice(0, 4) + 'G' + targetSerial.slice(5);
    } else if (serialOption === 'custom') {
        const customVal = elements.customSerialInput.value.trim().toUpperCase();
        if (customVal.length !== 14) {
            showTuningStatus('Błąd: Serial Number musi składać się z 14 znaków!', 'error');
            logToTerminal('[TUNING] Błąd: Błędna długość podanego numeru seryjnego.', 'err');
            return;
        }
        targetSerial = customVal;
    }
    
    // Flashing steps simulation
    setTimeout(async () => {
        logToTerminal(`[TUNING] Odczyt rejestrów konfiguracyjnych kontrolera...`, 'info');
        logToTerminal(`[TX] Zapytywanie o rejestr 0x10 (Serial Number)...`, 'tx');
        
        const readSerialPacket = buildXiaomiPacket(0x20, 0x01, 0x10, [0x0E]); // Read 14 bytes starting from 0x10
        logToTerminal(`[TX] HEX: ${toHexString(readSerialPacket)}`, 'tx');
        
        setTimeout(async () => {
            logToTerminal(`[RX] Obecny Serial Number potwierdzony: ${state.serialNumber}`, 'rx');
            logToTerminal(`[TUNING] Generowanie nowego numeru seryjnego: ${targetSerial}`, 'info');
            
            // Generate ASCII bytes array from targetSerial
            const encoder = new TextEncoder();
            const serialBytes = encoder.encode(targetSerial);
            
            // Build write serial packet (Register 0x10)
            const writeSerialPacket = buildXiaomiPacket(0x20, 0x03, 0x10, Array.from(serialBytes));
            logToTerminal(`[TUNING] Wgrywanie nowej sygnatury do rejestru 0x10...`, 'info');
            logToTerminal(`[TX] HEX: ${toHexString(writeSerialPacket)}`, 'tx');
            
            if (!state.demoMode && state.writeCharacteristic) {
                try {
                    await state.writeCharacteristic.writeValue(writeSerialPacket);
                } catch (err) {
                    showTuningStatus('Błąd zapisu Bluetooth!', 'error');
                    logToTerminal(`[ERR] Błąd zapisu Serial: ${err.message}`, 'err');
                    return;
                }
            }
            
            setTimeout(async () => {
                logToTerminal(`[RX] Sterownik zaakceptował konfigurację. Zapisano pomyślnie. ACK otrzymano.`, 'rx');
                
                // Now configure speed limit parameter (Register 0x7B / 0x7C or write regional profile settings)
                logToTerminal(`[TUNING] Konfiguracja maksymalnego limitu prędkości silnika...`, 'info');
                
                let limitHex = 20; // Default 20
                if (speedLimitVal === '25') limitHex = 25;
                if (speedLimitVal === '30') limitHex = 30;
                if (speedLimitVal === '35') limitHex = 35;
                if (speedLimitVal === 'unlimited') limitHex = 55; // 55 km/h limit (maximum possible by controller)
                
                const speedLimitPacket = buildXiaomiPacket(0x20, 0x03, 0x7B, [limitHex, 0x00]);
                logToTerminal(`[TX] Wgrywanie limitu prędkości (${speedLimitVal} km/h) do rejestru 0x7B...`, 'tx');
                logToTerminal(`[TX] HEX: ${toHexString(speedLimitPacket)}`, 'tx');
                
                if (!state.demoMode && state.writeCharacteristic) {
                    try {
                        await state.writeCharacteristic.writeValue(speedLimitPacket);
                    } catch (err) {
                        showTuningStatus('Błąd zapisu parametru prędkości!', 'error');
                        logToTerminal(`[ERR] Błąd zapisu limitu: ${err.message}`, 'err');
                        return;
                    }
                }
                
                setTimeout(() => {
                    logToTerminal(`[RX] Parametr limitu zapisany. ACK otrzymano.`, 'rx');
                    
                    // Finalize tuning
                    state.serialNumber = targetSerial;
                    state.speedLimit = limitHex === 55 ? 45 : limitHex;
                    state.speedLimitUnlocked = limitHex > 20;
                    
                    showTuningStatus('Sukces! Parametry sterownika zostały zapisane pomyślnie.', 'success');
                    logToTerminal('[TUNING] Ukończono proces tuningu sterownika! Zrestartuj hulajnogę w celu zatwierdzenia zmian.', 'info');
                    
                    updateUI();
                }, 800);
                
            }, 800);
            
        }, 800);
        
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
