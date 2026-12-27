
#include <WiFi.h>
#include <WebServer.h>
#include <DHT.h>
#include <SPI.h>
#include <MFRC522.h>

// WiFi Credentials
const char* ssid = "CampusIoT";
const char* password = "12345678";

// Hardware Pins
#define IR1 25
#define IR2 26
#define LED 27
#define DHTPIN 4
#define DHTTYPE DHT11
#define TRIG 18
#define ECHO 19

// RFID Pins
#define RFID_SS_PIN 5
#define RFID_RST_PIN 22

DHT dht(DHTPIN, DHTTYPE);
WebServer server(80);
MFRC522 rfid(RFID_SS_PIN, RFID_RST_PIN);

// Sensor Variables
int studentCount = 0;
int previousIR1 = HIGH;
int previousIR2 = HIGH;

float temperature = NAN;
float humidity = NAN;
float distance = NAN;
float waterLevel = NAN;

// RFID Attendance
#define MAX_STUDENTS 50

String registeredUIDs[MAX_STUDENTS];
int uniqueStudentCount = 0;

String lastScan = "No scan yet";
String attendanceMessage = "Waiting for RFID card";

// Water Tank Calibration
const float emptyDistance = 20.0;
const float fullDistance = 3.0;

unsigned long lastRead = 0;

// Dashboard HTML
const char dashboard[] PROGMEM = R"rawliteral(
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>AIoT Smart Campus</title>

<style>
* { box-sizing: border-box; }

body {
  margin: 0;
  font-family: Arial, sans-serif;
  background: #eef3f9;
  color: #172554;
}

header {
  background: #142d50;
  color: white;
  padding: 25px;
  text-align: center;
}

header h1 {
  margin: 0;
  font-size: 26px;
}

.container {
  max-width: 1100px;
  margin: auto;
  padding: 20px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 20px;
}

.card {
  background: white;
  padding: 25px;
  border-radius: 15px;
  box-shadow: 0 4px 15px #00000010;
}

.card h3 {
  color: #64748b;
  font-size: 16px;
}

.value {
  font-size: 32px;
  font-weight: bold;
  color: #2563eb;
  overflow-wrap: anywhere;
}

.water-card {
  margin-top: 20px;
  text-align: center;
}

.tank {
  width: 130px;
  height: 200px;
  border: 4px solid #64748b;
  border-radius: 12px;
  margin: 20px auto;
  position: relative;
  overflow: hidden;
  background: #e2e8f0;
}

.water {
  position: absolute;
  bottom: 0;
  width: 100%;
  height: 0%;
  background: linear-gradient(#38bdf8, #2563eb);
  transition: height 0.8s;
}

.status {
  color: #16a34a;
  font-weight: bold;
}

footer {
  text-align: center;
  padding: 20px;
  color: #64748b;
}
</style>
</head>

<body>

<header>
<h1>AIoT Smart Campus Digital Twin</h1>
<p>Intelligent Resource Management</p>
</header>

<div class="container">

<p class="status" id="connection">Connecting to ESP32...</p>

<div class="grid">

<div class="card">
<h3>Student Count (IR)</h3>
<div class="value" id="students">--</div>
</div>

<div class="card">
<h3>Unique Attendance (RFID)</h3>
<div class="value" id="attendance">--</div>
<p id="attendanceMessage">Waiting for RFID card</p>
</div>

<div class="card">
<h3>Last Scanned UID</h3>
<div class="value" id="lastScan" style="font-size:18px">--</div>
</div>

<div class="card">
<h3>Classroom Status</h3>
<div class="value" id="classroom">--</div>
</div>

<div class="card">
<h3>Temperature</h3>
<div class="value" id="temperature">--</div>
</div>

<div class="card">
<h3>Humidity</h3>
<div class="value" id="humidity">--</div>
</div>

<div class="card">
<h3>Automatic Light</h3>
<div class="value" id="light">--</div>
</div>

<div class="card">
<h3>Water Level</h3>
<div class="value" id="level">--</div>
</div>

</div>

<div class="card water-card">
<h2>Smart Water Tank</h2>
<div class="tank">
<div class="water" id="water"></div>
</div>
<h2 id="waterPercentage">--</h2>
<p id="waterStatus">Waiting for data</p>
</div>

</div>

<footer>
AIoT Smart Campus | ESP32 Live Monitoring
</footer>

<script>

function formatValue(value, unit) {
  return value === null
    ? "Unavailable"
    : Number(value).toFixed(1) + unit;
}

async function updateDashboard() {

  try {

    const response = await fetch('/data', {
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error("Connection failed");
    }

    const data = await response.json();

    document.getElementById('students').innerText = data.students;
    document.getElementById('attendance').innerText = data.uniqueAttendance;
    document.getElementById('attendanceMessage').innerText = data.attendanceMessage;
    document.getElementById('lastScan').innerText = data.lastScan;

    document.getElementById('classroom').innerText = data.classroom;

    document.getElementById('temperature').innerText =
      formatValue(data.temperature, " °C");

    document.getElementById('humidity').innerText =
      formatValue(data.humidity, " %");

    document.getElementById('light').innerText = data.light;

    document.getElementById('light').style.color =
      data.light === "ON" ? "#16a34a" : "#64748b";

    document.getElementById('level').innerText =
      formatValue(data.waterLevel, " %");

    document.getElementById('waterPercentage').innerText =
      formatValue(data.waterLevel, " %");

    document.getElementById('water').style.height =
      data.waterLevel === null ? "0%" : data.waterLevel + "%";

    document.getElementById('waterStatus').innerText =
      data.waterStatus;

    document.getElementById('connection').innerText =
      "Live - ESP32 Connected";

    document.getElementById('connection').style.color = "#16a34a";

  } catch(error) {

    document.getElementById('connection').innerText =
      "ESP32 Disconnected - Data may be outdated";

    document.getElementById('connection').style.color = "#dc2626";
  }
}

updateDashboard();
setInterval(updateDashboard, 2000);

</script>

</body>
</html>
)rawliteral";

// Convert invalid sensor values to JSON null
String jsonNumber(float value) {
  if (isnan(value)) {
    return "null";
  }
  return String(value, 1);
}

// Water Level Reading
void readWaterLevel() {

  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);

  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);

  digitalWrite(TRIG, LOW);

  unsigned long duration = pulseIn(ECHO, HIGH, 30000);

  if (duration == 0) {
    distance = NAN;
    waterLevel = NAN;
    return;
  }

  distance = duration * 0.0343 / 2.0;

  if (distance < 2 || distance > 400) {
    waterLevel = NAN;
    return;
  }

  waterLevel =
    ((emptyDistance - distance) /
    (emptyDistance - fullDistance)) * 100.0;

  waterLevel = constrain(waterLevel, 0.0, 100.0);
}

// Water Status
String getWaterStatus() {

  if (isnan(waterLevel)) {
    return "Sensor Unavailable";
  }

  if (waterLevel <= 20) {
    return "LOW - Refill Required";
  }

  if (waterLevel >= 90) {
    return "FULL";
  }

  return "NORMAL";
}

// RFID Attendance Reading
void checkRFID() {

  if (!rfid.PICC_IsNewCardPresent()) {
    return;
  }

  if (!rfid.PICC_ReadCardSerial()) {
    return;
  }

  String uid = "";

  for (byte i = 0; i < rfid.uid.size; i++) {

    if (rfid.uid.uidByte[i] < 0x10) {
      uid += "0";
    }

    uid += String(rfid.uid.uidByte[i], HEX);
  }

  uid.toUpperCase();

  lastScan = uid;

  bool alreadyRegistered = false;

  for (int i = 0; i < uniqueStudentCount; i++) {

    if (registeredUIDs[i] == uid) {
      alreadyRegistered = true;
      break;
    }
  }

  if (alreadyRegistered) {

    attendanceMessage = "Already Registered";
    Serial.println("Already Registered");

  }
  else if (uniqueStudentCount < MAX_STUDENTS) {

    registeredUIDs[uniqueStudentCount] = uid;
    uniqueStudentCount++;

    attendanceMessage = "New Attendance";

    Serial.println("New Attendance Registered");
    Serial.print("Unique Attendance: ");
    Serial.println(uniqueStudentCount);

  }
  else {

    attendanceMessage = "Attendance Limit Reached";
    Serial.println("Attendance Limit Reached");
  }

  Serial.print("Card UID: ");
  Serial.println(uid);

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
}

// Send Sensor and RFID Data as JSON
void handleData() {

  String json = "{";

  json += "\"students\":";
  json += String(studentCount);

  json += ",\"classroom\":\"";
  json += studentCount > 0 ? "OCCUPIED" : "EMPTY";
  json += "\"";

  json += ",\"uniqueAttendance\":";
  json += String(uniqueStudentCount);

  json += ",\"lastScan\":\"";
  json += lastScan;
  json += "\"";

  json += ",\"attendanceMessage\":\"";
  json += attendanceMessage;
  json += "\"";

  json += ",\"temperature\":";
  json += jsonNumber(temperature);

  json += ",\"humidity\":";
  json += jsonNumber(humidity);

  json += ",\"light\":\"";
  json += digitalRead(LED) ? "ON" : "OFF";
  json += "\"";

  json += ",\"waterLevel\":";
  json += jsonNumber(waterLevel);

  json += ",\"waterStatus\":\"";
  json += getWaterStatus();
  json += "\"";

  json += "}";

  server.sendHeader("Cache-Control", "no-store");
  server.send(200, "application/json", json);
}

// Serial Monitor Output
void displayStatus() {

  Serial.println("========================");

  Serial.print("Student Count: ");
  Serial.println(studentCount);

  Serial.print("Unique Attendance: ");
  Serial.println(uniqueStudentCount);

  Serial.print("Classroom: ");
  Serial.println(studentCount > 0 ? "OCCUPIED" : "EMPTY");

  Serial.print("Light: ");
  Serial.println(digitalRead(LED) ? "ON" : "OFF");

  Serial.print("Temperature: ");
  Serial.println(temperature);

  Serial.print("Humidity: ");
  Serial.println(humidity);

  Serial.print("Water Level: ");
  Serial.println(waterLevel);

  Serial.print("Water Status: ");
  Serial.println(getWaterStatus());

  Serial.print("IP Address: ");
  Serial.println(WiFi.localIP());

  Serial.println("========================");
}

void setup() {

  Serial.begin(115200);

  pinMode(IR1, INPUT);
  pinMode(IR2, INPUT);
  pinMode(LED, OUTPUT);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);

  digitalWrite(LED, LOW);
  digitalWrite(TRIG, LOW);

  previousIR1 = digitalRead(IR1);
  previousIR2 = digitalRead(IR2);

  dht.begin();

  // RFID Initialization
  SPI.begin(14, 21, 23, RFID_SS_PIN);
  rfid.PCD_Init();

  Serial.println("RFID Reader Ready");

  // WiFi Connection
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(ssid, password);

  Serial.println("Connecting to WiFi...");

  // Dashboard Route
  server.on("/", []() {
    server.send_P(200, "text/html", dashboard);
  });

  // Live Data Route
  server.on("/data", handleData);
}

void loop() {

  static bool serverStarted = false;
  static bool wasConnected = false;

  bool connected = WiFi.status() == WL_CONNECTED;

  if (connected && !wasConnected) {

    Serial.println("WiFi Connected!");

    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());

    if (!serverStarted) {
      server.begin();
      serverStarted = true;
    }

    Serial.println("Dashboard Ready!");
  }

  if (!connected && wasConnected) {
    Serial.println("WiFi Disconnected");
  }

  wasConnected = connected;

  if (connected && serverStarted) {
    server.handleClient();
  }

  // RFID Attendance
  checkRFID();

  // Student Entry and Exit
  int sensor1 = digitalRead(IR1);
  int sensor2 = digitalRead(IR2);

  if (sensor1 == LOW && previousIR1 == HIGH) {
    studentCount++;
    Serial.println("Student Entered");
  }

  if (sensor2 == LOW && previousIR2 == HIGH) {

    if (studentCount > 0) {
      studentCount--;
      Serial.println("Student Exited");
    }
  }

  previousIR1 = sensor1;
  previousIR2 = sensor2;

  // Automatic Light Control
  digitalWrite(LED, studentCount > 0 ? HIGH : LOW);

  // Sensor Readings Every 2 Seconds
  if (millis() - lastRead >= 2000) {

    lastRead = millis();

    temperature = dht.readTemperature();
    humidity = dht.readHumidity();

    readWaterLevel();
    displayStatus();
  }

  delay(10);
}
