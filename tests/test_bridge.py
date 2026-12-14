import asyncio
import json
import os
import pty
import select
import socket
import unittest

from websockets.asyncio.client import connect

from bridge.bridge import decode, main


class BridgeTest(unittest.IsolatedAsyncioTestCase):
    def test_bad_packet(self):
        for line in (b'boot', b'\xff', b'{}', b'{"x":0,"y":1,"fire":1}',
                     b'{"x":NaN,"y":1,"fire":true}'):
            self.assertIsNone(decode(line))

    async def test_roundtrip(self):
        master, slave = pty.openpty()
        self.addCleanup(os.close, master)
        self.addCleanup(os.close, slave)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        task = asyncio.create_task(main(os.ttyname(slave), port))
        try:
            await asyncio.sleep(.2)
            if task.done():
                await task
            async with connect(f"ws://127.0.0.1:{port}", origin="http://127.0.0.1:5173") as ws:
                silent = json.loads(await asyncio.wait_for(ws.recv(), 5))
                self.assertIn("no sensor data", silent["error"])
                os.write(master, b'{"error":"I2C read failed"}\n')
                self.assertEqual(json.loads(await asyncio.wait_for(ws.recv(), 2)), {"error":"I2C read failed"})
                os.write(master, b'boot\n{"x":1.5,"y":-2,"fire":true,"speed":256}\n')
                data = await asyncio.wait_for(ws.recv(), 2)
                self.assertEqual(json.loads(data), {"x":1.5, "y":-2, "fire":True})
                await ws.send("c")
                readable, _, _ = await asyncio.to_thread(select.select, [master], [], [], 2)
                self.assertTrue(readable)
                self.assertEqual(os.read(master, 1), b"c")
        finally:
            task.cancel()
            await asyncio.gather(task, return_exceptions=True)


if __name__ == "__main__":
    unittest.main()
