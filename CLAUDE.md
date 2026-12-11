# Home Check-In Robot (TAC 348 Final Project)

Student project for TAC 348 (Smart Wearables / Making Smart Devices, USC). One person builds everything. Hardware is a Particle Photon 2 on a SparkFun Shadow Chassis. An iPhone mounted on the robot runs person detection in a web page and sends steering commands to the Photon 2 through the Particle Cloud.

## What the robot does
- Drives to a person at home (older adult living alone, or anyone who wants snacks and drinks brought to them).
- Check-in: the person rests a finger on the pulse sensor. The OLED shows their heart rate, and the reading goes to the cloud. If it is too high or too low, the speaker beeps and the caregiver is alerted.
- Tracks room temperature and humidity (DHT20) and reminds the person to drink water if the room is too hot or too cold.
- Three compartments, each with an LED that lights when that compartment should be used:
  - Open cup holder for water.
  - Open snack compartment. A single-claw servo arm swings out, grabs a snack from a small station and drops it in.
  - Medicine compartment with a servo-driven door. It opens at scheduled times, on an RFID card tap, or from the caregiver's phone.
- Caregiver controls (Blynk app): check in, drive, open the medicine door.
- Dashboard (Initial State): heart rate, room temperature, check-ins, medicine history.
- Phone navigation: the iPhone camera finds the person and steers the robot toward them.

Fallbacks: if the claw is unreliable, load the snack compartment by hand. If phone navigation is unreliable, the caregiver drives the robot from Blynk.

## Course requirements (must all be met)
- Designed and built solely by the student; cite outside sources.
- At least 4 major components (sensors, servos, motors; LEDs and buttons together count as one).
- At least 2 components that interact with the environment.
- Send data to a cloud system and show a dashboard: Initial State (Blynk does NOT count for the dashboard).
- Web or mobile interface that remotely controls physical behavior: Blynk app (the Particle app does NOT count).
- Code must be commented and follow consistent conventions.
- Must compile and run (50% penalty if not). Milestone needs a complete Fritzing diagram plus one working part.

## Hardware

| Part | Qty | Source |
|---|---|---|
| Particle Photon 2 | 1 | TAC |
| Shadow Chassis, hobby gearmotors (pair), 65 mm wheels (pair) | 1 each | Course kit |
| SparkFun TB6612FNG dual motor driver | 1 | Course kit |
| Generic sub-micro servo | 2 | Course kit (claw, medicine door) |
| HC-SR04 ultrasonic sensor | 1 | Course kit |
| Pulse Sensor | 1 | Course kit |
| DHT20 temperature/humidity sensor (I2C) | 1 | Course kit |
| SparkFun Micro OLED (Qwiic, I2C) | 1 | Course kit |
| Mini speaker (PC mount, 2.048 kHz) | 1 | Course kit |
| HiLetgo RFID kit (RC522, SPI) + 2 MIFARE cards | 1 | TAC |
| LEDs (water, snack, medicine) | 3 | TAC |
| Resistor kit, breadboard, jumper wires, Qwiic breadboard jumper | - | TAC |
| LiPo battery | 1 | Course kit |
| iPhone (USB-C) | 1 | Student's own |

Budget in the proposal: $168.59 total (kit and TAC retail prices from makingsmartdevices.com/kit.html, plus about $15 of building supplies).

## Photon 2 facts that drive the design
From the Particle Photon 2 datasheet:
- PWM pins: D1/A4, A2/D13, A5/D14, MOSI/D15, MISO/D16. D0 has no PWM.
- All PWM pins share one timer, so they must all use one frequency. Servos need 50 Hz, so PWM is reserved for the servos.
- SPI: SS = S3/D18, SCK = D17, MOSI = D15, MISO = D16. SPI1: SS = D5, SCK = D4, MOSI = D2, MISO = D3.
- I2C: SDA = D0, SCL = D1. External pull-ups needed (the SparkFun Qwiic OLED board normally provides them).
- ADC: A0, A1, A2, A5, D0, D1. 0–3.3 V only.
- GPIO is NOT 5 V tolerant.
- Boot-mode pins: TX/D8 low at boot triggers ISP download; D7 low at boot triggers MCU test mode; D6 has a pull-down at boot.
- VUSB outputs about 4.5–5 V only when USB is plugged in. The 3V3 regulator supplies up to 500 mA. The onboard charger charges the LiPo whenever USB is connected.

## Pin map

| Part | Part pin | Photon 2 pin | Notes |
|---|---|---|---|
| Micro OLED + DHT20 | SDA / SCL | D0 / D1 | Shared I2C bus, 3.3 V |
| RFID RC522 | SDA(SS) / SCK / MOSI / MISO / RST | D5 / D4 / D2 / D3 / 3.3 V | SPI1, 3.3 V only. RST tied high to free a pin |
| Pulse sensor | Signal (purple) | A0 | Red to 3.3 V, black to GND (pulse.cpp, checkin.cpp) |
| HC-SR04 | Trig / Echo | A1 / D10 | VCC from VUSB (5 V). Echo through a divider: 1 kΩ to D10, then 2 × 1 kΩ in series from D10 to GND. Forward stops under 30 cm (obstacle.cpp) |
| Gripper left arm servo | Signal (white) | D15 (MO) | Red to VUSB, black to GND |
| Gripper right arm servo | Signal (white) | D16 (MI) | Red to VUSB, black to GND |
| TB6612FNG | AIN1 / AIN2 / PWMA / BIN1 / BIN2 / PWMB | D6 / D7 / A2 / D5 / D4 / A5 | Wired like the a9 BLE car (A = left, B = right). STBY and VCC from 3.3 V, VM from Li+. Left motor red → A02, black → A01; right motor red → B01, black → B02 (flipped because the motors face opposite ways) |
| Speaker | + | D9 (RX) | Through a 330 Ω resistor (orange orange brown), − to GND. Tone made in software in speaker.cpp, not with PWM, to avoid the shared timer |
| Medicine LED | Anode | D6 | 330 Ω to GND (active-high) |
| Water LED | Cathode | D7 | Active-low: 3.3 V → 330 Ω → LED → D7. Write LOW to turn on (keeps D7 high at boot) |
| Snack LED | Cathode | D8 (TX) | Active-low like the water LED (keeps TX high at boot) |

All grounds are common: Photon 2 GND, motor driver GND, servo GND, sensors.

Conflict to fix: the motor wiring uses D4–D7, which this table also gives to RFID (SPI1) and the medicine/water LEDs. The motor PWM (A2, A5) shares the PWM timer with the servos (D15, D16), so it runs at 50 Hz once the servos start.

## Power
- The iPhone (USB-C) or a small USB power bank plugs into the Photon 2 USB port with a USB-C to micro-USB cable.
- That powers the Photon 2, provides 5 V on VUSB for the HC-SR04 and servos, and charges the LiPo.
- Motors run from Li+ (LiPo voltage) through the TB6612 VM pin.
- Avoid moving a servo while the motors start, to prevent brownouts.
- If the phone stops supplying power, switch to a power bank.

## Software architecture

```
iPhone (Safari, GitHub Pages)          Particle Cloud            Photon 2
camera -> COCO-SSD person detection -> POST function "drive" -> motors
                                                                  sensors -> Particle.publish -> webhook -> Initial State dashboard
Blynk app (caregiver) -------------------------------------------> check in / drive / open medicine door
```

### Photon 2 firmware
- Cloud variable `status` (JSON): mission, distance (cm) and pulse, read by the page every 1.5 s.
- Cloud functions (Particle.function, each returns an int; -1 means failure):
  - `drive(String cmd)`: forward, back, left, right, stop. Each move runs for a short fixed time, then stops, unless renewed. The arrow pad sends "left hold" etc., which runs 1 s and is renewed while the arrow is held.
  - `checkin(String)`: starts a check-in.
  - `mission(String)`: "person", "water", "deliver" or "idle" (idle also stops the motors). Set from any device; the phone on the robot reads it and drives.
  - `servo(String cmd)`: "left open", "left close", "right open", "right close" for the gripper (two servos, one per arm, angles per arm in config.h). Buttons on the phone page call it. Both arms go to open at power on, and each servo's angle is re-sent every 500 ms so it holds. Motor PWM runs at 50 Hz (MOTOR_PWM_FREQUENCY) because it shares the servos' timer; any other frequency scrambles the servo signal.
- Published events (Particle.publish): one `dashboard` event with JSON data ({"heart_rate":72}, {"alert":"..."}, {"mission":"water"}), forwarded to Initial State by a product webhook (template in dashboard/, keys never committed).
- Safety on the robot itself: the ultrasonic sensor overrides drive commands (stop if closer than about 15 cm), and the motors stop if no drive command arrives for about 1 second.
- Medicine door logic: open at scheduled times after a check-in, on a valid RFID card tap, or on a remote command.
- Heart-rate logic: average about 15 seconds of readings; alert outside a configurable range (default 50–110 BPM). The common PulseSensor library may not support the Photon 2, so beat detection (threshold crossing plus time between beats) may need to be written by hand.

### Phone web page (web/)
- Hosted on GitHub Pages (https is required for camera access in Safari).
- Uses TensorFlow.js + COCO-SSD in the browser. No API key is needed for the model.
- Loop: detect person -> if the box center is left of center, send left; right, send right; centered and small, send forward; centered and large, send stop.
- Stop-and-look steering: send a short move, wait, detect again (about 0.5 s cloud latency).
- Credentials: the device ID is built into web/js/particle.js. The token comes from the PARTICLE_TOKEN repo secret, written into web/js/token.js by the Pages workflow at deploy time, so it is visible on the public site but never in the repo. NEVER commit a token. If it leaks, delete it at build.particle.io and update the secret.
- Keep the iPhone screen awake during runs.

Function call from the page:

```js
await fetch(`https://api.particle.io/v1/devices/${deviceId}/drive`, {
  method: "POST",
  headers: {
    "Authorization": `Bearer ${token}`,
    "Content-Type": "application/x-www-form-urlencoded"
  },
  body: "arg=left"
});
```

## Keys and accounts needed

| What | Where to get it | Where it goes |
|---|---|---|
| Particle device ID | console.particle.io | Phone page (typed in, stored on the phone) |
| Particle access token | console.particle.io or `particle token create` | Phone page (typed in, never committed) |
| Initial State access key and bucket | initialstate.com | Particle webhook in console.particle.io |
| Blynk template and auth token | blynk.cloud | Photon 2 firmware or Blynk's Particle integration |

## Repo layout
```
firmware/        Photon 2 code (Particle Workbench or build.particle.io)
  src/main.cpp   setup/loop, cloud functions
  src/config.h   all pins and timing
  src/<part>.h/.cpp   one module per part (motors, drive, display, ... add checkin, medicine, sensors, etc.)
web/             phone vision and steering page (GitHub Pages)
  js/            one module per job (camera, detector, steering, particle, overlay, pad, app)
docs/            proposal, Fritzing file, wiring photos, developer documentation
```

## Build order
1. Drive and safety: motors, ultrasonic stop, drive function tested from console.particle.io.
2. Check-in: pulse sensor, OLED, RFID, DHT20, events to Initial State.
3. Compartments: medicine door servo, claw servo, LEDs.
4. Integrate: full check-in flow, alerts, Blynk controls, Fritzing diagram.
5. Phone navigation and polish: web page, reliability testing, videos and docs.

Status: phone navigation page and the `drive` function (motors + OLED) are built for the milestone. Ultrasonic stop is next.

## Code style
Match the student's other TAC 348 labs: short lowercase `//` comments above functions and groups of variables, `const` UPPER_CASE pins and timings (`PIN_` prefix for pins), `millis()` timing instead of `delay()`, no `/////` banner comments, `Serial.println("Setup complete")` at the end of setup.

## Testing tips
- Test each Particle function from console.particle.io before using the phone page.
- If the console works but the phone does not, the problem is the page (token, device ID or request format).
- Check the HC-SR04 echo divider with a multimeter before connecting it to D10.

## Final deliverables (from the course page)
Workbench project with firmware, screenshots of the dashboard and interface, technical walkthrough video, developer documentation for a future TAC 348 student, a 30–60 second highlight video, and a 10-minute in-person demo during the final exam slot.

## Sources
- Photon 2 datasheet: https://docs.particle.io/reference/datasheets/wi-fi/photon-2-datasheet/
- Particle cloud functions: https://docs.particle.io/reference/device-os/api/cloud-functions/particle-function/
- Course kit and prices: https://makingsmartdevices.com/kit.html
- Final project instructions: https://makingsmartdevices.com/assignments/project/final_project.html
