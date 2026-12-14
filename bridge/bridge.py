"""Local USB controller bridge. Python 3.10+."""
import argparse
import asyncio
import json
import math
import re
import subprocess
import time

import serial
from websockets.asyncio.server import broadcast, serve


def decode(line):
    try:
        data = json.loads(line)
        if not isinstance(data, dict):
            return
        for key in ("error", "status"):
            if isinstance(data.get(key), str):
                return {key: data[key][:150]}
        if not all(type(data[k]) in (int, float) and math.isfinite(data[k])
                   and abs(data[k]) <= 360 for k in ("x", "y")):
            return
        if type(data["fire"]) is bool:
            return {k: data[k] for k in ("x", "y", "fire")}
    except (ValueError, KeyError, OverflowError):
        return  # El cargador de arranque también escribe en el puerto.


async def main(port, ws_port, play=False):
    calibrate = asyncio.Event()
    clients = set()
    status = None

    def report(message):
        nonlocal status
        if status != message:
            status = message
            print(next(iter(message.values())), flush=True)
            broadcast(clients, json.dumps(message))

    async def client(socket):
        clients.add(socket)
        try:
            if status:
                await socket.send(json.dumps(status))
            async for command in socket:
                if command == "c":
                    calibrate.set()
        finally:
            clients.discard(socket)

    async def read_sensor():
        nonlocal status
        while True:
            try:
                # Mantener EN y BOOT liberados desde la apertura del USB.
                sensor = serial.Serial(baudrate=115200, timeout=0.25, write_timeout=1, exclusive=True)
                sensor.dtr = False
                sensor.rts = False
                sensor.port = port
                with sensor:
                    print(f"Reading from {port}", flush=True)
                    calibrate.clear()
                    last_packet = time.monotonic()
                    while True:
                        if calibrate.is_set():
                            sensor.write(b"c")
                            calibrate.clear()
                        line = await asyncio.to_thread(sensor.read_until, b"\n", 256)
                        message = decode(line) if line.endswith(b"\n") else None
                        if message:
                            last_packet = time.monotonic()
                            if "fire" in message:
                                status = None
                                broadcast(clients, json.dumps(message))
                            else:
                                report(message)
                        elif time.monotonic() - last_packet > 3:
                            report({"error": "USB connected but no sensor data. Check the firmware and press EN."})
            except (OSError, serial.SerialException) as exc:
                report({"error": "Serial port unavailable. Check USB and close Serial Monitor."})
                print(f"{exc}. Retrying in 2 seconds.", flush=True)
                await asyncio.sleep(2)

    origins = [re.compile(r"http://(?:localhost|127\.0\.0\.1)(?::\d+)?")]
    async with serve(client, "127.0.0.1", ws_port, origins=origins, max_size=32):
        print(f"WebSocket at ws://127.0.0.1:{ws_port}", flush=True)
        vite = subprocess.Popen(["vite", "--host", "127.0.0.1"]) if play else None
        try:
            await read_sensor()
        finally:
            if vite:
                vite.terminate()
                vite.wait()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", default="/dev/cu.usbserial-A50285BI")
    parser.add_argument("--ws-port", type=int, default=8765)
    parser.add_argument("--play", action="store_true", help="Start Vite alongside the controller bridge")
    args = parser.parse_args()
    try:
        asyncio.run(main(args.port, args.ws_port, args.play))
    except KeyboardInterrupt:
        pass
