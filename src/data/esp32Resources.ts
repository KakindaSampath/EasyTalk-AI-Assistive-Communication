export const ESP32_FIRMWARE_SNIPPET = `/* EasyTalk Connect - ESP32 BLE & Wi-Fi WebSocket Firmware
 * See /esp32/easytalk_esp32_ble_wifi.ino for the complete sketch.
 *
 * Pinout:
 *   GPIO 4  -> Primary Button (to GND, INPUT_PULLUP)
 *   GPIO 16 -> Next Card Button (to GND, INPUT_PULLUP)
 *   GPIO 5  -> Emergency Button (to GND, INPUT_PULLUP)
 *   GPIO 15 -> Active Buzzer (+)
 *   GPIO 2  -> Warning LED (+)
 *   GPIO 18 -> Light Relay CH1
 *   GPIO 19 -> Fan Relay CH2
 *
 * BLE GATT UUIDs:
 *   Service: 12345678-1234-5678-1234-56789abcdef0
 *   Button:  12345678-1234-5678-1234-56789abcdef1 (Notify: BTN:SINGLE/DOUBLE/LONG/NEXT)
 *   Command: 12345678-1234-5678-1234-56789abcdef2 (Write: ALERT:ON/OFF, LIGHT:ON/OFF)
 *   Battery: 0x180F / 0x2A19
 *
 * WebSocket LAN Endpoint: ws://<ESP32_LOCAL_IP>:81
 */`;

export const COMPATIBILITY_ROWS = [
  {
    browser: 'Chrome / Edge (Desktop)',
    ble: 'Supported (HTTPS / localhost)',
    ws: 'Supported (LAN)',
    speech: 'Supported',
    vibrate: 'Hardware dependent',
    pwa: 'Supported',
  },
  {
    browser: 'Chrome (Android)',
    ble: 'Supported (HTTPS)',
    ws: 'Supported (LAN)',
    speech: 'Supported',
    vibrate: 'Supported',
    pwa: 'Installable',
  },
  {
    browser: 'Safari (iOS / iPadOS)',
    ble: 'Not supported (use Bluefy / Wi-Fi)',
    ws: 'Supported (wss:// on HTTPS)',
    speech: 'Supported',
    vibrate: 'Not supported',
    pwa: 'Add to Home Screen',
  },
  {
    browser: 'Firefox (Desktop / Android)',
    ble: 'Not supported',
    ws: 'Supported (LAN)',
    speech: 'Supported',
    vibrate: 'Android only',
    pwa: 'Limited',
  },
];

export const WIRING_ROWS = [
  { part: 'Primary Accessibility Switch', pin: 'GPIO 4', note: 'Other leg to GND (INPUT_PULLUP)' },
  { part: 'Next Card Switch (Optional)', pin: 'GPIO 16', note: 'Other leg to GND (INPUT_PULLUP)' },
  { part: 'Dedicated Emergency Button', pin: 'GPIO 5', note: 'Other leg to GND (INPUT_PULLUP)' },
  { part: 'Active Piezo Buzzer', pin: 'GPIO 15', note: 'Positive to GPIO 15, Negative to GND' },
  { part: 'Warning LED', pin: 'GPIO 2', note: '220Ω resistor in series to GND' },
  { part: 'Light Relay Channel 1', pin: 'GPIO 18', note: 'Low-voltage test / certified install' },
  { part: 'Fan Relay Channel 2', pin: 'GPIO 19', note: 'Low-voltage test / certified install' },
];
