import asyncio
import websockets
import json
import base64

LINUX_IP = "your-ip"

IMAGE_PATH = "mohammad.jpg"   

def encode_image(path):

    with open(path, "rb") as f:
        return base64.b64encode(f.read()).decode()

async def send():

    uri = f"ws://{LINUX_IP}:7788/hr"

    async with websockets.connect(uri) as ws:

        image_b64 = encode_image(IMAGE_PATH)

        payload = {
            "action": "add_user",
            "personnel_id": 1002,
            "name": "mohammad zamani",
            "image": image_b64
        }

        await ws.send(json.dumps(payload))

        response = await ws.recv()
        print("Server:", response)

asyncio.run(send())