/*
 * EasyTalk Connect - ESP32 BLE & Local Wi-Fi WebSocket Firmware
 * License: Apache-2.0 (Zero-cost open-source firmware)
 *
 * Hardware (approx. $5 total):
 *   - ESP32 DevKit v1 (30-pin or 38-pin)
 *   - Push Button 1 (Primary Switch)   -> GPIO 4  to GND (INPUT_PULLUP)
 *   - Push Button 2 (Next / Nav)       -> GPIO 16 to GND (INPUT_PULLUP)
 *   - Push Button 3 (Emergency SOS)    -> GPIO 5  to GND (INPUT_PULLUP)
 *   - Active Buzzer                    -> GPIO 15 to GND
 *   - Warning LED (or onboard LED)     -> GPIO 2  (220 ohm resistor if external)
 *   - Relay / Smart Light output       -> GPIO 18
 *   - Relay / Smart Fan output         -> GPIO 19
 *
 * Arduino IDE Libraries Required (all free):
 *   - ESP32 board package by Espressif Systems
 *   - WebSockets by Markus Sattler (for local Wi-Fi WebSocket mode)
 *   - ArduinoJson by Benoit Blanchon
 *
 * IMPORTANT SECURITY NOTE:
 *   - Operate strictly on a private local Wi-Fi network (LAN).
 *   - Do NOT port-forward this ESP32 directly to the public internet.
 */

#include <WiFi.h>
#include <WebSocketsServer.h>
#include <ArduinoJson.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

// -------- User Configuration (set before flashing; do NOT commit real secrets) --------
const char* WIFI_SSID     = "YOUR_LOCAL_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_LOCAL_WIFI_PASSWORD";
const uint16_t WS_PORT    = 81;

// -------- Pin Definitions --------
const int PIN_BTN_PRIMARY   = 4;
const int PIN_BTN_NEXT      = 16;
const int PIN_BTN_EMERGENCY = 5;
const int PIN_BUZZER        = 15;
const int PIN_WARN_LED      = 2;
const int PIN_RELAY_LIGHT   = 18;
const int PIN_RELAY_FAN     = 19;

// -------- EasyTalk BLE UUIDs (must match src/services/bluetoothService.ts) --------
#define SERVICE_UUID        "12345678-1234-5678-1234-56789abcdef0"
#define BUTTON_CHAR_UUID    "12345678-1234-5678-1234-56789abcdef1"
#define COMMAND_CHAR_UUID   "12345678-1234-5678-1234-56789abcdef2"
#define BATTERY_SERVICE_ID  BLEUUID((uint16_t)0x180F)
#define BATTERY_CHAR_ID     BLEUUID((uint16_t)0x2A19)

BLEServer* pServer = nullptr;
BLECharacteristic* pButtonChar = nullptr;
BLECharacteristic* pBatteryChar = nullptr;
bool bleDeviceConnected = false;

WebSocketsServer webSocket(WS_PORT);

bool lightState = false;
bool fanState = false;
bool alertActive = false;

// Button debounce / gesture timing
const unsigned long DEBOUNCE_MS = 40;
const unsigned long LONG_PRESS_MS = 1200;
const unsigned long DOUBLE_PRESS_MS = 380;

int lastPrimaryReading = HIGH;
int primaryState = HIGH;
unsigned long primaryDebounceAt = 0;
unsigned long primaryDownAt = 0;
unsigned long lastTapAt = 0;
bool waitingSecondTap = false;
bool longSent = false;

int lastNextState = HIGH;
int lastEmergState = HIGH;
unsigned long lastBatteryReport = 0;

void notifyBleText(const char* msg) {
  if (bleDeviceConnected && pButtonChar != nullptr) {
    pButtonChar->setValue((uint8_t*)msg, strlen(msg));
    pButtonChar->notify();
  }
}

void broadcastWsJson(const JsonDocument& doc) {
  String out;
  serializeJson(doc, out);
  webSocket.broadcastTXT(out);
}

void emitButtonEvent(const char* code) {
  notifyBleText(code);
  StaticJsonDocument<128> doc;
  doc["type"] = (strcmp(code, "BTN:LONG") == 0) ? "emergency" : "button";
  doc["value"] = code;
  broadcastWsJson(doc);
  Serial.printf("[EasyTalk] Button event: %s\n", code);
}

void setAlertOutputs(bool active, bool buzzer, bool light) {
  alertActive = active;
  digitalWrite(PIN_WARN_LED, (active && light) ? HIGH : LOW);
  digitalWrite(PIN_BUZZER, (active && buzzer) ? HIGH : LOW);
}

class ServerCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer* server) override {
    bleDeviceConnected = true;
    Serial.println("[BLE] Client connected");
  }
  void onDisconnect(BLEServer* server) override {
    bleDeviceConnected = false;
    Serial.println("[BLE] Client disconnected; restarting advertising");
    server->startAdvertising();
  }
};

class CommandCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* pChar) override {
    std::string value = pChar->getValue();
    if (value.empty()) return;
    Serial.printf("[BLE] Command received: %s\n", value.c_str());

    if (value == "ALERT:ON") {
      setAlertOutputs(true, true, true);
    } else if (value == "ALERT:OFF") {
      setAlertOutputs(false, false, false);
    } else if (value == "LIGHT:ON") {
      lightState = true;
      digitalWrite(PIN_RELAY_LIGHT, HIGH);
    } else if (value == "LIGHT:OFF") {
      lightState = false;
      digitalWrite(PIN_RELAY_LIGHT, LOW);
    } else if (value == "FAN:ON") {
      fanState = true;
      digitalWrite(PIN_RELAY_FAN, HIGH);
    } else if (value == "FAN:OFF") {
      fanState = false;
      digitalWrite(PIN_RELAY_FAN, LOW);
    }
  }
};

void handleWsEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length) {
  if (type == WStype_CONNECTED) {
    Serial.printf("[WS] Client #%u connected\n", num);
    return;
  }
  if (type != WStype_TEXT) return;

  StaticJsonDocument<256> doc;
  if (deserializeJson(doc, payload, length)) return;

  const char* msgType = doc["type"] | "";

  if (strcmp(msgType, "ping") == 0) {
    StaticJsonDocument<96> pong;
    pong["type"] = "pong";
    pong["ts"] = doc["ts"] | 0;
    String out;
    serializeJson(pong, out);
    webSocket.sendTXT(num, out);
    return;
  }

  if (strcmp(msgType, "emergency") == 0) {
    bool active = doc["active"] | false;
    bool buzzer = doc["buzzer"] | true;
    bool light = doc["warningLight"] | true;
    setAlertOutputs(active, buzzer, light);
    StaticJsonDocument<160> status;
    status["type"] = "sensor";
    status["sensor"] = "status";
    status["value"] = active ? "EMERGENCY_OUTPUT_ON" : "EMERGENCY_OUTPUT_OFF";
    broadcastWsJson(status);
    return;
  }

  if (strcmp(msgType, "command") == 0) {
    const char* reqId = doc["requestId"] | "";
    const char* devId = doc["deviceId"] | "";
    const char* action = doc["action"] | "toggle";

    bool ok = false;
    const char* reported = "unknown";
    const char* message = "Unsupported deviceId";

    if (strcmp(devId, "bedroom-light") == 0) {
      lightState = strcmp(action, "on") == 0 ? true : strcmp(action, "off") == 0 ? false : !lightState;
      digitalWrite(PIN_RELAY_LIGHT, lightState ? HIGH : LOW);
      ok = true;
      reported = lightState ? "on" : "off";
      message = lightState ? "Relay GPIO18 switched ON" : "Relay GPIO18 switched OFF";
    } else if (strcmp(devId, "ceiling-fan") == 0) {
      fanState = strcmp(action, "on") == 0 ? true : strcmp(action, "off") == 0 ? false : !fanState;
      digitalWrite(PIN_RELAY_FAN, fanState ? HIGH : LOW);
      ok = true;
      reported = fanState ? "on" : "off";
      message = fanState ? "Relay GPIO19 switched ON" : "Relay GPIO19 switched OFF";
    } else if (strcmp(devId, "care-alarm") == 0) {
      bool turnOn = strcmp(action, "trigger") == 0 || strcmp(action, "on") == 0;
      setAlertOutputs(turnOn, turnOn, turnOn);
      ok = true;
      reported = turnOn ? "active" : "off";
      message = turnOn ? "Warning buzzer activated" : "Warning buzzer silenced";
    }

    StaticJsonDocument<256> ack;
    ack["type"] = "ack";
    ack["requestId"] = reqId;
    ack["deviceId"] = devId;
    ack["ok"] = ok;
    ack["state"] = reported;
    ack["message"] = message;
    String out;
    serializeJson(ack, out);
    webSocket.sendTXT(num, out);
  }
}

void setupBle() {
  BLEDevice::init("EasyTalk-ESP32");
  pServer = BLEDevice::createServer();
  pServer->setCallbacks(new ServerCallbacks());

  BLEService* etService = pServer->createService(SERVICE_UUID);
  pButtonChar = etService->createCharacteristic(
    BUTTON_CHAR_UUID,
    BLECharacteristic::PROPERTY_NOTIFY
  );
  pButtonChar->addDescriptor(new BLE2902());

  BLECharacteristic* pCmdChar = etService->createCharacteristic(
    COMMAND_CHAR_UUID,
    BLECharacteristic::PROPERTY_WRITE
  );
  pCmdChar->setCallbacks(new CommandCallbacks());
  etService->start();

  // Optional standard Battery Service (0x180F)
  BLEService* batService = pServer->createService(BATTERY_SERVICE_ID);
  pBatteryChar = batService->createCharacteristic(
    BATTERY_CHAR_ID,
    BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY
  );
  pBatteryChar->addDescriptor(new BLE2902());
  uint8_t initialBat = 100;
  pBatteryChar->setValue(&initialBat, 1);
  batService->start();

  BLEAdvertising* advertising = BLEDevice::getAdvertising();
  advertising->addServiceUUID(SERVICE_UUID);
  advertising->addServiceUUID(BATTERY_SERVICE_ID);
  advertising->setScanResponse(true);
  BLEDevice::startAdvertising();
  Serial.println("[BLE] Advertising as EasyTalk-ESP32");
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_BTN_PRIMARY, INPUT_PULLUP);
  pinMode(PIN_BTN_NEXT, INPUT_PULLUP);
  pinMode(PIN_BTN_EMERGENCY, INPUT_PULLUP);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_WARN_LED, OUTPUT);
  pinMode(PIN_RELAY_LIGHT, OUTPUT);
  pinMode(PIN_RELAY_FAN, OUTPUT);

  setupBle();

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("[Wi-Fi] Connecting");
  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 15000) {
    delay(400);
    Serial.print(".");
  }
  Serial.println();
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("[Wi-Fi] Gateway URL: ws://");
    Serial.print(WiFi.localIP());
    Serial.printf(":%u\n", WS_PORT);
    webSocket.begin();
    webSocket.onEvent(handleWsEvent);
  } else {
    Serial.println("[Wi-Fi] Not connected (BLE mode remains active)");
  }
}

void loop() {
  webSocket.loop();
  unsigned long now = millis();

  // Primary switch: single, double, long press
  int reading = digitalRead(PIN_BTN_PRIMARY);
  if (reading != lastPrimaryReading) {
    primaryDebounceAt = now;
    lastPrimaryReading = reading;
  }
  if ((now - primaryDebounceAt) > DEBOUNCE_MS && reading != primaryState) {
    primaryState = reading;
    if (primaryState == LOW) {
      primaryDownAt = now;
      longSent = false;
    } else if (!longSent) {
      if (waitingSecondTap && (now - lastTapAt) <= DOUBLE_PRESS_MS) {
        waitingSecondTap = false;
        emitButtonEvent("BTN:DOUBLE");
      } else {
        waitingSecondTap = true;
        lastTapAt = now;
      }
    }
  }
  if (primaryState == LOW && !longSent && (now - primaryDownAt) >= LONG_PRESS_MS) {
    longSent = true;
    waitingSecondTap = false;
    emitButtonEvent("BTN:LONG");
  }
  if (waitingSecondTap && (now - lastTapAt) > DOUBLE_PRESS_MS) {
    waitingSecondTap = false;
    emitButtonEvent("BTN:SINGLE");
  }

  // Secondary button: Next card
  int nextState = digitalRead(PIN_BTN_NEXT);
  if (lastNextState == HIGH && nextState == LOW) {
    delay(30);
    if (digitalRead(PIN_BTN_NEXT) == LOW) {
      emitButtonEvent("BTN:NEXT");
    }
  }
  lastNextState = nextState;

  // Dedicated emergency switch
  int emergState = digitalRead(PIN_BTN_EMERGENCY);
  if (lastEmergState == HIGH && emergState == LOW) {
    delay(50);
    if (digitalRead(PIN_BTN_EMERGENCY) == LOW) {
      emitButtonEvent("BTN:LONG");
    }
  }
  lastEmergState = emergState;

  // Periodic battery report placeholder (replace with ADC voltage divider reading for LiPo)
  if (bleDeviceConnected && (now - lastBatteryReport) > 30000) {
    lastBatteryReport = now;
    uint8_t bat = 100; // Replace with real ADC percentage
    pBatteryChar->setValue(&bat, 1);
    pBatteryChar->notify();
  }
}
