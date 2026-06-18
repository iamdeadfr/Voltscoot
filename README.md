# ⚡ KuKirin Manager - Dedykowana Aplikacja Kontroli i Tuningu

KuKirin Manager to zaawansowana aplikacja internetowa (PWA) oraz natywna aplikacja mobilna, przeznaczona wyłącznie do obsługi, diagnostyki i tuningu hulajnóg elektrycznych z serii **KuKirin G (G2, G2 Pro, G2 Max, G2 Master, G3, G3 Pro, G4)**.

Projekt został zbudowany od podstaw przy użyciu natywnych technologii webowych (**HTML5, CSS3, JavaScript ES6**) i wykorzystuje standard **Web Bluetooth API** do bezprzewodowego sterowania urządzeniami bezpośrednio z poziomu przeglądarki na komputerach oraz telefonach (iPhone/Android).

---

## 🛠️ Architektura Projektu

Aplikacja składa się z następujących komponentów:
1. [**`index.html`**](index.html) - Struktura interfejsu PWA dostosowana do ekranów telefonów (iOS/Android) z zachowaniem stref bezpiecznych (notch safe). Zawiera prędkościomierz SVG, kontrolki jazdy, sekcję Police Mode i konsolę statusu.
2. [**`styles.css`**](styles.css) - Warstwa wizualna o wysokim poziomie estetyki (styl kokpitu EV z motywami glassmorphism, dynamicznymi gradientami i neonowymi animacjami).
3. [**`app.js`**](app.js) - Główny silnik logiczny. Obsługuje stan urządzenia, integrację BLE (Capacitor i Web Bluetooth), parser binarnej telemetrii UART oraz emulator ułatwiający testowanie.
4. [**`run_server.py`**](run_server.py) - Lekki serwer deweloperski napisany w Pythonie, który ułatwia udostępnienie aplikacji w sieci lokalnej i uruchomienie jej na smartfonie.

---

## 📡 Protokół i Sterowanie KuKirin

Aplikacja wysyła polecenia ASCII przez Bluetooth do sterownika hulajnogi, a także odbiera pakiety telemetryczne UART.

### Police Mode (Tryb Policyjny)
Funkcja umożliwia szybkie przełączanie między trybem zablokowanym (zgodnym z przepisami) a w pełni odblokowanym (wyścigowym):
* **Włączony (LOCK / 20 km/h):** Ogranicza prędkość hulajnogi na wszystkich biegach do maksymalnie 20 km/h. Na ekranie wyświetlana jest ikona kasku/tarczy policyjnej informująca o aktywnym ograniczeniu.
* **Wyłączony (UNLOCK):** Zdejmuje ograniczenia i pozwala na osiąganie pełnych prędkości konstrukcyjnych (zależnie od modelu - np. do 70 km/h na KuKirin G4).

### Komendy sterujące (ASCII):
* Światła: `LIGHT_ON\n` / `LIGHT_OFF\n`
* Blokada silnika: `LOCK\n` / `UNLOCK\n`
* Tryby jazdy: `MODE_ECO\n` (Bieg 1), `MODE_SPORT\n` (Bieg 2), `MODE_RACE\n` (Bieg 3)
* Police Mode: `SPEED_LIMIT_20\n` / `SPEED_UNLOCK\n`

---

## 🚀 Uruchomienie Serwera Lokalnego

Aby przetestować aplikację na telefonie w sieci lokalnej:

1. Uruchom serwer deweloperski:
   ```bash
   python run_server.py
   ```
2. Otwórz podany w konsoli adres IP (np. `http://192.168.1.X:8000`) w przeglądarce na smartfonie.
3. Dodaj aplikację do ekranu głównego (Zainstaluj jako PWA).
