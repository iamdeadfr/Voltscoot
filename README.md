# ⚡ VoltScoot Pro - Universal Electric Scooter Controller & Dashboard

VoltScoot Pro to zaawansowana aplikacja internetowa (PWA) przeznaczona do obsługi i tuningu hulajnóg elektrycznych marek takich jak **Xiaomi, Segway Ninebot, Kukirin, Ausom** oraz innych modeli korzystających ze standardów BLE/UART. 

Projekt został zbudowany od podstaw przy użyciu natywnych technologii webowych (**HTML5, CSS3, JavaScript ES6**) i wykorzystuje nowoczesny standard **Web Bluetooth API** do bezprzewodowego sterowania urządzeniami bezpośrednio z poziomu przeglądarki na komputerach oraz telefonach (iPhone/Android).

---

## 🛠️ Architektura Projektu

Aplikacja składa się z czterech głównych komponentów:
1. [**`index.html`**](index.html) - Struktura interfejsu PWA dostosowana do ekranów telefonów (iOS/Android) z zachowaniem stref bezpiecznych (notch safe). Zawiera interaktywny prędkościomierz SVG, kontrolki jazdy, sekcję tuningu i konsolę HEX.
2. [**`styles.css`**](styles.css) - Warstwa wizualna o wysokim poziomie estetyki (styl kokpitu EV z motywami glassmorphism, dynamicznymi gradientami i neonowymi animacjami dopasowującymi się do wybranego trybu jazdy: ECO (zielony), SPORT (pomarańczowy), RACE (czerwony)).
3. [**`app.js`**](app.js) - Główny silnik logiczny. Zawiera implementację maszyny stanów, obsługę API Web Bluetooth, kalkulator sum kontrolnych pakietów (XOR 0xFFFF) oraz kompletny emulator telemetryczny do testów bez fizycznej hulajnogi.
4. [**`run_server.py`**](run_server.py) - Lekki serwer deweloperski napisany w Pythonie, który ułatwia udostępnienie aplikacji w sieci lokalnej i uruchomienie jej na smartfonie.

---

## 📡 Protokół BLE (Bluetooth Low Energy) w Praktyce

VoltScoot Pro obsługuje komunikację za pomocą dedykowanych ramek protokołu **M365/Ninebot BLE**:

### 1. Struktura Ramki Danych (Xiaomi/Ninebot)
Wszystkie pakiety wysyłane do hulajnogi składają się z następujących bajtów:
`[0x55, 0xAA, LEN, DIR, TYPE, REG, PAYLOAD..., CRC_L, CRC_H]`
* **`0x55 0xAA`** - Stały nagłówek startowy.
* **`LEN`** - Długość bajtów: `Długość Payload + 3` (Typ + Rejestr + dane).
* **`DIR`** - Kierunek (np. `0x20` oznacza transmisję BLE do sterownika silnika ESC).
* **`TYPE`** - Rodzaj operacji (np. `0x01` - odczyt, `0x03` - zapis).
* **`REG`** - Rejestr docelowy (np. `0x10` - serial, `0x70` - blokada, `0x7C` - światła).
* **`CRC`** - 16-bitowa suma kontrolna (Little-Endian) obliczana ze wzoru:
  $$\text{Suma bajtów (bez nagłówka)} \oplus \text{0xFFFF}$$

### 2. Kluczowe Rejestry i Komendy HEX

| Funkcja | Rejestr | Stan / Dane | Kompletna ramka HEX |
| :--- | :---: | :--- | :--- |
| **Blokada Silnika (Lock)** | `0x70` | Zablokuj (`0x01 0x00`) | `55 AA 04 20 03 70 01 00 67 FF` |
| **Odblokowanie (Unlock)** | `0x70` | Odblokuj (`0x00 0x00`) | `55 AA 04 20 03 70 00 00 68 FF` |
| **Reflektor (Headlight) WŁ** | `0x7C` | Włączony (`0x64 0x00`) | `55 AA 04 20 03 7C 64 00 C8 FE` |
| **Reflektor (Headlight) WYŁ**| `0x7C` | Wyłączony (`0x00 0x00`) | `55 AA 04 20 03 7C 00 00 2C FF` |
| **Tryb Jazdy: ECO** | `0x6F` | Tryb ECO (`0x00 0x00`) | `55 AA 04 20 03 6F 00 00 39 C0` |
| **Tryb Jazdy: SPORT** | `0x6F` | Tryb SPORT (`0x01 0x00`) | `55 AA 04 20 03 6F 01 00 3A C0` |
| **Tryb Jazdy: RACE** | `0x6F` | Tryb RACE (`0x02 0x00`) | `55 AA 04 20 03 6F 02 00 3B C0` |

---

## ⚡ Odblokowanie prędkości (Tuning pow. 20 km/h)

Aby zdjąć fabryczne ograniczenia prędkości do 20 km/h na rynki europejskie, panel tuningowy wykorzystuje dwie popularne metody programowe:

1. **Zmiana Regionu Kontrolera przez Serial Number:**
   Kontrolery Xiaomi/Ninebot sprawdzają czwarty znak (indeks 4) numeru seryjnego w celu określenia regionu:
   * **`E`** (np. `N4GS**E**...`) -> Europa (limit 20 km/h)
   * **`S`** (np. `N4GS**S**...`) -> USA (limit 30 km/h - wyższa moc)
   * **`G`** (np. `N4GS**G**...`) -> Globalny (limit 25-32 km/h)
   
   VoltScoot Pro pozwala na modyfikację tego rejestru (`0x10`) poprzez dynamiczny zapis nowego ciągu ASCII przez Bluetooth.
   
2. **Nadpisanie limitów w rejestrze `0x7B`:**
   Aplikacja wysyła bezpośrednie instrukcje wpisujące wartość limitu (np. `25`, `30`, `35` lub `55` [brak limitu]) bezpośrednio do rejestru konfiguracyjnego kontrolera.

---

## 📲 Instrukcja Uruchomienia i Testowania

### Krok 1: Uruchomienie Serwera Lokalnego
Wymagany jest Python zainstalowany na komputerze. W terminalu przejdź do katalogu projektu i wpisz:
```powershell
python run_server.py
```
Serwer wykryje Twój lokalny adres IP (np. `192.168.1.12`), pod którym aplikacja będzie dostępna.

### Krok 2: Otwarcie aplikacji w przeglądarce
* **Na komputerze:** wejdź na `http://localhost:8000`. Funkcja Bluetooth będzie w pełni aktywna (wymaga adaptera BT w komputerze).
* **Na telefonie (Android):** 
  1. Otwórz Chrome i wpisz adres serwera (np. `http://192.168.1.12:8000`).
  2. Aby Chrome zezwolił na Bluetooth bez certyfikatu SSL, przejdź na stronę: `chrome://flags/#enable-unsafe-web-bluetooth-homogenous-origins` i dodaj adres serwera do zaufanych.
* **Na telefonie (iOS / iPhone):**
  Przeglądarka Safari na iOS nie wspiera standardu Web Bluetooth.
  1. Pobierz darmową aplikację **Bluefy - Web BLE Browser** lub **WebBLE** z App Store.
  2. Wpisz adres serwera `http://192.168.1.12:8000` bezpośrednio w przeglądarce Bluefy. Połączenie Bluetooth zadziała natychmiast!

### Krok 3: Testowanie w Trybie Demo (Symulator)
Jeśli nie masz przy sobie fizycznej hulajnogi:
1. Upewnij się, że przełącznik **Demo** na samej górze karty połączenia jest włączony.
2. Kliknij **Połącz z hulajnogą**.
3. Użyj suwaków w **Panelu Sterowania Symulatorem**, aby zwiększać prędkość, temperaturę silnika i zmieniać poziom naładowania baterii.
4. Przełączaj tryby (ECO, SPORT, RACE), włączaj światła i aktywuj blokadę antykradzieżową, aby zobaczyć, jak aplikacja reaguje i jakie dokładnie pakiety HEX wysyła w konsoli na dole ekranu.

---

## 📱 Uruchomienie jako Aplikacja Mobilna (Android .apk / iOS .ipa)

Aplikacja VoltScoot Pro wspiera dwie metody instalacji na urządzeniach mobilnych: jako **Progressive Web App (PWA)** (natychmiastowo, bez kompilacji) oraz jako **natywna aplikacja (.apk / .ipa)** przy użyciu **Capacitor**.

### Metoda 1: Instalacja jako PWA (Rekomendowana, bez instalacji SDK)
Aplikacja posiada skonfigurowany plik `manifest.json` oraz mechanizm Service Workera (`sw.js`).
* **Android (Chrome):** Po wejściu na stronę kliknij ikonę trzech kropek w prawym górnym rogu i wybierz **"Dodaj do ekranu głównego"** (lub kliknij wyskakujący baner "Zainstaluj aplikację").
* **iOS (Safari / Bluefy):** Kliknij przycisk udostępniania (kwadrat ze strzałką w górę) i wybierz **"Do ekranu początkowego"**. Aplikacja pojawi się na pulpicie jako standardowa aplikacja mobilna z ikoną, uruchamiając się na pełnym ekranie (bez pasków przeglądarki).

### Metoda 2: Kompilacja do plików natywnych (.apk i .ipa) przez Capacitor
W projekcie znajdują się pliki `package.json` oraz `capacitor.config.json` gotowe do wygenerowania natywnych projektów dla Android Studio i Xcode.

#### Wymagania wstępne:
1. Zainstalowany program **Node.js i npm** na Twoim komputerze.
2. Dla Androida: **Android Studio** + Android SDK.
3. Dla iOS: **macOS** + **Xcode** (wymagany do budowania pliku `.ipa`).

#### Kroki kompilacji:
1. Zainstaluj zależności Capacitor w katalogu projektu:
   ```powershell
   npm install
   ```
2. Zainicjalizuj konfigurację mobilną:
   ```powershell
   npm run cap:init
   ```
3. **Dla Androida (.apk):**
   Dodaj platformę Android i wygeneruj projekt:
   ```powershell
   npm run cap:android
   ```
   Otwórz wygenerowany projekt w Android Studio:
   ```powershell
   npm run cap:open:android
   ```
   W Android Studio kliknij **Build > Build Bundle(s) / APK(s) > Build APK(s)**. Twój plik `.apk` zostanie zapisany w folderze `android/app/build/outputs/apk/debug/app-debug.apk`.

4. **Dla iOS (.ipa):**
   Dodaj platformę iOS (wymaga systemu macOS):
   ```powershell
   npm run cap:ios
   ```
   Otwórz projekt w Xcode:
   ```powershell
   npm run cap:open:ios
   ```
   W Xcode wybierz cel (Device) jako **Any iOS Device**, a następnie kliknij **Product > Archive**. Po zakończeniu procesu wybierz **Distribute App > Ad Hoc / Development** i zapisz plik `.ipa`.

---

> [!WARNING]
> Modyfikacja numeru seryjnego lub limitów prędkości hulajnogi może unieważnić gwarancję producenta oraz być niezgodna z lokalnymi przepisami dotyczącymi poruszania się po drogach publicznych. Wszelkie modyfikacje wykonujesz na własną odpowiedzialność!
