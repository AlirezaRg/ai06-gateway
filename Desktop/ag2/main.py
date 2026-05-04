from fastapi import FastAPI, WebSocket, WebSocketDisconnect
import uvicorn
import json
import base64
from io import BytesIO
from PIL import Image
import os
import pandas as pd

app = FastAPI()

PHOTO_DIR = "EnrollPhoto"
EXCEL_FILE = "Staff.xlsx"

os.makedirs(PHOTO_DIR, exist_ok=True)

connected_devices = {}

def make_filename(user_id):
    return f"LF{int(user_id):08d}.jpg"

def save_image(user_id, image_b64):
    try:
        data = base64.b64decode(image_b64)
        img = Image.open(BytesIO(data)).convert("RGB")

        path = os.path.join(PHOTO_DIR, make_filename(user_id))
        img.save(path, "JPEG", quality=90)

        print("IMAGE SAVED:", path)
        return make_filename(user_id)

    except Exception as e:
        print("IMAGE ERROR:", e)
        return None

def update_excel(user_id, name):
    try:
        if os.path.exists(EXCEL_FILE):
            df = pd.read_excel(EXCEL_FILE, engine="openpyxl")
        else:
            df = pd.DataFrame(columns=["ID", "Name"])

        df = df[df["ID"] != user_id]
        df.loc[len(df)] = [user_id, name]

        df.to_excel(EXCEL_FILE, index=False, engine="openpyxl")
        print("EXCEL UPDATED")

    except Exception as e:
        print("EXCEL ERROR:", e)

@app.get("/")
async def root():
    return {"status": "gateway running"}

# ---------------- HR ----------------
@app.websocket("/hr")
async def hr_socket(ws: WebSocket):

    await ws.accept()
    print("HR CONNECTED")

    try:
        while True:

            raw = await ws.receive_text()
            msg = json.loads(raw)

            print("HR:", msg)

            if msg.get("action") == "add_user":

                user_id = msg["personnel_id"]
                name = msg["name"]
                image = msg.get("image")

                filename = None
                if image:
                    filename = save_image(user_id, image)

                update_excel(user_id, name)

                # ارسال به همه دستگاه‌ها
                for sn, device_ws in connected_devices.items():
                    try:
                        await device_ws.send_text(json.dumps({
                            "cmd": "setuserinfo",
                            "userid": user_id,
                            "name": name,
                            "photo": filename
                        }))
                        print("SENT TO DEVICE:", sn)
                    except:
                        print("DEVICE ERROR:", sn)

                await ws.send_text(json.dumps({
                    "status": True,
                    "message": "user added"
                }))

            elif msg.get("action") == "delete_user":

                user_id = msg["personnel_id"]

                for sn, device_ws in connected_devices.items():
                    try:
                        await device_ws.send_text(json.dumps({
                            "cmd": "deleteuser",
                            "userid": user_id
                        }))
                        print("DELETE SENT:", sn)
                    except:
                        print("DEVICE ERROR:", sn)

                await ws.send_text(json.dumps({
                    "status": True,
                    "message": "user deleted"
                }))

            else:
                await ws.send_text(json.dumps({
                    "status": False,
                    "error": "unknown action"
                }))

    except WebSocketDisconnect:
        print("HR DISCONNECTED")


# ---------------- DEVICE (AI06) ----------------
@app.websocket("/ws")
async def device_socket(ws: WebSocket):

    await ws.accept()
    print("DEVICE CONNECTED")

    device_sn = None

    try:
        while True:

            raw = await ws.receive_text()
            msg = json.loads(raw)

            print("DEVICE:", msg)

            if msg.get("cmd") == "reg":

                device_sn = msg.get("sn")
                connected_devices[device_sn] = ws

                await ws.send_text(json.dumps({
                    "ret": "reg",
                    "result": True
                }))

                print("REGISTERED:", device_sn)

            elif msg.get("ret"):
                print("DEVICE RESPONSE:", msg)

    except WebSocketDisconnect:
        print("DEVICE DISCONNECTED")

        if device_sn and device_sn in connected_devices:
            del connected_devices[device_sn]


if __name__ == "__main__":

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=7788
    )