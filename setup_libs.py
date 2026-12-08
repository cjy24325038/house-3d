import urllib.request, os
base = r"C:/Users/周星星/WorkBuddy/2026-12-07-15-59-15/好房子三维可视化系统"
for sub in ["lib", "js", "css"]:
    os.makedirs(os.path.join(base, sub), exist_ok=True)
targets = {
 "three.min.js": ["https://registry.npmmirror.com/three/0.158.0/files/build/three.min.js",
                  "https://unpkg.com/three@0.158.0/build/three.min.js",
                  "https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js"],
 "echarts.min.js": ["https://registry.npmmirror.com/echarts/5.4.3/files/dist/echarts.min.js",
                    "https://unpkg.com/echarts@5.4.3/dist/echarts.min.js",
                    "https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js"],
}
for name, urls in targets.items():
    out = os.path.join(base, "lib", name)
    for u in urls:
        try:
            req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
            data = urllib.request.urlopen(req, timeout=60).read()
            open(out, "wb").write(data)
            print("OK", name, len(data), u)
            break
        except Exception as e:
            print("FAIL", u, e)
