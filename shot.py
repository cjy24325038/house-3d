import subprocess, sys, os, re, pathlib, shutil
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
BASE = pathlib.Path(r"C:/Users/周星星/WorkBuddy/2026-12-07-15-59-15/好房子三维可视化系统/index.html").as_uri()
OUT = pathlib.Path(r"C:/Users/周星星/WorkBuddy/2026-12-07-15-59-15/_shots"); OUT.mkdir(exist_ok=True)
name, query, budget = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "6000"
url = BASE + ("?" + query if query else "")
prof = OUT / ("prof_" + name); shutil.rmtree(prof, ignore_errors=True)
common = ["--headless=new", "--disable-gpu-sandbox", "--no-first-run", "--no-default-browser-check", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--allow-file-access-from-files",
          "--window-size=1600,900", "--user-data-dir=" + str(prof), "--virtual-time-budget=" + budget, "--hide-scrollbars"]
shot = OUT / (name + ".png")
r = subprocess.run([EDGE, *common, "--screenshot=" + str(shot), url], capture_output=True, text=True, timeout=240)
r2 = subprocess.run([EDGE, *common, "--dump-dom", url], capture_output=True, text=True, timeout=240, encoding="utf-8", errors="replace")
m = re.search(r'<div id="errlog"[^>]*>(.*?)</div>', r2.stdout, re.S)
err = m.group(1).strip() if m else "(no errlog found)"
fps = re.search(r'id="fps"[^>]*>(.*?)</span>', r2.stdout, re.S)
print("SHOT", shot, shot.exists())
print("FPS", fps.group(1) if fps else "?")
print("ERRLOG", err[:3000] if err else "EMPTY")
