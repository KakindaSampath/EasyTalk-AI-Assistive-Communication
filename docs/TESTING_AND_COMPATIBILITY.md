# EasyTalk Connect – Testing Report & Browser Compatibility

## 1. Functional Verification Matrix

| # | Test Scenario | Implementation Mechanism | Hardware Required |
| :--- | :--- | :--- | :--- |
| 1 | Bluetooth availability detection | `src/services/capabilities.ts` (`detectBrowserCapabilities`) | No |
| 2 | BLE device pairing dialog | `BluetoothService.requestAndConnect` (user gesture required) | Yes (BLE device) |
| 3 | BLE connect, disconnect, auto-reconnect | `gattserverdisconnected` + bounded 3-step backoff | Yes (BLE device) |
| 4 | Physical button event reception | GATT Notify (`...def1`) + `SwitchController` | Yes or Simulator |
| 5 | Smart scanning selection | `SmartScanner` + Space / Enter / BLE switch | No |
| 6 | Speech output after button activation | `deviceFeedback.speak()` (Web Speech API) | No |
| 7 | Multilingual feedback (`en-IN`, `te-IN`, `hi-IN`) | `FEEDBACK_MESSAGES` + `DEFAULT_COMMUNICATION_CARDS` | No |
| 8 | Wi-Fi ESP32 WebSocket communication | `WebSocketService` with RFC1918/localhost validation & JSON ACK | Yes or local WS server |
| 9 | Connection failure & timeout handling | Explicit timeout (`6s`) + real error banners; zero fake success | No |
| 10 | Mobile responsiveness & PWA | Tailwind responsive layout, bottom nav, manifest + service worker | No |
| 11 | Offline communication board compatibility | Workbox precache + IndexedDB + local Web Speech | No |
| 12 | Accessibility keyboard controls | Space/Enter (hold for SOS), ArrowLeft/Right, Escape, focus rings | No |

## 2. Browser Compatibility Matrix

| Browser / Platform | Web Bluetooth | Local WebSocket (`ws://`) | Web Speech TTS | Vibration API | PWA Install |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Chrome (Windows/macOS/Linux) | Supported (HTTPS/localhost) | Supported (watch HTTPS mixed content) | Supported | Limited / desktop | Supported |
| Edge (Windows/macOS) | Supported (HTTPS/localhost) | Supported (watch HTTPS mixed content) | Supported | Limited / desktop | Supported |
| Chrome (Android) | Supported (HTTPS) | Supported on LAN | Supported | Supported | Supported |
| Safari (iOS / iPadOS) | **Not supported** (use Bluefy or Wi-Fi ESP32) | Supported (`wss://` recommended) | Supported | **Not supported** | Add to Home Screen |
| Firefox (Desktop/Android) | **Not supported** | Supported | Supported | Android only | Limited |

## 3. Browser vs Native Mobile App Limitations

- **Background Bluetooth**: Mobile browsers suspend BLE connections when the app is minimized or the screen locks. Continuous background switch monitoring requires a native Android/iOS wrapper.
- **Emergency Calls / SMS**: Browsers cannot silently dial emergency services or send SMS. EasyTalk enforces explicit confirmation and displays honest status notices.
- **Battery Reporting**: Battery percentage only appears if the paired BLE device exposes the standard Battery Service (`0x180F` / `0x2A19`).
