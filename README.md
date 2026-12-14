![Tongue Snap! A blue chameleon catches a fly in a burst of light](docs/tongue-snap.png)

# Tongue Snap!

Turn your wrist to aim a blue chameleon at a fly. When the reticle turns green, give the controller a short, sharp flick in the air. The tongue shoots toward the spot you were aiming at **before** the flick.

Play in a browser with a mouse, a touchscreen, or a homemade **ESP32 motion controller**. The controller runs over USB. The game and the Python bridge run locally on your Mac.

[Quick start](#quick-start) · [How to play](#how-to-play) · [Levels and victory](#levels-and-victory) · [Wiring](#wiring) · [Firmware](#firmware) · [Connect the controller](#connect-the-controller) · [Calibration](#calibration) · [Troubleshooting](#troubleshooting) · [Development](#development)

## Quick start

For a first game, all you need is Node.js 22.12 or later, npm, and a browser with WebGL 2. Run these commands in Terminal. If you already have the project, start with `npm ci` in the repository root.

```sh
git clone https://github.com/Marta-Barea/esp32-motion-controller.git
cd esp32-motion-controller
npm ci
npm run dev
```

Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/) or the address Vite prints if that port is busy. Keep Terminal open. For later mouse-only sessions, run `npm run dev`.

**Already set up the hardware and Python environment?** Stop any previous game and bridge processes with **Ctrl+C**, then run `npm run controller` to start both together.

### How to play

Select **Play**, press **Space**, or flick the ESP32 once to start. Catch **three flies per level** to complete all **five levels**. There is no timer or limit on attempts. The counter shows catches in the current level, and the five bars track your progress through the game.

| Input | Aim | Launch the tongue |
| --- | --- | --- |
| Mouse | Move the pointer in the clearing to the right of the chameleon | Press **Space** or click |
| Touchscreen | Drag to move the reticle | Lift your finger |
| ESP32 | Turn left or right and tilt the front edge up or down | Give the controller a short, sharp flick in the air |

A catch only counts if the extending tongue tip touches the fly's body. A flash marks contact, the fly sticks to the tip, and the score increases when it reaches the mouth. On a miss, the fly dodges with a warm trail and the chameleon looks at the camera. Try aiming just short of the fly to see the difference.

With the ESP32, the fly moves more slowly. Get close and the green reticle will follow it briefly. You still choose when to strike.

To **record a demo**, frame your hand and the screen together. Click the full-screen button, then press **H** to hide the score, buttons, and hints. The reticle stays visible. Press **H** again to bring the interface back. Click or press a key once to enable browser audio.

## Levels and victory

Catch **three flies** to advance. The forest changes color as the fly picks up speed and changes its flight pattern. Each screenshot shows the level number and catch count in the upper left. Select an image to see it at full size.

<table>
  <tr>
    <td width="55%"><a href="docs/levels/level-1.jpg"><img src="docs/levels/level-1.jpg" alt="Level 1 in the blue forest. The green reticle tracks the fly above the chameleon." /></a></td>
    <td>
      <strong>1 · First Flight</strong>
      <p>The fly drifts slowly through the blue clearing and takes wide turns. Use this level to get a feel for the controller.</p>
      <strong>Try it</strong> — Turn your wrist until the reticle turns green, then give the controller one short flick.
    </td>
  </tr>
  <tr>
    <td><a href="docs/levels/level-2.jpg"><img src="docs/levels/level-2.jpg" alt="Level 2 in a cyan forest. The tongue reaches toward a fly low on the right." /></a></td>
    <td>
      <strong>2 · Sway</strong>
      <p>The fly rises and dips in a wider arc. Here it has dropped almost level with the branch.</p>
      <strong>Try it</strong> — Tilt the front edge down gently. Aim near the bottom of the dip, just before the fly climbs again.
    </td>
  </tr>
  <tr>
    <td><a href="docs/levels/level-3.jpg"><img src="docs/levels/level-3.jpg" alt="Level 3 in a violet forest. Sparks mark a sideways catch as the tongue starts to retract." /></a></td>
    <td>
      <strong>3 · Zigzag</strong>
      <p>The fly doubles back from side to side. Aiming too far ahead can leave the tongue on the wrong side of a turn.</p>
      <strong>Try it</strong> — Hold the reticle near the middle of the zigzag and flick as the fly crosses it.
    </td>
  </tr>
  <tr>
    <td><a href="docs/levels/level-4.jpg"><img src="docs/levels/level-4.jpg" alt="Level 4 in a teal forest. The fly leaves an orange trail as it dodges a missed shot." /></a></td>
    <td>
      <strong>4 · Full Speed</strong>
      <p>The fly accelerates in short bursts. The orange streak in this shot marks a dodge after a miss. You keep the two flies you already caught.</p>
      <strong>Try it</strong> — Let the burst pass, then line up the next shot as the fly slows down.
    </td>
  </tr>
  <tr>
    <td><a href="docs/levels/level-5.jpg"><img src="docs/levels/level-5.jpg" alt="Level 5 in a magenta forest. The tongue strikes the final fly high on the right with two catches on the counter." /></a></td>
    <td>
      <strong>5 · Star Storm</strong>
      <p>The fastest fly combines sudden reversals, bursts of speed, and changes in height. This is the last strike of the game.</p>
      <strong>Try it</strong> — Follow the fly with small wrist movements. Once the reticle locks on, flick before the next turn.
    </td>
  </tr>
</table>

### Victory

The counter still reads **2/3** in the last shot above. As soon as the fly reaches the chameleon's mouth, the fifteenth catch ends the game. A jeweled crown lands on the chameleon's head, five stars light up, and confetti falls as the fanfare plays.

[![The crowned chameleon celebrates under falling confetti. The victory screen shows 15 flies, 94% accuracy, and the replay button.](docs/levels/victory.jpg)](docs/levels/victory.jpg)

**Accuracy** covers all five levels. The miss in level four was the only one in this run. That makes 15 catches in 16 attempts, or **94%** after rounding.

- **Play again** with **Replay**, **Space**, or another flick after the fanfare. You start at level one and keep your controller calibration.
- **Return to the title** with **Back to title** or **Escape**.

## Wiring

### Parts

| Quantity | Component | Used for |
| --- | --- | --- |
| 1 | ESP32 development board with an ESP-WROOM-32 module and USB-C | Reads the sensor, detects gestures, and sends USB serial data |
| 1 | GY-521 breakout with an MPU-6050 | Measures acceleration and angular velocity on three axes each |
| 1 | Full-size solderless breadboard | Holds both boards together so they move as one |
| 4 | Male-to-male jumper wires | Power, ground, and the two I²C signals |
| 1 | USB-C data cable | Powers the ESP32 and connects its serial port to the Mac |

### Breadboard layout

**Unplug USB before wiring.** Hold the breadboard vertically with **A** on the left and **J** on the right. The drawing shows the assembly from above. The row numbers are examples. Check the printed pin labels on both boards before connecting power.

1. Place the **GY-521** near the top with its components facing up and its eight pins in **I**. In the example, `INT` is at I9 and `VCC` is at I16.
2. Seat the **ESP32** across the center channel with its headers in **A** and **I** and its USB-C port pointing down. The example uses rows 46–60.
3. Plug **both ends of each jumper into J**. Each hole in J connects to the pin immediately beside it in I on the same numbered row. Leave the red and blue power rails unused.

[![Vertical A–J breadboard with the GY-521 in I, ESP32 in A and I, four jumpers in J, and enlarged pin views](docs/wiring.svg)](docs/wiring.svg)

| GY-521 | Jumper holes shown | ESP32 | Wire | Purpose |
| --- | --- | --- | --- | --- |
| `VCC` | J16 ↔ J60 | `3V3` | Orange | 3.3 V supply |
| `GND` | J15 ↔ J59 | `GND` | White | Common ground |
| `SCL` | J14 ↔ J47 | `D22` / `GPIO 22` | Blue | I²C clock |
| `SDA` | J13 ↔ J50 | `D21` / `GPIO 21` | Yellow | I²C data |

Leave `XCL`, `XDA`, `AD0`, and `INT` open. The drawing uses the pin order of a [30-pin ESP32 DevKit V1](https://www.circuitstate.com/wp-content/uploads/2022/12/ESP32-DevKit-V1-Pinout-r0.1-CIRCUITSTATE-Electronics.pdf) and a [GY-521](https://elkim.no/wp-content/uploads/2020/08/DATASHEET-gy-521_mpu-6050_3-axis_gyroscope_and_acceleration_sensor_en.pdf#page=7) rotated so its header is on the right and `VCC` is at the bottom. If your board has a different pin order, move the jumpers to match the labels.

The Mac powers the ESP32 over USB-C. The ESP32 supplies 3.3 V to the sensor. The prototype confirmed the GY-521 at I²C address **`0x68`**.

## Firmware

### Upload with Arduino IDE on macOS

Uploading replaces the program on the ESP32. Save a copy first if you need to keep it. Stop the Python bridge and close any open serial monitors before uploading.

1. Install Arduino IDE 2. In **Settings → Additional Boards Manager URLs**, add the [Espressif stable package index](https://espressif.github.io/arduino-esp32/package_esp32_index.json). See the [Arduino-ESP32 installation guide](https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html) for the full setup.
2. Open **Boards Manager** and install **esp32 by Espressif Systems**. This project was compiled with version **3.3.11**. The core includes the `Wire` library. The sketch reads the MPU-6050 registers directly.
3. Open [Mando.ino](firmware/Mando/Mando.ino). Keep [Motion.h](firmware/Mando/Motion.h) in the same directory.
4. Connect the board. Select **ESP32 Dev Module** for the generic board used here. On the prototype, **Tools → Port** showed `/dev/cu.usbserial-A50285BI`. Run `ls /dev/cu.*` to find yours.
5. Set **Upload Speed** to **115200** for this setup and click **Upload**. The board restarts when the upload finishes.

<details>
<summary>Optional command-line tools and backup procedure</summary>

With the Espressif core installed, you can compile the sketch from the repository root without writing to the board.

```sh
arduino-cli compile --fqbn esp32:esp32:esp32 firmware/Mando
```

The prototype used Arduino CLI 1.5.1 and esptool 5.3.1. Before replacing the original program, we identified the chip, read the full 4 MB flash, and verified the backup. The commands below assume esptool 5 is on your path. Check the detected size first. Use a fresh private directory for each backup and keep the binary out of Git.

```sh
PORT=/dev/cu.usbserial-A50285BI
esptool --port "$PORT" flash-id
```

For a **4 MB ESP32**, the following reads all 4,194,304 bytes. Keeping the board in the bootloader between the read and verification prevents the previous application from updating its stored settings in between.

```sh
BACKUP_DIR=$(mktemp -d "$HOME/esp32-backup.XXXXXX")
esptool --port "$PORT" --baud 115200 --after no-reset read-flash 0x0 0x400000 "$BACKUP_DIR/flash.bin"
esptool --port "$PORT" --before no-reset verify-flash 0x0 "$BACKUP_DIR/flash.bin"
```

Check for a matching digest before proceeding. Espressif documents [reading flash](https://docs.espressif.com/projects/esptool/en/latest/esp32/esptool/basic-commands.html) and [verifying a flash image](https://docs.espressif.com/projects/esptool/en/latest/esp32/esptool/advanced-commands.html).

</details>

### Test the sensor before opening the game

Open **Serial Monitor** at **115200 baud** and press **EN** to see startup. Hold the board still in a comfortable playing position for about a second.

The firmware reports sensor detection at `0x68`, calibration progress, the measured gravity and gyro offsets, and readiness. The game also translates messages from earlier Spanish-language firmware, so you can keep using an already programmed controller. Once ready, the serial stream contains one JSON object per line. A typical idle sample looks like this.

```json
{"x":0.12,"y":-0.18,"speed":0.7,"impact":0.02,"fire":false}
```

| Check | Expected result |
| --- | --- |
| Send lowercase `c` while holding still | After 100 stable samples, `x` and `y` return close to zero. |
| Turn slowly left and right | `x` changes. Positive values move the reticle right with the default profile. |
| Raise and lower the front edge | `y` changes. Positive values move the reticle up with the default profile. |
| Turn smoothly without a flick | `fire` stays false. |
| Give the board a short flick in the air | One line carries `"fire":true`. Pause scrolling to find it. |

**Close Serial Monitor and Serial Plotter before starting the bridge.** Only one process should own the USB serial port at a time.

## Connect the controller

From the repository root, install the bridge dependencies once with Python 3.10 or later.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r bridge/requirements.txt
```

Choose the command that fits your session. The original `npm run mando` command still works as an alias for `npm run controller`.

| Situation | Command |
| --- | --- |
| Start the game and bridge together | `npm run controller` |
| Start both with a different serial port | `npm run controller -- --port /dev/cu.YOUR_PORT` |
| Vite is already running in another terminal | `.venv/bin/python bridge/bridge.py --port /dev/cu.usbserial-A50285BI` |
| Use a different WebSocket port | `npm run controller -- --ws-port 8766` and open [the game with port 8766](http://127.0.0.1:5173/?ws=8766) |

Open the address printed by Vite. The input button in the upper right switches to **ESP32** when valid measurements arrive. Click it to play with the mouse while the board stays plugged in. Click the same button again to resume automatic detection.

If the USB connection drops, the game falls back to the mouse. The bridge retries the port every two seconds and the browser retries the WebSocket every three seconds. Stop each running command with **Ctrl+C**.

## Calibration

Start with the sensor facing up and the USB cable slack. Turn your wrist as if pointing at the fly. Sliding the breadboard flat across the desk will barely change the aim.

| Control | What it does |
| --- | --- |
| **C** or **Recenter** in the bottom bar | Resets the neutral position and accumulated turn. Keep the controller still until **Ready** appears. |
| **Set up axes** in the bottom bar | Opens the four-position axis setup. |
| **Space** during setup | Saves the current position. **Escape** cancels setup. |
| **X** or **Y** | Reverses just the horizontal or vertical axis. |
| **Reset to defaults** inside setup | Restores the default axis profile. |

**If aiming feels diagonal**, select **Set up axes**. Save four comfortable positions in order with **Space**. Start at the center, then aim right, up, and down. Return to center between directions. The last position teaches the game how far you comfortably tilt down and how much the controller turns sideways during the tilt. The browser saves your profile locally.

**Following a low fly** takes a small movement. The default profile reaches the bottom at about **5.5° down**. The upper and side ranges remain **14° up** and **16° left or right**. With some grips, pointing down produces almost the same sensor readings as turning right. For a low fly, the game compares both possible aim positions and favors the closer one. Wait for **Flick now!** before you strike.

## How a flick becomes a catch

```text
GY-521  ── I²C ──▶  ESP32  ── USB serial ──▶  Python bridge  ── WebSocket ──▶  Three.js
         0x68                  115200 baud                     127.0.0.1:8765
```

1. **Measure motion.** The ESP32 starts I²C with `Wire.begin(21, 22)`, checks the sensor identity, and samples at approximately 100 Hz. The [MPU-6050](https://cdn.sparkfun.com/assets/a/4/6/8/e/MPU_6050.pdf) is configured for ±2 g and ±500°/s. A complementary filter combines the accelerometer and gyroscope. Horizontal aim combines turning and side tilt. Vertical aim follows pitch.
2. **Detect the flick.** The firmware compares acceleration vectors 30 ms apart. Their difference in g is `impact`. A fast turn on the selected gyro axis can lower the impact threshold, but rotation alone cannot trigger a shot. The signed angular velocity in degrees per second is `speed`.
3. **Preserve the aim.** On a flick, the firmware retrieves the aim from about **120 ms earlier** and holds it for **460 ms**. This keeps the wrist movement from redirecting the tongue.
4. **Send input.** The board sends roughly 50 samples per second and immediately reports a shot between regular samples. The bridge forwards `x`, `y`, and `fire` to local browser clients, relays status and error messages, and sends the calibration command `c` back to the board. The diagnostic fields stay on the serial side.
5. **Resolve contact.** The browser smooths small movements and assists tracking near the target. All input modes call the same `point` and `fire` actions. The game checks the moving tip against the moving fly between frames. The wings, glow, and reticle do not score a hit.

### Tune the gesture

Edit [Motion.h](firmware/Mando/Motion.h) and upload again to change these settings. Start by comparing `impact` while aiming with the peaks from a few deliberate flicks.

| Setting | Default | Effect |
| --- | --- | --- |
| `IMPACT` | `0.53` g | Raise it for accidental shots or lower it for missed flicks. |
| `AXIS` | `1` | Gyro axis that assists the flick. X = 0, Y = 1, Z = 2. |
| `SIGN` | `1` | Switch to `-1` if the intended flick produces a negative speed peak. |
| `THRESHOLD` | `210` °/s | At this speed in the chosen direction, the required impact drops to 78% of its normal value. |
| `COOLDOWN` | `650` ms | Minimum time between shots. Eight consecutive quiet readings are also required to rearm. |

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| No USB serial device appears | Compare `ls /dev/cu.*` before and after plugging in. Try a USB data cable and another port. |
| Upload stays at “Connecting” | Close the bridge and serial tools. Hold **BOOT**, press and release **EN**, then release **BOOT**. Retry at 115200 baud. See [Espressif's troubleshooting guide](https://docs.espressif.com/projects/esptool/en/latest/esp32/troubleshooting.html). |
| The board appears on USB but sends no measurements | Open Serial Monitor at 115200 and press **EN**. Verify that the controller sketch is running and calibration finishes. |
| The sensor is missing at `0x68` or drops out when moving | Unplug USB. Check the breadboard rows, common ground, 3.3 V, SDA on 21, SCL on 22, and loose jumpers. The firmware retries detection. |
| The game stays in mouse mode | Click the input button to see the connection status. Check that the Python bridge is running and that no serial monitor is holding the port. |
| The reticle drifts or sticks to an edge | Press **C** in your playing position. The gyroscope can accumulate horizontal drift. Repeat axis setup if the directions still feel crossed. |
| A flick works in Serial Monitor but not in the browser | Close the monitor, start the bridge, and check the **ESP32** indicator. Use the same WebSocket port on both ends. |

## Development

### Tools and project files

| Area | Tools used | Source |
| --- | --- | --- |
| Browser game | JavaScript modules, Three.js 0.186.1, WebGL 2, Web Audio | [Entry point](src/main.js) · [Game rules](src/game.js) · [Controls](src/controls.js) · [Motion mapping](src/pad.js) · [Menus and score](src/presentation.js) |
| Character and scene | Procedural geometry, skin and bark shaders, an original generated forest backdrop | [Chameleon](src/chameleon.js) · [Forest](src/forest.js) · [Effects](src/action.js) · [Geometry](src/shapes.js) · [Crown and confetti](src/victory.js) |
| Local development and build | Node.js, npm, Vite 7.3.6 | [Scripts and dependencies](package.json) |
| Controller | Arduino C++, Wire, Arduino-ESP32 3.3.11, Arduino CLI, esptool | [Sketch](firmware/Mando/Mando.ino) · [Motion filter](firmware/Mando/Motion.h) |
| USB and WebSocket bridge | Python, pySerial 3.5, websockets 14–16 | [Bridge](bridge/bridge.py) · [Dependencies](bridge/requirements.txt) |
| Verification | Node test runner, Python unittest with a virtual serial port, Clang++, Chrome and Playwright | [Tests](tests/) |

The cover is a [1920 × 1080 gameplay capture](docs/tongue-snap.png) with custom title lettering. We used Chrome and Playwright to capture the contact frame and check the score. The [level gallery](#levels-and-victory) shows a browser playthrough with simulated ESP32 input. View the [opening screen with the ESP32 connected](docs/intro.png), [gameplay with the level counter](docs/captura.png), [victory screen](docs/victory.png), or [scalable wiring diagram](docs/wiring.svg).

### Run the checks

After installing the JavaScript and Python dependencies, run the following from the project root. The C++ test uses the macOS command-line developer tools.

```sh
npm test
npm run build
.venv/bin/python -m unittest discover -s tests
clang++ -std=c++17 tests/motion.cpp -o /tmp/tongue-snap-motion && /tmp/tongue-snap-motion
```

These checks cover moving-target collisions, scoring, level transitions, victory, replay, misses, aim assistance, axis calibration, downward reach, gesture detection, and the serial-to-WebSocket round trip. They run without a physical controller. The production web build goes into `dist/`.

We tested the game with an ESP32-D0WD-V3 with 4 MB of flash and an FT232R USB serial adapter. The GY-521 responded at `0x68`. The bridge delivered about 50 measurements per second, including real wrist gestures. Test your own grip and wiring with the [sensor checks](#test-the-sensor-before-opening-the-game).

## License

[GNU General Public License v3.0](LICENSE)
