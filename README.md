# “好房子”三维可视化系统

课程大作业 2：围绕**安全 / 舒适 / 绿色 / 智慧**四类核心特征的住宅三维可视化系统。
Three.js + ECharts 纯前端实现，**双击即运行，无需安装、无需服务器、无网络依赖**。

## 快速运行

| 平台 | 操作 |
| --- | --- |
| Windows | 双击 `好房子三维可视化系统\启动.bat`，或直接双击 `好房子三维可视化系统\index.html` |
| macOS / Linux | 直接双击 `好房子三维可视化系统/index.html`（或用 Chrome 打开） |

浏览器要求：Chrome / Edge / 现代 Firefox（需 WebGL2）。窗口建议 ≥ 1440×900。

> 也可以在项目根目录执行 `python -m http.server 8080`，浏览器访问 `http://localhost:8080/好房子三维可视化系统/index.html`。

## 获取代码

仓库地址：<https://github.com/cjy24325038/house-3d>

```bash
git clone https://github.com/cjy24325038/house-3d.git
```

或仓库页面右上角 **Code → Download ZIP**，解压后进入 `好房子三维可视化系统` 目录。

## 目录

```
好房子三维可视化系统/
├── index.html        系统入口
├── 启动.bat          Windows 一键启动
├── README.md         完整说明（功能清单 / 交互 / 技术实现 / 演示参数）
├── css/style.css
├── js/               11 个模块（建模、人物、特效、仿真、场景、UI）
└── lib/              three.min.js（r158）、echarts.min.js（5.4.3）本地依赖
```

完整功能说明、一键复现 URL 参数见 [`好房子三维可视化系统/README.md`](好房子三维可视化系统/README.md)。

## 演示入口

打开后顶部切换「安全 / 舒适 / 绿色 / 智慧 / 分层查看」，左侧面板点击对应演示按钮。也可用 URL 参数直接复现：

```
index.html?act=fire&ff=3&tab=safety          # 火灾疏散
index.html?act=activity&ff=45&tab=comfort    # 活动热力图
index.html?act=flow-water&ff=8&view=tank&tab=green   # 雨水回用
```
