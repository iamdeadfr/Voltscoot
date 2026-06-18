import http.server
import socket
import socketserver
import sys

PORT = 8000

def get_local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        # Doesn't have to be reachable
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
    except Exception:
        ip = '127.0.0.1'
    finally:
        s.close()
    return ip

class MyHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Enable COOP and COEP to allow advanced features if necessary, 
        # and disable caching for easy development
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

def main():
    local_ip = get_local_ip()
    
    print("=" * 60)
    print("      KUKIRIN MANAGER - SERWER DEWELOPERSKI")
    print("=" * 60)
    print(f"Uruchamianie serwera na porcie: {PORT}")
    print(f"-> Lokalny komputer:  http://localhost:{PORT}")
    print(f"-> Telefon (iPhone/Android) w tej samej sieci Wi-Fi:")
    print(f"   http://{local_ip}:{PORT}")
    print("=" * 60)
    print("WAŻNA WSKAZÓWKA BLUETOOTH:")
    print("Przeglądarki wymagają bezpiecznego połączenia (HTTPS lub localhost),")
    print("aby aktywować funkcję Web Bluetooth.")
    print("1. Na komputerze: otwórz http://localhost:8000")
    print("2. Na telefonie: możesz przetestować pełen 'Tryb Demo' bez ograniczeń.")
    print("   Aby użyć prawdziwego Bluetooth na telefonie bez certyfikatu SSL:")
    print("   - Na Android (Chrome): wejdź na chrome://flags/#enable-unsafe-web-bluetooth-homogenous-origins")
    print("     i dodaj adres http://{}:{} do zaufanych.".format(local_ip, PORT))
    print("   - Na iOS: Użyj przeglądarki BLE (np. Bluefy lub WebBLE) i wejdź na adres serwera.")
    print("=" * 60)
    print("Naciśnij Ctrl+C, aby zatrzymać serwer.")
    print()

    Handler = MyHandler
    socketserver.TCPServer.allow_reuse_address = True
    
    try:
        with socketserver.TCPServer(("", PORT), Handler) as httpd:
            httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nSerwer zatrzymany.")
        sys.exit(0)

if __name__ == '__main__':
    main()
