# -*- coding: utf-8 -*-
"""逐帧记录 draw calls / 拖动标志 / 阴影刷新标志，判断拖动中是否仍在重绘阴影。"""
import subprocess, time, json, urllib.request, os, sys, threading, shutil
import websocket

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
BASE = "file:///C:/Users/周星星/WorkBuddy/2026-12-07-15-59-15/好房子三维可视化系统/index.html"
OUT = r"C:/Users/周星星/WorkBuddy/2026-12-07-15-59-15/_probe"
PORT = 9413

query = sys.argv[1] if len(sys.argv) > 1 else "noload=1&view=overview"
os.makedirs(OUT, exist_ok=True)
prof = os.path.join(OUT, "prof2"); shutil.rmtree(prof, ignore_errors=True)

args = [EDGE, "--headless=new", "--no-first-run", "--no-default-browser-check",
        "--ignore-gpu-blocklist", "--allow-file-access-from-files",
        "--window-size=1280,780", "--hide-scrollbars",
        "--remote-debugging-port=%d" % PORT, "--user-data-dir=" + prof,
        BASE + ("?" + query if query else "")]
proc = subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

ws_url = None
for _ in range(80):
    try:
        data = json.load(urllib.request.urlopen("http://127.0.0.1:%d/json/list" % PORT, timeout=1))
        pages = [t for t in data if t.get("type") == "page" and ".html" in t.get("url", "")]
        if pages:
            ws_url = pages[0]["webSocketDebuggerUrl"]; break
    except Exception:
        pass
    time.sleep(0.25)

ws = websocket.create_connection(ws_url, timeout=30); ws.settimeout(0.5)
mid = [0]; resp = {}

def pump():
    while True:
        try: msg = ws.recv()
        except websocket.WebSocketTimeoutException: continue
        except Exception: break
        try: m = json.loads(msg)
        except Exception: continue
        if "id" in m: resp[m["id"]] = m

threading.Thread(target=pump, daemon=True).start()

def cmd(method, params=None, timeout=10):
    mid[0] += 1; i = mid[0]
    ws.send(json.dumps({"id": i, "method": method, "params": params or {}}))
    t0 = time.time()
    while time.time() - t0 < timeout:
        if i in resp: return resp.pop(i)
        time.sleep(0.01)
    return {}

cmd("Page.enable"); cmd("Runtime.enable")
time.sleep(2.0)

cmd("Runtime.evaluate", {"expression": """
window._diag=[];
(function(){const R=App.renderer;const orig=R.render.bind(R);
R.render=function(s,c){const nm=R.shadowMap.needsUpdate?1:0;const dr=App.ctrl._drag?1:0;
 orig(s,c);
 window._diag.push([performance.now()|0,dr,R.info.render.calls,nm]);
 if(window._diag.length>900)window._diag.shift();};})();
"""})

# 静止 1.2s
time.sleep(1.2)
cmd("Runtime.evaluate", {"expression": "window._diagMark=window._diag.length"})

# 拖动
cmd("Input.dispatchMouseEvent", {"type": "mousePressed", "x": 640, "y": 400, "button": "left", "clickCount": 1, "buttons": 1})
for i in range(50):
    cmd("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": 640 + (i % 30) * 5, "y": 400 + (i % 11) * 4, "button": "left", "buttons": 1})
    time.sleep(0.02)
cmd("Input.dispatchMouseEvent", {"type": "mouseReleased", "x": 700, "y": 420, "button": "left", "buttons": 0})
time.sleep(0.6)

r = cmd("Runtime.evaluate", {"expression": "JSON.stringify({mark:window._diagMark,rows:window._diag.slice(-260)})", "returnByValue": True})
val = json.loads(r["result"]["result"]["value"])
rows = val["rows"]; mark = val["mark"]
print("ROWS", len(rows), "MARK", mark)
idle = rows[:max(0, mark - (len(rows) - mark))] if mark else []
print("first15", rows[:15])
print("---")
drag_rows = [x for x in rows if x[1] == 1]
print("DRAG FRAMES", len(drag_rows))
print("DRAG sample", drag_rows[:10])
print("DRAG calls min/max", (min([x[2] for x in drag_rows]) if drag_rows else None), (max([x[2] for x in drag_rows]) if drag_rows else None))
print("DRAG needsUpdate count", sum(x[3] for x in drag_rows))
idle_rows = [x for x in rows if x[1] == 0]
print("IDLE calls min/max/avg", min([x[2] for x in idle_rows]), max([x[2] for x in idle_rows]), round(sum(x[2] for x in idle_rows) / len(idle_rows), 1))
print("IDLE needsUpdate count", sum(x[3] for x in idle_rows), "of", len(idle_rows))
print("FRAME GAPS", [rows[i][0] - rows[i - 1][0] for i in range(1, min(40, len(rows)))])
proc.kill()
