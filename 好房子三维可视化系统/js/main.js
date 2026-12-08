/* main.js — 初始化渲染器、光照、天空、相机，主循环与拾取 */
(function(){
'use strict';
const App=window.App={devices:[],deviceMap:{},selected:null,W:null};
window.App=App;
App.select=function(d){if(App.selected===d)return;App.selected=d;App.W.highlight(d);UI.showDevice(d);};
App.init=function(){
  const container=document.getElementById('scene-container');
  const scene=App.scene=new THREE.Scene();scene.fog=new THREE.Fog(0xcfe6f7,70,230);
  const camera=App.camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,0.1,700);camera.rotation.order='YXZ';
  const _q=new URLSearchParams(location.search);
  // 参数既可从地址栏 ?xx=1 传入，也可由页面内 window.APP_FLAGS={xx:1} 预设（供双击打开的测试页使用）
  const _F=window.APP_FLAGS||{};
  const has=k=>_q.has(k)||!!_F[k];
  const RICH=has('rich');            // ?rich=1 恢复旧画质（MSAA + 大阴影图 + 高像素比）
  const NOAA=has('noaa');
  const NOSHADOW=has('noshadow');
  const renderer=App.renderer=new THREE.WebGLRenderer({
    antialias:!NOAA,
    // 默认走系统默认适配器：双显卡笔记本上强制 high-performance 会让绘制与合成落在不同 GPU，
    // 拖动/缩放时整屏闪白闪黑就是这个原因。?rich=1 可切回 high-performance。
    powerPreference:RICH?'high-performance':'default',
    // 保留绘制缓冲：避免浏览器在合成时机上与下一帧绘制抢跑，采到已被清空的画布（整屏白/黑闪）
    preserveDrawingBuffer:!RICH,
    // 不透明画布：透明画布要与页面背景做 alpha 合成，是整屏闪烁的高发配置
    alpha:false,stencil:false,desynchronized:false
  });
  // 像素比固定不变：拖动时切换 DPR 会重建画布帧缓冲（交换链），在部分显卡上表现为画面闪一下
  const DPR_CAP=+(_q.get('dpr')||_F.dpr||0)||1.35;
  const DPR=B.clamp(Math.min(devicePixelRatio||1,DPR_CAP),0.75,2);
  renderer.setPixelRatio(DPR);renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=!NOSHADOW;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  // 阴影贴图按需刷新（默认每帧重绘整套场景，是旋转卡顿的主要来源）
  const shadowFull=location.search.indexOf('shadowfull')>=0;
  renderer.shadowMap.autoUpdate=shadowFull;renderer.shadowMap.needsUpdate=true;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.localClippingEnabled=true;
  renderer.setClearColor(0xcfe6f7,1);   // 不透明清屏色：即便某一帧被清空，也是天空色而不是白/黑闪
  container.appendChild(renderer.domElement);
  // 天空
  const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{topColor:{value:new THREE.Color(0x3b7dd8)},bottomColor:{value:new THREE.Color(0xcfe6f7)},sunDir:{value:new THREE.Vector3(0,1,0)},sunI:{value:1}},
    vertexShader:'varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 topColor,bottomColor,sunDir;uniform float sunI;varying vec3 vP;void main(){vec3 d=normalize(vP);float h=smoothstep(-0.05,0.45,d.y);vec3 c=mix(bottomColor,topColor,h);float s=max(dot(d,normalize(sunDir)),0.);c+=vec3(1.,.95,.8)*pow(s,400.)*2.5*sunI;c+=vec3(1.,.85,.6)*pow(s,12.)*.22*sunI;gl_FragColor=vec4(c,1.);}'});
  const sky=App.sky=new THREE.Mesh(new THREE.SphereGeometry(400,32,16),skyMat);sky.frustumCulled=false;scene.add(sky);
  // 云层（Sprite 拼接的软云团，随天气改变颜色与浓度）
  const cloudTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');
    for(let i=0;i<16;i++){const x=40+Math.random()*176,y=52+Math.random()*40,r=18+Math.random()*34;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.55,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
  const clouds=App.clouds=new THREE.Group();scene.add(clouds);
  for(let i=0;i<11;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,opacity:.6,depthWrite:false,color:0xffffff}));sp.scale.set(B.rand(50,90),B.rand(18,30),1);sp.position.set(B.rand(-160,160),B.rand(40,66),B.rand(-160,160));clouds.add(sp);}
  // 光照：主光（太阳）+ 环境光（半球）+ 夜间补光
  const sun=App.sun=new THREE.DirectionalLight(0xfff4e0,3);sun.castShadow=true;sun.shadow.mapSize.set(RICH?2048:1536,RICH?2048:1536);sun.shadow.camera.left=-24;sun.shadow.camera.right=24;sun.shadow.camera.top=24;sun.shadow.camera.bottom=-24;sun.shadow.camera.near=1;sun.shadow.camera.far=160;sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.03;scene.add(sun);scene.add(sun.target);
  const hemi=new THREE.HemisphereLight(0xbfd9ff,0x9a8b73,1);scene.add(hemi);
  const moon=new THREE.DirectionalLight(0x6f86b8,0.4);moon.position.set(-20,30,10);scene.add(moon);
  // 补光：避免背光立面死黑（不投影，仅抬亮背光面）
  const fill=new THREE.DirectionalLight(0xb8cbe6,0.95);fill.position.set(14,16,26);scene.add(fill);
  App.lights={sun,hemi,moon,fill};
  // 世界
  const W=App.W=buildWorld(scene);Scen.init(W);Scen.initFX();
  // 构建标记：用于确认浏览器加载的是最新代码（不是缓存里的旧版本）
  window.APP_BUILD='1208b';
  (function(){const s=document.querySelector('#topbar .sub');const gl=renderer.getContext();const a=gl.getContextAttributes();
    if(s)s.textContent='以人为本的“好房子”数字孪生：安全 · 舒适 · 绿色 · 智慧  |  构建 '+window.APP_BUILD+(a.preserveDrawingBuffer?' · buf':'')+(a.antialias?' · aa':'')+(renderer.shadowMap.enabled?'':' · noshadow');})();
  // 相机控制
  const ctrl=App.ctrl=new CameraController(camera,renderer.domElement,e=>App.pick(e));
  camera.position.set(16,15,18);camera.lookAt(0,0.8,0);
  UI.init();
  applyDemoParams();
  addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
  setTimeout(()=>{const l=document.getElementById('loading');if(l){l.classList.add('hide');setTimeout(()=>l.remove(),700);}},400);
  const clock=new THREE.Clock();let frames=0,fpsT=0,uiT=0,shadowT=0,roofUser=true,labelsUser=true,frameNo=0,roofHidden=false;
  const origLayer=W.setLayer;W.setLayer=function(n,v){if(n==='labels'){labelsUser=v;W.g.labels.visible=v;return;}origLayer(n,v);};
  const origRoof=W.setRoof;W.setRoof=function(v){roofUser=v;W.g.roof.visible=v;};
  function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),0.05),now=performance.now()/1000;
    const dragging=!!ctrl._drag;
    ctrl.update(dt);sky.position.copy(camera.position);
    Scen.update(dt,now);W.update(dt,now);Scen.updateFX(dt,now);
    // 屋顶自动隐藏：进出用不同阈值（迟滞），避免视角停在边界附近时逐帧闪现
    const p=camera.position;
    const inFoot=Math.abs(p.x)<(roofHidden?6.9:6.6)&&Math.abs(p.z)<(roofHidden?5.5:5.2);
    const above=p.y>(roofHidden?3.15:3.45);
    const wantHide=above&&inFoot;
    if(wantHide!==roofHidden)roofHidden=wantHide;
    W.g.roof.visible=roofUser&&!roofHidden;
    W.g.labels.visible=labelsUser&&!(above&&W.g.roof.visible);
    // 房间标注随观察距离缩放，避免俯视近景时标签过大遮挡
    for(const l of W.g.labels.children){if(!l.isSprite)continue;if(l.userData.roofLabel){l.visible=W.g.roof.visible;continue;}l.userData.base||(l.userData.base=l.scale.clone());const d=p.distanceTo(l.position);l.scale.copy(l.userData.base).multiplyScalar(B.clamp(d/26,0.4,1));}
    // 阴影约 12Hz 刷新，拖动时暂停（肉眼几乎无差别，帧率提升明显）
    shadowT+=dt;frameNo++;
    if(!shadowFull&&!dragging&&(shadowT>0.08||frameNo<3)){shadowT=0;renderer.shadowMap.needsUpdate=true;}
    renderer.render(scene,camera);
    frames++;fpsT+=dt;if(fpsT>=1){const fps=Math.round(frames/fpsT);document.getElementById('fps').textContent=fps+' fps';document.getElementById('fps').style.color=fps>=25?'#2ecc71':'#e5484d';const f2=document.getElementById('fps2');if(f2)f2.textContent=fps;frames=0;fpsT=0;}
    uiT+=dt;if(uiT>=0.9&&!dragging){uiT=0;if(UI.chartMode)UI.tickChart();if(['comfort','green'].includes(UI.tab)&&!document.querySelector('#left-panel input:focus'))UI.refreshTab();
      const wf={晴:.45,多云:.95,阴:.95,雨:.9}[Scen.weather],cc={晴:0xffffff,多云:0xf2f4f7,阴:0xd2d6da,雨:0x9299a1}[Scen.weather];
      for(const s of App.clouds.children){s.material.opacity=wf;s.material.color.setHex(cc);s.position.x+=4;if(s.position.x>170)s.position.x=-170;}}
  }
  loop();
};
// URL 参数：可复现的演示入口（?view=living&time=15&wx=雨&tab=comfort&act=fire&wait=3）
function applyDemoParams(){const q=new URLSearchParams(location.search);if(![...q.keys()].length)return;const W=App.W;
  if(q.has('noload')){const l=document.getElementById('loading');l.classList.add('hide');setTimeout(()=>l.remove(),50);}
  if(q.get('time')){Scen.time=+q.get('time');UI.syncTime();}
  if(q.get('wx')){Scen.weather=q.get('wx');document.querySelectorAll('#weather-seg button').forEach(x=>x.classList.toggle('active',x.dataset.w===Scen.weather));document.getElementById('wx').textContent=Scen.weather;}
  if(q.get('tab')){const b=document.querySelector(`#modeTabs button[data-tab="${q.get('tab')}"]`);if(b)b.click();}
  if(q.get('view')){const p=PRESETS[q.get('view')];if(p){App.camera.position.set(...p.pos);App.ctrl.target.set(...p.target);App.camera.lookAt(App.ctrl.target);const off=App.camera.position.clone().sub(App.ctrl.target);App.ctrl.radius=off.length();App.ctrl.phi=Math.acos(B.clamp(off.y/App.ctrl.radius,-1,1));App.ctrl.theta=Math.atan2(off.x,off.z);App.ctrl.syncAngles();}}
  if(q.get('cam')==='roam')UI.setCamMode('roam');
  if(q.get('roam')){const[x,y,z,yaw]=q.get('roam').split(',').map(Number);UI.setCamMode('roam');App.ctrl.roamPos.set(x,y,z);App.ctrl.yaw=yaw||0;}
  const wait=+(q.get('wait')||0.3);const act=q.get('act');
  if(act)setTimeout(()=>{const[m,a]=act.split('-');try{
    if(m==='fire')Scen.fireStart();if(m==='fall')Scen.fallStart();if(m==='call')Scen.callStart(a||'卫生间');if(m==='gas')Scen.gasStart();if(m==='aq')Scen.aqStart();
    if(m==='flow')Scen.setFlow(a);if(m==='heat')Scen.setHeatMode(a==='activity'?'activity':'env',a);if(m==='activity')Scen.activityStart();if(m==='barrier')Scen.barrierStart();
    if(m==='scene')Scen.applyScene(a);if(m==='om')Scen.setOm(true);if(m==='fault')Scen.fault(a||'heatpump');if(m==='airflow'){W.setAllWindows(1);Scen.toggleAirflow(true);}
    if(m==='section'){W.setSection(true,a||'y',+(q.get('pos')||1.4));}if(m==='underground')W.setUnderground(true);if(m==='nofire'){}if(m==='win')W.setAllWindows(+a||1);
    if(m==='iso'){const d=App.deviceMap[a||'heatpump'];App.select(d);W.setIsolate(d);const f=W.focus(d);App.ctrl.flyTo(f.pos,f.target,1.2);}
    if(m==='viewdev'){const d=App.deviceMap[a];if(d){const f=W.focus(d);App.ctrl.flyTo(f.pos,f.target,1.2);App.select(d);}}
    if(q.get('ff')){const n=+q.get('ff');for(let i=0;i<n/0.05;i++){Scen.update(0.05,i*0.05);W.update(0.05,i*0.05);Scen.updateFX(0.05,i*0.05);}}
    // 演示参数模式：直接把视角飞行推进到终点（无头截图 / 一键复现时更确定）
    for(let i=0;i<80;i++)App.ctrl.update(0.05);
    for(const l of W.g.labels.children){if(!l.isSprite)continue;l.userData.base||(l.userData.base=l.scale.clone());l.scale.copy(l.userData.base).multiplyScalar(B.clamp(App.camera.position.distanceTo(l.position)/26,0.4,1));}
    if(UI.chartMode)UI.tickChart();
    if(q.get('dbg')){document.getElementById('errlog').textContent='DBG '+JSON.stringify({cam:App.camera.position.toArray().map(v=>+v.toFixed(1)),errs:window._errs.slice(0,3),calls:App.renderer.info.render.calls,tris:App.renderer.info.render.triangles,fps:document.getElementById('fps').textContent,meshes:(()=>{let n=0;App.scene.traverse(o=>{if(o.isMesh)n++;});return n;})(),fa:App.deviceMap.freshair.state,pmLiving:+Scen.env.living.pm.toFixed(1),pmN:Scen.pmHist.length,simT:+(Scen.simT||0).toFixed(1),flags:Scen.flags,water:Scen.water,flow:Scen.flowMode,energy:Scen.energy,time:+Scen.time.toFixed(2),living:Scen.env.living,ach:Scen.ach,iso:!!W._iso,actVis:W.activity.mesh.visible,actMax:+W.activity.max.toFixed(2),actAlpha:(()=>{const d=W.activity.canvas.getContext('2d').getImageData(0,0,W.activity.pw,W.activity.ph).data;let t=0;for(let i=3;i<d.length;i+=4)t+=d[i];return t;})(),heat:W.heatMode,pos:W.activity.mesh.position.toArray()});}
    UI.refreshTab();}catch(e){console.error(e);window._errs.push('ACT '+act+' '+e.message);}},wait*1000);
}
// 拾取：点击构件 → 查找绑定的设备/信息
App.pick=function(e){const r=App.renderer.domElement.getBoundingClientRect();const ndc=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
  const rc=new THREE.Raycaster();rc.setFromCamera(ndc,App.camera);const hits=rc.intersectObjects(App.scene.children,true);
  for(const h of hits){if(h.object.isSprite||h.object.isPoints||h.object.isLine)continue;let o=h.object,d=null;while(o){if(o.userData&&(o.userData.dev||o.userData.info)){d=o.userData.dev||Object.assign({id:null,controls:[],state:{},object:o},o.userData.info);break;}o=o.parent;}
    if(d){App.select(d);return;}}
  App.select(null);};
window.addEventListener('DOMContentLoaded',()=>{try{App.init();}catch(err){console.error(err);document.getElementById('loading').innerHTML='<div style="color:#ff6b6b;font-size:14px;max-width:520px;text-align:left;white-space:pre-wrap">初始化失败：'+err.message+'\n'+(err.stack||'')+'</div>';}});
})();
