# -*- coding: utf-8 -*-
"""CDP screencast 探测拖动视角时的闪烁。单线程 pump 处理 ws，避免线程冲突。"""
import subprocess, time, json, urllib.request, base64, os, sys, threading, io, shutil, queue
import websocket
from PIL import Image

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
BASE = "file:///C:/Users/周星星/WorkBuddy/2026-12-07-15-59-15/好房子三维可视化系统/index.html"
OUT = r"C:/Users/周星星/WorkBuddy/2026-12-07-15-59-15/_probe"
PORT = 9412

query = sys.argv[1] if len(sys.argv) > 1 else "noload=1&view=overview"
mode = sys.argv[2] if len(sys.argv) > 2 else "drag"
N = int(sys.argv[3]) if len(sys.argv) > 3 else 80

os.makedirs(OUT, exist_ok=True)
prof = os.path.join(OUT, "prof")
shutil.rmtree(prof, ignore_errors=True)
url = BASE + ("?" + query if query else "")

USE_GPU = os.environ.get("GPUPROBE","0")=="1"
args = [EDGE, "--headless=new", "--no-first-run", "--no-default-browser-check",
        "--ignore-gpu-blocklist"]
if not USE_GPU:
    args += ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
args += ["--allow-file-access-from-files", "--window-size=1280,780", "--hide-scrollbars",
         "--remote-debugging-port=%d" % PORT, "--user-data-dir=" + prof, url]
proc = subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

ws_url = None
for _ in range(80):
    try:
        data = json.load(urllib.request.urlopen("http://127.0.0.1:%d/json/list" % PORT, timeout=1))
        pages = [t for t in data if t.get("type") == "page" and "index.html" in t.get("url", "")]
        if pages:
            ws_url = pages[0]["webSocketDebuggerUrl"]; break
    except Exception:
        pass
    time.sleep(0.25)
if not ws_url:
    print("NO_PAGE"); proc.kill(); sys.exit(1)

ws = websocket.create_connection(ws_url, timeout=30)
ws.settimeout(0.5)

mid = [0]
resp = {}
frames = []
ack_q = []
cv = threading.Condition()

def pump():
    while True:
        try:
            msg = ws.recv()
        except websocket.WebSocketTimeoutException:
            msg = None
        except Exception:
            break
        if msg:
            try:
                m = json.loads(msg)
            except Exception:
                m = None
            if m:
                if "id" in m:
                    resp[m["id"]] = m
                elif m.get("method") == "Page.screencastFrame":
                    p = m["params"]
                    frames.append((time.time(), base64.b64decode(p["data"])))
                    ack_q.append(p["sessionId"])
        with cv:
            cv.notify_all()
        # 发送 ack（必须在 pump 线程里发，保持单线程写）
        while ack_q:
            sid = ack_q.pop(0)
            mid[0] += 1
            try: ws.send(json.dumps({"id": mid[0], "method": "Page.screencastFrameAck", "params": {"sessionId": sid}}))
            except Exception: pass

threading.Thread(target=pump, daemon=True).start()

def cmd(method, params=None, timeout=10):
    mid[0] += 1
    i = mid[0]
    ws.send(json.dumps({"id": i, "method": method, "params": params or {}}))
    t0 = time.time()
    while time.time() - t0 < timeout:
        if i in resp:
            return resp.pop(i)
        time.sleep(0.01)
    return {}

cmd("Page.enable")
cmd("Runtime.enable")
time.sleep(2.0)

cmd("Page.startScreencast", {"format": "png", "quality": 85, "maxWidth": 900, "everyNthFrame": 1})
time.sleep(0.5)

# 逐帧记录相机状态，用于判断画面是不是"相机在抖"而不是渲染在闪
cmd("Runtime.evaluate", {"expression": """
window._rec=[];window._recOn=true;
(function tick(){requestAnimationFrame(tick);
 if(window._recOn){const p=App.camera.position;window._rec.push([performance.now()|0,
 +p.x.toFixed(4),+p.y.toFixed(4),+p.z.toFixed(4),
 +App.ctrl.theta.toFixed(5),+App.ctrl.thetaS.toFixed(5),+App.ctrl.radius.toFixed(4),+App.ctrl.radiusS.toFixed(4),
 App.renderer.info.render.calls,App.renderer.info.render.triangles]);if(window._rec.length>1200)window._rec.shift();}
})();"""})

if mode == "drag":
    cmd("Input.dispatchMouseEvent", {"type": "mousePressed", "x": 640, "y": 400, "button": "left", "clickCount": 1, "buttons": 1})
    for i in range(N):
        x = 640 + (i % 40) * 6
        y = 400 + (i % 15) * 3
        cmd("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": x, "y": y, "button": "left", "buttons": 1})
        time.sleep(0.014)
    cmd("Input.dispatchMouseEvent", {"type": "mouseReleased", "x": 720, "y": 430, "button": "left", "clickCount": 1, "buttons": 0})
else:
    time.sleep(N * 0.016)

time.sleep(1.0)
cmd("Page.stopScreencast")
r = cmd("Runtime.evaluate", {"expression":
    "JSON.stringify({errs:(window._errs||[]).slice(0,5),fps:(document.getElementById('fps')||{}).textContent,pr:App.renderer.getPixelRatio(),calls:App.renderer.info.render.calls,tris:App.renderer.info.render.triangles,lvl:(App.renderer.info.render.frame)})",
    "returnByValue": True})
val = r.get("result", {}).get("result", {}).get("value")
rec = cmd("Runtime.evaluate", {"expression": "window._recOn=false;JSON.stringify(window._rec.slice(-160))", "returnByValue": True})
recm = rec.get("result", {}).get("result", {}).get("value")

try: ws.close()
except Exception: pass
proc.kill()

print("FRAMES", len(frames))
print("EVAL", val)

if recm:
    rows = json.loads(recm)
    print("CAM ROWS", len(rows))
    # 相邻帧相机位移
    big = []
    for i in range(1, len(rows)):
        a, b = rows[i - 1], rows[i]
        d = ((b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2 + (b[3] - a[3]) ** 2) ** 0.5
        big.append((round(d, 4), b[0] - a[0]))
    big.sort(reverse=True)
    print("MAX CAM STEP", big[:6])
    steps = [x[0] for x in big]
    print("CAM STEP median/max", sorted(steps)[len(steps) // 2], max(steps))
    # 角度是否来回震荡（theta 变化符号反复）
    dth = [round(rows[i][4] - rows[i - 1][4], 5) for i in range(1, len(rows))]
    flip = sum(1 for i in range(1, len(dth)) if dth[i] * dth[i - 1] < 0)
    print("THETA FLIPS", flip, "of", len(dth) - 1)
    print("THETA SERIES", " ".join(str(x) for x in [round(r[4], 3) for r in rows[::4]]))
    print("CALLS SERIES", " ".join(str(r[8]) for r in rows[::4]))
    print("SAMPLE ROW", rows[-1])

stat = []
for i, (t, png) in enumerate(frames):
    im = Image.open(io.BytesIO(png)).convert("L")
    px = list(im.getdata())
    mean = sum(px) / len(px)
    hist = {}
    sample = px[::53]
    for v in sample:
        hist[v] = hist.get(v, 0) + 1
    top = max(hist.values()) / max(1, len(sample))
    stat.append((i, round(t - frames[0][0], 3), round(mean, 1), round(top, 2)))

print("SERIES", " ".join(str(s[2]) for s in stat))

jumps = []
for i in range(1, len(stat) - 1):
    prev = (stat[i - 1][2] + stat[i + 1][2]) / 2
    if abs(stat[i][2] - prev) > 8:
        jumps.append((stat[i][0], stat[i][2], round(prev, 1)))
print("JUMPS", jumps)
print("BLANK", [(s[0], s[2], s[3]) for s in stat if s[3] > 0.9 or s[2] < 12])

for idx, mean, prev in jumps[:8]:
    if idx < len(frames):
        p = os.path.join(OUT, "jump_%03d.png" % idx)
        open(p, "wb").write(frames[idx][1])
        print("saved", p)
for k in (0, len(frames) // 2, len(frames) - 1):
    if 0 <= k < len(frames):
        p = os.path.join(OUT, "f_%03d.png" % k)
        open(p, "wb").write(frames[k][1])
