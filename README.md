# Home Check-In Robot

TAC 348 final project. A Photon 2 robot that drives to a person, checks their heart rate and room conditions, and brings water, snacks and medicine. Full plan, hardware and pin map: [CLAUDE.md](CLAUDE.md).

**Working so far (milestone part): phone navigation.** An iPhone on the robot finds a person with its camera and sends `forward` / `left` / `right` / `stop` to the Photon 2 through the Particle Cloud.

```
iPhone (Safari)                         Particle Cloud              Photon 2
camera -> COCO-SSD finds person -> POST /v1/devices/{id}/drive -> drive("left") -> motors + OLED
```

## Layout

```
firmware/                Photon 2 code (open this folder in Particle Workbench)
  src/main.cpp           setup, loop, "drive" cloud function
  src/config.h           pins and timing for the whole robot
  src/motors.h/.cpp      motors: forward, reverse, turn, stop helpers
  src/drive.h/.cpp       timed moves on top of motors, stop on their own
  src/obstacle.h/.cpp    hc-sr04 distance, blocks forward under 30 cm
  src/servos.h/.cpp      claw and door servos, "servo" cloud function
  src/display.h/.cpp     OLED: shows the last phone command
web/                     phone page (GitHub Pages)
  index.html, style.css
  js/app.js              ties it together: camera -> detect -> steer -> send
  js/camera.js           phone camera
  js/detector.js         COCO-SSD person detection
  js/steering.js         person position -> drive command
  js/tracker.js          follows the same person, searches the way they went
  js/particle.js         Particle Cloud calls + saved device ID/token
  js/overlay.js          draws the boxes over the video
  js/pad.js              arrow pad: hold an arrow to keep driving
  js/servos.js           open / close buttons for the servos
  js/config.js           thresholds to tune
docs/                    proposal, Fritzing file, photos (later)
```

## Setup

### 1. Firmware
1. Open `firmware/` in Particle Workbench, target **P2**, compile and flash. Or from a terminal: `particle flash <device-name> firmware`.
2. Test without the phone: console.particle.io → your device → **Functions** → `drive` → type `left` → Call. It should return `1`, and the OLED should show `left`.

### 2. Phone page
Safari only allows the camera on **https**, so host the page on GitHub Pages:
1. Push this folder to a GitHub repo.
2. Repo **Settings → Pages → Source: GitHub Actions**. The workflow in `.github/workflows/pages.yml` publishes `web/`.
3. Open `https://<username>.github.io/<repo>/` on the iPhone.

To try it on a laptop first (webcam, no robot needed): `cd web && python3 -m http.server 8000`, then open `http://localhost:8000`.

### 3. Device ID and token
Open **Particle settings** at the bottom of the page and paste:
- **Device ID**: already filled in with the robot's Photon 2 (`DEFAULT_DEVICE_ID` in `web/js/particle.js`).
- **Access token**: run `particle token create --expires-in 2592000` (lasts 30 days).

These are saved only on that phone (localStorage). **Never put a token in the code**, because the GitHub Pages site is public.

## Using it
1. **Start camera** (back camera by default; **Flip camera** switches).
2. Point it at someone. The person being followed gets a gold box, and the command shows at the bottom of the video.
3. Use the **Drive by hand** arrows to check that the robot responds. Tap for a short move, hold to keep going, let go to stop. Pressing an arrow turns off camera driving.
4. **Start driving** to send commands automatically. **Stop driving** sends `stop` right away.

Steering: left/right until the person is in the middle 30% of the frame, forward until they fill 60% of the height, then stop. Tune it in `web/js/config.js`.

Safety: every move only runs 600 ms (turns 200 ms, held arrows 1 s) on the robot, so if the phone loses connection the robot stops on its own. The ultrasonic sensor (A1 trig, D10 echo) stops forward driving when something is closer than 30 cm; turns and back still work so it can get out. Without the sensor plugged in, nothing is blocked.

## Troubleshooting
- **Console works but the phone doesn't:** the problem is on the page (token, device ID, or the device is offline). The error shows next to "Robot:".
- **Camera error:** the page has to be https (or localhost), and Safari needs camera permission (Settings → Safari → Camera).
- **Robot turns the wrong way:** flip `LEFT_DIRECTION` or `RIGHT_DIRECTION` in `firmware/src/config.h`.

## Sources
- COCO-SSD model: https://github.com/tensorflow/tfjs-models/tree/master/coco-ssd
- Particle cloud functions: https://docs.particle.io/reference/device-os/api/cloud-functions/particle-function/
- Particle Cloud API (calling a function): https://docs.particle.io/reference/cloud-apis/api/#call-a-function
- Photon 2 datasheet: https://docs.particle.io/reference/datasheets/wi-fi/photon-2-datasheet/
