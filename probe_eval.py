# -*- coding: utf-8 -*-
"""启动页面并执行一段 JS，打印结果（用于读取 WebGL/渲染器实际属性）。"""
import subprocess, time, json, urllib.request, os, sys, threading, shutil
import websocket

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
BASE = "file:///C:/Users/周星星/WorkBuddy/2026-12-07-15-59-15/好房子三维可视化系统/index.html"
OUT = r"C:/Users/周星星/WorkBuddy/2026-12-07-15-59-15/_probe"
PORT = 9420

arg1 = sys.argv[1]
expr = sys.argv[2]
if arg1.endswith(".html") or arg1.startswith("file://"):
    BASE = arg1 if arg1.startswith("file://") else "file:///"+arg1.replace("\\","/")
    query = ""
else:
    query = arg1
os.makedirs(OUT, exist_ok=True)
prof = os.path.join(OUT, "prof3"); shutil.rmtree(prof, ignore_errors=True)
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
        if pages: ws_url = pages[0]["webSocketDebuggerUrl"]; break
    except Exception: pass
    time.sleep(0.25)
ws = websocket.create_connection(ws_url, timeout=30); ws.settimeout(0.4)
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
def cmd(method, params=None, timeout=15):
    mid[0] += 1; i = mid[0]
    ws.send(json.dumps({"id": i, "method": method, "params": params or {}}))
    t0 = time.time()
    while time.time() - t0 < timeout:
        if i in resp: return resp.pop(i)
        time.sleep(0.01)
    return {}
cmd("Runtime.enable"); cmd("Page.enable")
time.sleep(2.6)
r = cmd("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": True})
print(json.dumps(r.get("result", {}).get("result", {}), ensure_ascii=False)[:4000])
proc.kill()
