# EasyTalk Connect – ESP32 Integration & Wiring Guide

This guide describes how to build a low-cost assistive switch and smart-home controller for **EasyTalk Connect** using open-source software and inexpensive hardware.

## 1. Zero-Cost Software Stack

- **Web App**: EasyTalk PWA (React + TypeScript + Tailwind + Web Bluetooth + WebSocket + Web Speech + IndexedDB)
- **Firmware**: Arduino IDE + ESP32 Board Package + `WebSockets` + `ArduinoJson`
- **No cloud fees**: Everything runs directly between the browser and your local device.

## 2. Recommended Hardware

| Component | Purpose | Typical Cost |
| :--- | :--- | :--- |
| ESP32 DevKit v1 (30/38 pin) | BLE & Wi-Fi microcontroller | ~$4–6 |
| Momentary push button / large accessibility switch | Single/double/long-press input | ~$1–3 |
| Second push button (optional) | Two-button Next/Prev navigation | ~$1 |
| Active piezo buzzer (3.3V–5V) | Emergency audio indicator | ~$1 |
| 5mm LED + 220Ω resistor | Visual alert indicator | ~$0.25 |
| 2-channel 5V relay module (optional, low-voltage demos or licensed electrician install) | Smart light/fan control | ~$2–4 |

## 3. Pin Wiring Table

| Hardware Component | ESP32 Pin | Wiring Notes |
| :--- | :--- | :--- |
| Primary Switch Button | `GPIO 4` | Connect other pin to `GND` (uses `INPUT_PULLUP`) |
| Next Card Button | `GPIO 16` | Connect other pin to `GND` (uses `INPUT_PULLUP`) |
| Emergency SOS Button | `GPIO 5` | Connect other pin to `GND` (uses `INPUT_PULLUP`) |
| Active Buzzer (+) | `GPIO 15` | Connect (-) to `GND` |
| Warning LED (+) | `GPIO 2` | Through 220Ω resistor to `GND` (matches onboard LED) |
| Relay CH1 (Light) | `GPIO 18` | Trigger pin |
| Relay CH2 (Fan) | `GPIO 19` | Trigger pin |

> **Electrical Safety**: Never wire mains AC voltage (110V/230V) yourself unless qualified and certified. Test with low-voltage DC lamps/LEDs or use a certified smart plug bridge.

## 4. BLE GATT Specification

- **Service UUID**: `12345678-1234-5678-1234-56789abcdef0`
- **Button Notify Characteristic**: `12345678-1234-5678-1234-56789abcdef1`
  - Emits UTF-8 tokens: `BTN:SINGLE`, `BTN:DOUBLE`, `BTN:LONG`, `BTN:NEXT`, `BTN:PREV`
- **Command Write Characteristic**: `12345678-1234-5678-1234-56789abcdef2`
  - Accepts UTF-8 commands: `ALERT:ON`, `ALERT:OFF`, `LIGHT:ON`, `LIGHT:OFF`, `FAN:ON`, `FAN:OFF`
- **Battery Service (standard)**: `0x180F` / Level Characteristic `0x2A19`

## 5. Local Wi-Fi WebSocket Protocol

Connect EasyTalk Connect to `ws://<ESP32-LOCAL-IP>:81` (private LAN only).

- **Ping**: `{ "type": "ping", "ts": 1700000000000 }` → **Pong**: `{ "type": "pong", "ts": 1700000000000 }`
- **Smart-Home Command**: `{ "type": "command", "requestId": "req-1", "deviceId": "bedroom-light", "action": "on" }`
- **Verified Hardware ACK**: `{ "type": "ack", "requestId": "req-1", "deviceId": "bedroom-light", "ok": true, "state": "on", "message": "Relay GPIO18 switched ON" }`
- **Emergency Output**: `{ "type": "emergency", "active": true, "buzzer": true, "warningLight": true }`

## 6. Security Best Practices

1. Keep ESP32 devices on your private home Wi-Fi LAN only—never expose port `81` to the public internet.
2. Pair BLE devices only after clicking **Connect BLE Device** manually inside EasyTalk Connect.
3. For HTTPS deployments connecting to local WebSockets, use a local TLS reverse proxy (`wss://`) or run EasyTalk locally on `http://localhost:3000`.
