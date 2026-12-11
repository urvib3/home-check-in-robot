# Home Check-In Robot

TAC 348 final project. A Photon 2 robot that drives to a person, checks their heart rate and room conditions, and brings water, snacks and medicine. Full plan, hardware and pin map: [CLAUDE.md](CLAUDE.md).

**Working so far (milestone part): phone navigation.** An iPhone on the robot finds a person with its camera and sends `forward` / `left` / `right` / `stop` to the Photon 2 through the Particle Cloud.

```
iPhone (Safari)                         Particle Cloud              Photon 2
camera -> COCO-SSD finds person -> POST /v1/devices/{id}/drive -> drive("left") -> motors
```

## Layout

```
firmware/                Photon 2 code (open this folder in Particle Workbench)
  src/main.cpp           setup and loop
  src/config.h           pins and settings for the whole robot
  src/cloud.h/.cpp       everything the page and dashboard talk to: "drive", "servo", "mission",
                         "led" functions, "status" variable, "dashboard" events
  src/drive.h/.cpp       motors: short timed moves that stop on their own (" hold", " slow")
  src/obstacle.h/.cpp    hc-sr04 distance, blocks forward under 30 cm
  src/servos.h/.cpp      gripper (2 servos): open / close each arm, holds its angle
  src/heart.h/.cpp       pulse sensor: finds heartbeats, averages bpm, and once it's steady
                         plays two notes up (good) or a clashing warning (bad) and sends it
                         to the dashboard (alert if outside 50-110 bpm)
  src/speaker.h/.cpp     beeps and short tunes in software (no pwm)
  src/led.h/.cpp         status led: light blue, flashing while looking, bright while going
web/                     phone page (GitHub Pages)
  index.html, style.css, logo.svg
  js/app.js              ties it together: missions, camera -> detect -> steer -> send, led
  js/vision.js           phone camera, COCO-SSD detection (people, bottles, cups), boxes on the video
  js/steering.js         target -> drive command, follows the same target, searches the way it went
  js/mission.js          what each mission looks for, which camera, when it's there
  js/controls.js         arrow pad (hold to keep driving) and gripper buttons
  js/heart.js            heart rate card, green / yellow / red
  js/particle.js         Particle Cloud calls and the status poll (device ID + built-in token)
  js/token.js            token, filled in at deploy from the PARTICLE_TOKEN secret
  js/config.js           thresholds to tune
dashboard/               particle webhook template that forwards "dashboard" events to initial state
docs/                    proposal, Fritzing file, photos (later)
```

## Setup

### 1. Firmware
1. Open `firmware/` in Particle Workbench, target **P2**, compile and flash. Or from a terminal: `particle flash <device-name> firmware`.
2. Test without the phone: console.particle.io → your device → **Functions** → `drive` → type `left` → Call. It should return `1` and the robot turns left briefly.

### 2. Phone page
Safari only allows the camera on **https**, so host the page on GitHub Pages:
1. Push this folder to a GitHub repo.
2. Repo **Settings → Pages → Source: GitHub Actions**. The workflow in `.github/workflows/pages.yml` publishes `web/`.
3. Open `https://<username>.github.io/<repo>/` on the iPhone.

To try it on a laptop first (webcam, no robot needed): `cd web && python3 -m http.server 8000`, then open `http://localhost:8000`.

### 3. Device ID and token
Nothing to type on the phone:
- **Device ID** is in `web/js/particle.js`.
- **Access token** goes in a repo secret once: `gh secret set PARTICLE_TOKEN` (paste a token from `particle token create`), then `gh workflow run pages.yml` to redeploy. The deploy writes it into `web/js/token.js`, which is empty in the repo.

The token is never in the code, but it is readable on the public site, so if it leaks delete it at build.particle.io and set a new secret.

### 4. Dashboard (Initial State)
The robot publishes a `dashboard` event with JSON data, ex: `{"heart_rate":72}`, `{"alert":"heart rate 130 is out of range"}`, `{"mission":"water"}`. A Particle webhook forwards it to Initial State, where each key becomes its own tile.
1. In Initial State, make a new stream bucket (ex: "Check-In Robot") and copy its **bucket key**, plus your **access key**.
2. Copy `dashboard/initialstate-webhook.json` to `dashboard/initialstate-webhook.local.json` (git ignores it) and paste both keys in.
3. The Photon is in product 45350, so the webhook goes on the product: `particle webhook create dashboard/initialstate-webhook.local.json --product 45350`.
4. Get a steady heart rate or start a mission, and the tiles show up in the bucket.

## Using it
Open the page on the **phone on the robot** and on a **laptop** (or a second phone).
1. On the robot's phone, press **Start camera**. That phone is now the robot's eyes: it does the driving for missions and keeps its screen on.
2. On either device, press a mission:
   - **Go to person**: uses the front (selfie) camera, finds a person (turns to look if no one is in view), drives up to them, and keeps following.
   - **Get water**: opens the gripper, switches to the back camera (the gripper is on the back), finds a bottle or cup, backs up to it, closes the gripper, then switches to the front camera and brings it to a person.
   - **Stop**: ends the mission and stops the motors.
   The laptop calls the `mission` cloud function, and the robot's phone picks it up from the `status` variable within about 1.5 s.
3. **Drive** arrows: tap for a short move, hold to keep going, let go to stop. Pressing an arrow ends any mission.
4. **Gripper**: open / close both arms.
5. **Heart rate**: green in range (50-110), yellow within 10 of it, red past that.
6. **Status LED** (blue leg of the RGB LED through 100 Ω to D1, common leg to GND): light blue normally, flashing while it looks for a person or water, bright blue while it goes to them, light blue again once it's there.
7. **Camera flip**: the button in the corner of the video switches front / back by hand.
8. **Debug** (closed by default): last command, what the camera sees, distance sensor, raw pulse sensor reading, and per-arm servo buttons and angles.

Steering: left/right until the target is near the middle, then forward. A person counts as close when their box is half the frame **wide** (height doesn't work: from the floor a standing person fills the frame top to bottom from a couple of meters away); the distance sensor stopping it at 30 cm also counts as there. Water (bottle, cup or glass) counts as close when its box is 45% of the frame tall and lined up with the gripper (within 7%). Near the target it switches to slow, short moves ("back slow"), waits for 3 lined-up frames in a row, gives one slow push back, then closes the gripper. If it can't find what it's looking for in 10 s, the mission ends. Detection is COCO-SSD mobilenet_v2. Tune it all in `web/js/config.js`.

Safety: every move only runs 600 ms (turns 200 ms, held arrows 1 s) on the robot, so if the phone loses connection the robot stops on its own. The ultrasonic sensor (A1 trig, D10 echo) stops forward driving when something is closer than 30 cm; turns and back still work so it can get out. Without the sensor plugged in, nothing is blocked.

## Troubleshooting
- **Console works but the phone doesn't:** the problem is on the page (missing PARTICLE_TOKEN secret, or the device is offline). The error shows under **Debug → Last command**.
- **Camera error:** the page has to be https (or localhost), and Safari needs camera permission (Settings → Safari → Camera).
- **Robot turns the wrong way:** flip `LEFT_DIRECTION` or `RIGHT_DIRECTION` in `firmware/src/config.h`.

## Sources
- COCO-SSD model: https://github.com/tensorflow/tfjs-models/tree/master/coco-ssd
- Particle cloud functions: https://docs.particle.io/reference/device-os/api/cloud-functions/particle-function/
- Particle Cloud API (calling a function): https://docs.particle.io/reference/cloud-apis/api/#call-a-function
- Photon 2 datasheet: https://docs.particle.io/reference/datasheets/wi-fi/photon-2-datasheet/
