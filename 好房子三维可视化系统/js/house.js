/* house.js — 世界骨架：房间定义、室外环境、住宅主体结构（墙体/门窗/阳台/屋顶光伏/雨水系统） */
(function(){
'use strict';
const FY=0.05, WH=3.0, WT=0.2;
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
window.dev=function(o){
  const d=Object.assign({status:'normal',statusMsg:'正常',state:{},controls:[],maint:'最近维护：2026-11-18'},o);
  d.setStatus=(s,msg)=>{d.status=s;d.statusMsg=msg||({normal:'正常',warn:'预警',fault:'故障'})[s]||s;
    if(d.led)B.setLed(d.led,s);
    if(d.sprite)d.sprite.material.color.setHex(B.statusColor[s]||0x2ecc71);
    if(App.selected===d&&window.UI)UI.showDevice(d);};
  d.setState=(p,silent)=>{Object.assign(d.state,p);if(d.onState)d.onState(d);if(!silent&&App.selected===d&&window.UI)UI.showDevice(d);};
  App.devices.push(d);App.deviceMap[d.id]=d;
  if(d.object)d.object.traverse(m=>{m.userData.dev=d;});
  return d;};
window.info=function(obj,data){obj.traverse(m=>{m.userData.info=data;});return data;};

window.buildWorld=function(scene){
  const W=App.W={FY,WH,rooms:[],doors:{},windows:{},lights:{},g:{},walls:[],curtains:{},vents:[],sprinklers:[],smoke:{},presence:{},envSensors:{},routeNodes:{},heat:{}};
  const G=W.g;
  for(const k of ['structure','furniture','devices','people','outdoor','labels','roof','effects']){G[k]=new THREE.Group();G[k].name=k;scene.add(G[k]);}
  const S=G.structure,O=G.outdoor,L=G.labels,R=G.roof;

  // ============================== 房间 ==============================
  const ROOMS=[
    {id:'living',name:'客厅',bounds:[-5.8,-4.3,-1.1,0.8],floor:'wood'},
    {id:'kitchen',name:'厨房',bounds:[-5.8,1.0,-1.1,4.3],floor:'tile'},
    {id:'bath',name:'卫生间',bounds:[-0.9,-4.3,1.9,-1.6],floor:'nonslip'},
    {id:'hall',name:'玄关走廊',bounds:[-0.9,-1.4,1.9,4.3],floor:'tile'},
    {id:'master',name:'主卧',bounds:[2.1,-4.3,5.8,-0.1],floor:'wood'},
    {id:'child',name:'次卧',bounds:[2.1,0.1,5.8,4.3],floor:'wood'},
    {id:'balcony',name:'阳台',bounds:[-6,-6.4,-1,-4.5],floor:'tile'},
  ];
  for(const r of ROOMS){const[x0,z0,x1,z1]=r.bounds;r.cx=(x0+x1)/2;r.cz=(z0+z1)/2;r.w=x1-x0;r.d=z1-z0;r.area=r.w*r.d;r.vol=r.area*WH;W.rooms.push(r);}
  W.roomAt=(x,z)=>W.rooms.find(r=>x>=r.bounds[0]&&z>=r.bounds[1]&&x<=r.bounds[2]&&z<=r.bounds[3])||null;
  // 疏散路网节点 (x,z)
  Object.assign(W.routeNodes,{kitchenC:[-3.5,2.6],kitchenDoor:[-3.7,0.9],livingC:[-3.5,-0.5],livingS:[-3.5,-2.5],bathC:[0.75,-3.0],bathDoor:[0.75,-1.5],
    hallS:[0.8,-0.6],hallC:[0.5,0.6],hallN:[0.5,2.2],masterC:[3.6,-2.0],masterDoor:[2.0,-0.85],childC:[3.6,2.2],childDoor:[2.0,2.05],exit:[0.5,4.5],outside:[0.5,6.5],safe:[1.5,9.0],livingHall:[-1.0,-0.85],hallW:[0.2,-0.85]});
  W.routeEdges=[['kitchenC','kitchenDoor'],['kitchenDoor','livingC'],['livingC','livingS'],['livingC','livingHall'],['livingHall','hallW'],['hallW','hallS'],['hallW','hallC'],['hallS','hallC'],['bathDoor','hallS'],['bathC','bathDoor'],['hallC','hallN'],['masterC','masterDoor'],['masterDoor','hallS'],['masterDoor','hallC'],['childC','childDoor'],['childDoor','hallN'],['hallN','exit'],['exit','outside'],['outside','safe']];

  // ============================== 室外环境 ==============================
  const grass=B.plane(120,120,B.mat('grass',60,60),0,0,0);grass.name='ground';O.add(grass);W.ground=grass;
  const soil=new THREE.Mesh(new THREE.BoxGeometry(40,0.1,40),B.mat('soil',20,20,{color:0x7a5a38}));soil.position.set(0,-2.6,0);soil.visible=false;O.add(soil);W.soil=soil;
  O.add(B.plane(1.6,7.0,B.mat('paver',2,9),0.5,0.012,8.0));
  O.add(B.plane(1.2,4.5,B.mat('paver',1.5,5),6.9,0.012,0.5));
  O.add(B.plane(30,3.5,B.mat('asphalt',15,2),0,0.008,14));
  const ramp=new THREE.Mesh(new THREE.BoxGeometry(1.5,0.03,1.1),B.mat('concrete',1.5,1));ramp.rotation.x=-0.045;ramp.position.set(0.5,0.028,4.95);ramp.receiveShadow=true;O.add(ramp);
  info(ramp,{name:'无高差坡道',category:'舒适',desc:'入户无台阶，坡度 1:20，方便轮椅、婴儿车及老人通行。'});
  {const pm=B.solid(0x8a8f96,{roughness:.6}),rm=B.solid(0x5b6068),fence=new THREE.Group();
   const seg=(x1,z1,x2,z2)=>{const len=Math.hypot(x2-x1,z2-z1),n=Math.round(len/2);for(let i=0;i<=n;i++){const t=i/n;fence.add(B.box(0.08,0.9,0.08,pm,x1+(x2-x1)*t,0,z1+(z2-z1)*t));}
     for(const y of[0.35,0.75]){const r=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x2-x1)||0.04,0.05,Math.abs(z2-z1)||0.04),rm);r.position.set((x1+x2)/2,y+0.025,(z1+z2)/2);r.castShadow=true;fence.add(r);}};
   seg(-10,12,-0.5,12);seg(1.5,12,11,12);seg(-10,-10,11,-10);seg(-10,-10,-10,12);seg(11,-10,11,12);O.add(fence);
   info(fence,{name:'庭院栅栏',category:'室外',desc:'住宅庭院围护，保障私密与安全。'});}
  const leafM=B.solid(0x3e8f2e,{roughness:.9}),leaf2=B.solid(0x5aa63a,{roughness:.9}),trunkM=B.solid(0x5a3b1e,{roughness:.95});
  function tree(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);g.add(B.cyl(0.12*s,0.18*s,2.2*s,trunkM,0,0,0,10));
    g.add(B.sph(1.3*s,leafM,0,2.9*s,0),B.sph(1.0*s,leaf2,0.7*s,2.4*s,0.3*s),B.sph(0.9*s,leafM,-0.6*s,2.5*s,-0.4*s),B.sph(0.8*s,leaf2,0.1*s,3.6*s,-0.1*s));g.rotation.y=Math.random()*6;O.add(g);
    info(g,{name:'乔木',category:'室外',desc:'落叶乔木，夏季遮阳、降低西晒与周边温度。'});return g;}
  tree(-8.6,-8,1.1);tree(9.2,-7.4,0.9);tree(-9.2,6.5,1);tree(9.3,9.5,1.15);tree(-8.4,10.2,0.8);tree(4,-8.6,0.7);
  for(const[x,z]of[[-5.6,-7.3],[-4.4,-7.4],[-2.6,-7.3],[-1.4,-7.4],[1.5,-7.2],[3.2,-7.3],[5.2,-7.2]]){const b=B.sph(0.55,leaf2,x,0.35,z);b.scale.set(1.2,0.75,1);O.add(b);info(b,{name:'灌木绿化',category:'室外',desc:'雨水灌溉的庭院绿化，可调节微气候。'});}
  for(const[x,z]of[[-7.5,-3],[-7.5,4],[8.6,-4],[3.5,7.5]]){const sp=B.cyl(0.03,0.04,0.25,B.solid(0x2f9e44,{metalness:.5}),x,0,z,8);O.add(sp);W.sprinklers.push(sp);info(sp,{name:'喷灌喷头',category:'绿色',desc:'由雨水蓄水池供水，用于绿化灌溉。'});}
  {const lp=new THREE.Group();lp.position.set(2.2,0,9.5);lp.add(B.cyl(0.05,0.07,4,B.solid(0x444a52,{metalness:.6}),0,0,0));lp.add(B.box(0.5,0.12,0.25,B.solid(0x333),-0.3,3.9,0));const glow=B.box(0.42,0.03,0.18,B.emissive(0xfff2cc,0.1),-0.3,3.86,0);lp.add(glow);O.add(lp);W.streetGlow=glow;
   const lamp=new THREE.PointLight(0xffe8b8,0,26,1.6);lamp.position.set(-0.3,3.8,0);lamp.castShadow=false;lp.add(lamp);W.streetLamp=lamp;
   const mb=new THREE.Group();mb.position.set(1.9,0,10.5);mb.add(B.cyl(0.03,0.03,1.0,B.solid(0x555),0,0,0,8));mb.add(B.box(0.3,0.25,0.45,B.solid(0x1c7ed6,{metalness:.4}),0,1.0,0));O.add(mb);info(mb,{name:'信箱',category:'室外',desc:'入户信箱。'});}
  // 空气源热泵外机
  {const g=new THREE.Group();g.position.set(7.0,0,-1.4);g.add(B.box(0.95,0.72,0.38,B.solid(0xe9ecef,{roughness:.4}),0,0.05,0));
   const fan=new THREE.Mesh(new THREE.TorusGeometry(0.24,0.02,8,32),B.solid(0x333));fan.position.set(0,0.42,0.2);g.add(fan);
   const blades=new THREE.Group();blades.position.copy(fan.position);for(let i=0;i<4;i++){const b=B.boxC(0.42,0.02,0.05,B.solid(0x9aa0a6),0,0,0);b.rotation.z=i*Math.PI/2;blades.add(b);}g.add(blades);
   for(const s of[-1,1])g.add(B.box(0.1,0.05,0.4,B.solid(0x555),s*0.38,0,0));
   const pipe=B.cyl(0.02,0.02,1.1,B.solid(0xd9d9d9),-0.55,0.1,0,8);pipe.rotation.z=Math.PI/2;g.add(pipe);O.add(g);
   const led=B.led(0.38,0.72,0.2,0x2ecc71,0.025);g.add(led);W.heatPumpBlades=blades;W.heatPumpG=g;
   W.heatPump=dev({id:'heatpump',name:'空气源热泵',category:'绿色',room:'室外',desc:'从空气中吸热制取生活热水与冬季采暖，能效比 COP≈3.5，比电热水器节能 60% 以上。',object:g,led,state:{on:true},controls:[{type:'toggle',key:'on',label:'运行'}],onState:d=>B.setLed(led,d.state.on?0x2ecc71:0x868e96)});}
  // 逆变器 / 储能电池
  {const g=new THREE.Group();g.position.set(6.13,1.25,1.0);g.add(B.boxC(0.12,0.6,0.45,B.solid(0xf1f3f5,{roughness:.4}),0,0,0));const scr=B.boxC(0.01,0.12,0.2,B.emissive(0x15aabf,0.8),0.065,0.1,0);g.add(scr);const led=B.led(0.07,0.2,0.15,0x2ecc71,0.02);g.add(led);O.add(g);
   W.inverter=dev({id:'inverter',name:'光伏逆变器',category:'绿色',room:'室外',desc:'将光伏板直流电转换为 220V 交流电，MPPT 跟踪最大功率点。',object:g,led,state:{},controls:[]});}
  {const g=new THREE.Group();g.position.set(6.65,0,2.2);g.add(B.box(0.5,1.15,0.75,B.solid(0xf8f9fa,{roughness:.4}),0,0,0));g.add(B.boxC(0.01,0.9,0.6,B.solid(0xdee2e6),0.255,0.6,0));const bar=B.boxC(0.01,0.7,0.08,B.emissive(0x2ecc71,0.9),0.262,0.1,-0.2);g.add(bar);O.add(g);
   W.battery=dev({id:'battery',name:'储能电池 10kWh',category:'绿色',room:'室外',desc:'磷酸铁锂储能柜，白天储存光伏余电，晚间供家庭使用，减少峰时购电。',object:g,state:{soc:60},controls:[]});W.batteryBar=bar;}
  // 雨水蓄水池（地下）+ 过滤 + 水泵
  {const g=new THREE.Group();g.position.set(8.8,0,3.3);
   g.add(B.boxC(2.8,1.7,2.0,B.solid(0x9aa3ad,{roughness:.6}),0,-1.05,0));
   const water=new THREE.Mesh(new THREE.BoxGeometry(2.7,1,1.9),new THREE.MeshStandardMaterial({color:0x2f8fd9,transparent:true,opacity:.75,roughness:.2}));water.position.y=-0.7;g.add(water);
   const lidM=B.mat('concrete',3,2);lidM.transparent=true;lidM.opacity=0.32;lidM.depthWrite=false;g.add(B.box(3.0,0.12,2.2,lidM,0,-0.2,0));
   const filt=B.boxC(0.4,0.5,0.4,B.solid(0x4a5560),-1.0,0.05,-0.6);g.add(filt);
   const pumpG=new THREE.Group();pumpG.position.set(0.9,0.05,0.5);pumpG.add(B.cyl(0.14,0.14,0.35,B.solid(0x1c7ed6,{metalness:.5}),0,0,0,16));g.add(pumpG);const pled=B.led(0.14,0.3,0.1,0x2ecc71,0.03);pumpG.add(pled);
   O.add(g);W.tankWater=water;W.tankG=g;
   info(filt,{name:'雨水过滤器',category:'绿色',desc:'弃流过滤装置，去除初期雨水中树叶、灰尘等杂质。'});
   W.pump=dev({id:'pump',name:'雨水回用水泵',category:'绿色',room:'庭院地下',desc:'将蓄水池中的雨水输送至绿化喷灌与道路冲洗。',object:pumpG,led:pled,state:{on:false},controls:[{type:'toggle',key:'on',label:'运行'}],onState:d=>B.setLed(pled,d.state.on?0x2ecc71:0x868e96)});
   W.tankInfo=info(g,{name:'雨水蓄水池 (5m³)',category:'绿色',desc:'埋地式蓄水池，收集屋面雨水，经沉淀过滤后回用于绿化灌溉、道路冲洗。'});}
  {const pm=B.solid(0xd8d8d8,{roughness:.5}),g=new THREE.Group();g.add(B.cyl(0.05,0.05,3.9,pm,6.35,0,4.7,10));
   const hp=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,2.3,10),pm);hp.rotation.z=Math.PI/2;hp.position.set(7.5,-0.9,4.7);g.add(hp);
   const hp2=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,1.4,10),pm);hp2.rotation.x=Math.PI/2;hp2.position.set(8.6,-0.9,4.0);g.add(hp2);O.add(g);
   info(g,{name:'雨落管',category:'绿色',desc:'将屋面雨水导入地下蓄水池。'});}

  // ============================== 住宅主体 ==============================
  const mWall=B.mat('wall',1,1);
  const slab=B.box(12.4,0.35,9.4,B.mat('concrete',12,9,{color:0xcfd2d6}),0,-0.3,0);S.add(slab);
  info(slab,{name:'住宅基础底板',category:'结构',desc:'钢筋混凝土筏板基础，埋深 0.3m。'});
  for(const r of ROOMS){if(r.id==='balcony')continue;const f=B.plane(r.w,r.d,B.mat(r.floor,r.w,r.d,{roughness:r.floor==='wood'?0.55:0.3}),r.cx,FY,r.cz);f.name='floor_'+r.id;S.add(f);r.floorMesh=f;
    info(f,{name:r.name+' · 地面',category:'结构',desc:`${r.name}地面，面积 ${r.area.toFixed(1)} m²。`});}

  function wall(x1,z1,x2,z2,openings=[],opts={}){
    const h=opts.h||WH,t=opts.t||WT,horizontal=(z1===z2);
    const len=horizontal?Math.abs(x2-x1):Math.abs(z2-z1),start=horizontal?Math.min(x1,x2):Math.min(z1,z2);
    const cx=(x1+x2)/2,cz=(z1+z2)/2,g=new THREE.Group();
    const ops=openings.map(o=>Object.assign({},o,{at:(horizontal?o.x:o.z)-start})).sort((a,b)=>a.at-b.at);
    const segs=[];let cur=0;
    for(const o of ops){const a=o.at-o.w/2,b=o.at+o.w/2;if(a>cur+0.01)segs.push({a:cur,b:a,y0:0,y1:h});
      if(o.y0>0)segs.push({a,b,y0:0,y1:o.y0});if(o.y1<h)segs.push({a,b,y0:o.y1,y1:h});cur=b;}
    if(cur<len-0.01)segs.push({a:cur,b:len,y0:0,y1:h});
    for(const s of segs){const L=s.b-s.a,Hh=s.y1-s.y0;if(L<=0.001||Hh<=0.001)continue;const mid=start+(s.a+s.b)/2;
      const geo=new THREE.BoxGeometry(horizontal?L:t,Hh,horizontal?t:L);let mesh;
      if(opts.ext){const inner=B.mat('wall',L,Hh),ext=B.mat('wallOut',L/2,Hh/2),end=B.solid(0xd9cfbd);let mats;
        if(horizontal){const isS=cz<0;mats=[end,end,end,end,isS?inner:ext,isS?ext:inner];}else{const isW=cx<0;mats=[isW?inner:ext,isW?ext:inner,end,end,end,end];}
        mesh=new THREE.Mesh(geo,mats);}else mesh=new THREE.Mesh(geo,mWall);
      mesh.position.set(horizontal?mid:cx,s.y0+Hh/2,horizontal?cz:mid);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);}
    S.add(g);W.walls.push(g);return g;}
  const wn={name:'外墙',category:'结构',desc:'200mm 保温隔热外墙，外贴面砖、内保温层，传热系数 K=0.35 W/(m²·K)。'},wi={name:'内墙',category:'结构',desc:'200mm 隔墙，内填隔声棉，满足卧室隔声要求。'};
  info(wall(-6,-4.5,6,-4.5,[{x:-5.1,w:1.0,y0:0.9,y1:2.4},{x:-3.2,w:2.0,y0:0,y1:2.4},{x:4.0,w:2.0,y0:0.9,y1:2.4}],{ext:true}),Object.assign({name:'南外墙'},wn));
  info(wall(-6,4.5,6,4.5,[{x:-4.0,w:2.0,y0:1.1,y1:2.4},{x:0.5,w:1.0,y0:0,y1:2.1},{x:4.0,w:2.0,y0:0.9,y1:2.4}],{ext:true}),Object.assign({name:'北外墙'},wn));
  info(wall(-6,-4.5,-6,4.5,[{z:-2.5,w:2.0,y0:0.9,y1:2.4}],{ext:true}),Object.assign({name:'西外墙'},wn));
  info(wall(6,-4.5,6,4.5,[{z:-2.5,w:2.0,y0:0.9,y1:2.4},{z:2.5,w:2.0,y0:0.9,y1:2.4}],{ext:true}),Object.assign({name:'东外墙'},wn));
  info(wall(-1,-4.5,-1,0.9,[{z:-0.85,w:0.95,y0:0,y1:2.1}]),Object.assign({name:'客厅隔墙'},wi));
  info(wall(-6,0.9,-1,0.9,[{x:-3.7,w:1.0,y0:0,y1:2.1}]),Object.assign({name:'厨房隔墙'},wi));
  info(wall(2,-4.5,2,4.5,[{z:-0.85,w:0.9,y0:0,y1:2.1},{z:2.05,w:0.9,y0:0,y1:2.1}]),Object.assign({name:'卧室隔墙'},wi));
  info(wall(-1,-1.5,2,-1.5,[{x:0.75,w:0.9,y0:0,y1:2.1}]),Object.assign({name:'卫生间隔墙'},wi));
  info(wall(2,0,6,0),Object.assign({name:'卧室间隔墙'},wi));

  // ---------- 窗 ----------
  const frameM=B.solid(0x3a3f45,{metalness:.6,roughness:.4}),IN={S:[0,1],N:[0,-1],W:[1,0],E:[-1,0]};
  function window_(id,room,side,cx,cz,w,y0,y1,slide=false){
    const h=y1-y0,alongX=(side==='S'||side==='N'),g=new THREE.Group();g.position.set(cx,0,cz);S.add(g);const iw=IN[side];
    for(const yy of[y0+0.03,y1-0.03]){const m=new THREE.Mesh(new THREE.BoxGeometry(alongX?w:0.1,0.06,alongX?0.1:w),frameM);m.position.set(0,yy,0);g.add(m);}
    for(const s of[-1,1]){const m=new THREE.Mesh(new THREE.BoxGeometry(alongX?0.06:0.1,h,alongX?0.1:0.06),frameM);m.position.set(alongX?s*w/2:0,(y0+y1)/2,alongX?0:s*w/2);g.add(m);}
    const sill=new THREE.Mesh(new THREE.BoxGeometry(alongX?w+0.2:0.3,0.05,alongX?0.3:w+0.2),B.solid(0xf0ede6));sill.position.set(iw[0]*0.12,y0-0.02,iw[1]*0.12);sill.receiveShadow=true;g.add(sill);
    const mkPane=(pw)=>{const pg=new THREE.Group();pg.add(new THREE.Mesh(new THREE.BoxGeometry(alongX?pw-0.08:0.03,h-0.08,alongX?0.03:pw-0.08),B.glass));
      for(const s of[-1,1]){const m=new THREE.Mesh(new THREE.BoxGeometry(alongX?0.05:0.06,h,alongX?0.06:0.05),frameM);m.position.set(alongX?s*(pw/2-0.03):0,0,alongX?0:s*(pw/2-0.03));pg.add(m);}
      pg.add(new THREE.Mesh(new THREE.BoxGeometry(alongX?pw:0.06,0.05,alongX?0.06:pw),frameM));return pg;};
    let pivot=null,panel=null,sign=0;
    if(slide){panel=mkPane(w/2);panel.position.set(w/4,0,0);g.add(panel);const fixed=mkPane(w/2);fixed.position.set(-w/4,0,0);g.add(fixed);}
    else{pivot=new THREE.Group();pivot.position.set(alongX?-w/2+0.03:0,(y0+y1)/2,alongX?0:-w/2+0.03);g.add(pivot);panel=mkPane(w-0.06);panel.position.set(alongX?(w-0.06)/2:0,0,alongX?0:(w-0.06)/2);pivot.add(panel);sign=(side==='S'||side==='E')?1:-1;}
    const win=W.windows[id]={id,room,side,w,h,area:w*h,open:0,target:0,pivot,panel,sign,slide,g,cx,cz,
      setOpen(t){this.open=t;if(this.slide)this.panel.position.x=this.w/4-t*(this.w/2-0.05);else this.pivot.rotation.y=this.sign*t*1.25;}};
    dev({id:'win_'+id,name:(slide?'阳台推拉门':'外窗')+' · '+room,category:'安全',room,desc:slide?'双扇中空玻璃推拉门，带儿童安全锁，外有 1.1m 防坠栏杆。':'断桥铝中空 Low-E 玻璃窗，带儿童安全锁与纱窗，可电动开启。',object:g,state:{open:0},controls:[{type:'slider',key:'open',label:'开启度 %',min:0,max:100,step:10}],onState:d=>win.setOpen(d.state.open/100)});
    return win;}
  window_('livS','客厅','S',-5.1,-4.5,1.0,0.9,2.4);window_('balcony','客厅','S',-3.2,-4.5,2.0,0,2.4,true);window_('masterS','主卧','S',4.0,-4.5,2.0,0.9,2.4);
  window_('kitchenN','厨房','N',-4.0,4.5,2.0,1.1,2.4);window_('childN','次卧','N',4.0,4.5,2.0,0.9,2.4);
  window_('livW','客厅','W',-6,-2.5,2.0,0.9,2.4);window_('masterE','主卧','E',6,-2.5,2.0,0.9,2.4);window_('childE','次卧','E',6,2.5,2.0,0.9,2.4);

  // ---------- 门 ----------
  function door(id,name,hx,hz,w,h,axis,sign,{fire=false,room='—'}={}){
    const alongX=(axis==='x'),pivot=new THREE.Group();pivot.position.set(hx,0,hz);S.add(pivot);
    const dm=fire?B.solid(0xa4202e,{roughness:.5}):B.solid(0x8a5a2b,{roughness:.6});
    const pm=new THREE.Mesh(new THREE.BoxGeometry(alongX?w-0.03:0.05,h-0.03,alongX?0.05:w-0.03),dm);pm.position.set(alongX?w/2:0,(h-0.03)/2,alongX?0:w/2);pm.castShadow=true;pm.receiveShadow=true;pivot.add(pm);
    const hm=B.solid(0xcfd6dd,{metalness:.8,roughness:.3});for(const s of[1,-1]){const hd=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.13,8),hm);hd.position.set(alongX?w-0.12:s*0.045,1.0,alongX?s*0.045:w-0.12);pivot.add(hd);}
    const fm=B.solid(0xe9e4dc);for(const s of[-1,1]){const j=new THREE.Mesh(new THREE.BoxGeometry(alongX?0.06:WT+0.04,h+0.06,alongX?WT+0.04:0.06),fm);j.position.set(alongX?hx+s*(w/2+0.03):hx,0,alongX?hz:hz+s*(w/2+0.03));S.add(j);}
    const hd2=new THREE.Mesh(new THREE.BoxGeometry(alongX?w+0.12:WT+0.04,0.06,alongX?WT+0.04:w+0.12),fm);hd2.position.set(hx,h+0.03,hz);S.add(hd2);
    const d=W.doors[id]={id,name,pivot,panel:pm,open:0,target:0,sign,fire,setOpen(t){this.open=t;this.pivot.rotation.y=this.sign*t*Math.PI/2*0.97;}};d.setOpen(0);
    dev({id:'door_'+id,name,category:'安全',room,desc:fire?'乙级防火门，火灾时自动关闭，阻止火势与烟气蔓延。':'防盗保温门，门洞宽 '+w.toFixed(1)+'m，无门槛设计，方便轮椅通行。',object:pivot,state:{open:0},controls:[{type:'slider',key:'open',label:'开启角度 %',min:0,max:100,step:10}],onState:dd=>d.setOpen(dd.state.open/100)});
    return d;}
  door('kitchen','厨房防火门',-4.2,0.9,1.0,2.1,'x',-1,{fire:true,room:'厨房'});
  door('bath','卫生间门（适老加宽）',0.3,-1.5,0.9,2.1,'x',1,{room:'卫生间'});
  door('master','主卧门',2,-1.3,0.9,2.1,'z',1,{room:'主卧'});
  door('child','次卧门',2,1.6,0.9,2.1,'z',1,{room:'次卧'});
  door('entrance','入户门（防火防盗）',0.0,4.5,1.0,2.1,'x',1,{fire:true,room:'玄关走廊'});
  const setDoor=(id,v)=>{const d=W.doors[id];d.target=v;App.deviceMap['door_'+id].state.open=Math.round(v*100);};
  setDoor('kitchen',1);setDoor('master',0.85);setDoor('child',0.85);setDoor('bath',0.6);W.setDoor=setDoor;

  // ---------- 阳台 ----------
  {const g=new THREE.Group();g.add(B.box(5.2,0.15,1.9,B.mat('concrete',5,2),-3.5,-0.1,-5.45));const rm=B.solid(0x2f3b48,{metalness:.6,roughness:.35});
   for(let x=-5.9;x<=-1.1;x+=1.2)g.add(B.box(0.04,1.1,0.04,rm,x,FY,-6.3));
   for(const z of[-5.1,-5.9]){g.add(B.box(0.04,1.1,0.04,rm,-5.95,FY,z));g.add(B.box(0.04,1.1,0.04,rm,-1.05,FY,z));}
   g.add(B.box(4.9,0.05,0.05,rm,-3.5,1.15,-6.3));g.add(B.box(0.05,0.05,1.7,rm,-5.95,1.15,-5.45));g.add(B.box(0.05,0.05,1.7,rm,-1.05,1.15,-5.45));
   const glassM=B.solid(0xa9d6f3,{transparent:true,opacity:.35,roughness:.1});g.add(B.box(4.6,0.95,0.02,glassM,-3.5,0.2,-6.3));g.add(B.box(0.02,0.95,1.3,glassM,-5.95,0.2,-5.45));g.add(B.box(0.02,0.95,1.3,glassM,-1.05,0.2,-5.45));
   O.add(g);dev({id:'rail_balcony',name:'阳台栏杆',category:'安全',room:'阳台',desc:'钢化夹胶玻璃栏杆，高度 1.10m（≥规范 1.05m），立柱间距 1.2m，防儿童攀爬。',object:g,state:{},controls:[]});
   for(const[x,z]of[[-5.5,-6.0],[-4.9,-6.05],[-1.4,-6.0]]){g.add(B.cyl(0.16,0.12,0.3,B.solid(0xb5651d),x,FY,z,12));g.add(B.sph(0.22,leaf2,x,FY+0.45,z));}
   const rack=new THREE.Group();rack.position.set(-3.0,FY,-5.9);for(const s of[-1,1])rack.add(B.cyl(0.015,0.015,1.1,B.solid(0xcccccc,{metalness:.7}),s*0.6,0,0,8));const bar=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,1.3,8),B.solid(0xcccccc,{metalness:.7}));bar.rotation.z=Math.PI/2;bar.position.y=1.05;rack.add(bar);g.add(rack);}

  // ---------- 屋顶 / 光伏 ----------
  {const g=new THREE.Group();const slabM=[B.solid(0xeeeeea),B.solid(0xeeeeea),B.mat('roof',13,10),B.solid(0x9a9ea3),B.solid(0x9a9ea3),B.solid(0x9a9ea3)];
   const roofSlab=new THREE.Mesh(new THREE.BoxGeometry(13,0.25,10),slabM);roofSlab.position.set(0,3.125,0);roofSlab.castShadow=true;roofSlab.receiveShadow=true;g.add(roofSlab);
   const par=B.mat('wallOut',3.25,0.25);for(const[x,z,w,d]of[[0,-4.9,13,0.2],[0,4.9,13,0.2],[-6.4,0,0.2,9.6],[6.4,0,0.2,9.6]])g.add(B.box(w,0.5,d,par,x,3.25,z));
   const pm=B.solid(0xd9d9d9,{roughness:.5});for(const z of[-5.02,5.02]){const gut=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,13,10,1,true),pm);gut.rotation.z=Math.PI/2;gut.position.set(0,3.28,z);g.add(gut);}
   W.roofSlab=roofSlab;R.add(g);
   const pvG=new THREE.Group();W.pvPanels=[];
   for(let r=0;r<2;r++)for(let c=0;c<4;c++){const p=new THREE.Group();p.position.set(-4.5+c*3.0,3.55,-3.0+r*3.6);
     const t=B.tex('solar').clone();t.needsUpdate=true;const pnl=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.06,1.6),new THREE.MeshStandardMaterial({map:t,metalness:.45,roughness:.25}));pnl.rotation.x=-0.44;pnl.castShadow=true;pnl.receiveShadow=true;p.add(pnl);
     const leg=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.42,0.05),pm);leg.position.set(0,-0.18,0.6);p.add(leg);p.add(pnl);pvG.add(p);W.pvPanels.push(pnl);}
   g.add(pvG);W.pv=pvG;
   dev({id:'pv',name:'屋顶光伏阵列 5kWp',category:'绿色',room:'屋顶',desc:'8 块单晶硅光伏板，装机 5kWp，倾角 25° 朝南，年发电约 5500kWh，减排 CO₂ 约 3.2 吨。',object:pvG,state:{},controls:[]});
   info(roofSlab,{name:'屋面板（现浇混凝土 + 保温）',category:'结构',desc:'120mm 现浇钢筋混凝土屋面板，80mm 挤塑保温板，SBS 防水卷材。'});
   const lb=B.label('屋顶光伏 5kWp',{scale:0.7,color:'#ffe066'});lb.position.set(0,4.6,-1.2);lb.userData.roofLabel=true;L.add(lb);}
  // 新风口
  {const g=new THREE.Group();for(const r of ROOMS){if(r.id==='balcony'||r.id==='hall')continue;const v=B.boxC(0.3,0.02,0.3,B.solid(0xf1f3f5),r.cx+0.8,WH-0.08,r.cz-0.8);g.add(v);W.vents.push({room:r.id,mesh:v});}G.devices.add(g);}

  buildFurniture(W);buildDevices(W);buildPeople(W);finalizeWorld(W);
  return W;
};
})();
