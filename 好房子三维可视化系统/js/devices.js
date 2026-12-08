/* devices.js — 传感器、智能设备、安全设施、人物角色 */
(function(){
'use strict';
window.buildDevices=function(W){
  const FY=W.FY,WH=W.WH,G=W.g,D=G.devices,O=G.outdoor,white=B.solid(0xf4f4f2,{roughness:.4}),steel=B.solid(0xb9c0c7,{metalness:.7,roughness:.35});
  function sensor(o){const kind=o.kind||'wall';const g=new THREE.Group();g.position.set(o.x,o.y,o.z);D.add(g);let l;
    if(kind==='ceiling'){g.add(B.cyl(0.11,0.11,0.035,white,0,-0.035,0,20));l=B.led(0.035,-0.04,0.02,0x2ecc71,0.014);g.add(l);}
    else if(kind==='floor'){g.add(B.cyl(0.06,0.06,0.015,white,0,0,0,16));l=B.led(0.025,0.012,0.0,0x2ecc71,0.01);g.add(l);}
    else{g.add(B.boxC(0.1,0.1,0.035,B.solid(o.color||0xffffff,{roughness:.5}),0,0,0));l=B.led(0.03,-0.03,0.03,0x2ecc71,0.014);g.add(l);}
    o.led=l;o.object=g;return dev(o);}
  for(const[room,x,z]of[['厨房',-4.2,2.3],['客厅',-2.2,-1.0],['主卧',4.8,-1.2],['次卧',3.0,1.2],['玄关走廊',0.5,0.4]])
    W.smoke[room]=sensor({id:'smoke_'+room,name:'烟雾探测器 · '+room,category:'安全',room,kind:'ceiling',x,y:WH-0.04,z,desc:'光电式感烟探测器，监测烟雾浓度；报警后联动关闭防火门、点亮应急照明与疏散指示。',state:{level:0},controls:[]});
  for(const[room,x,z]of[['客厅',-3.4,-2.6],['主卧',3.9,-2.6],['卫生间',0.6,-3.4],['次卧',4.0,3.0]])
    W.presence[room]=sensor({id:'presence_'+room,name:'人体存在传感器 · '+room,category:'智慧',room,kind:'ceiling',x,y:WH-0.04,z,desc:'毫米波雷达人体存在传感器，检测静止 / 跌倒姿态，触发“人来灯亮”与跌倒报警。',state:{present:false},controls:[]});
  W.leak=sensor({id:'leak_bath',name:'水浸传感器',category:'安全',room:'卫生间',x:0.9,y:FY+0.008,z:-2.3,kind:'floor',desc:'卫生间地面水浸探测，漏水时报警并联动关闭总阀。',state:{},controls:[]});
  for(const[room,x,z,ry]of[['客厅',-1.15,-1.6,Math.PI/2],['厨房',-1.15,2.6,Math.PI/2],['卫生间',1.85,-3.4,-Math.PI/2],['玄关走廊',1.85,-0.3,-Math.PI/2],['主卧',2.15,-3.9,Math.PI/2],['次卧',2.15,1.0,Math.PI/2]]){
    const g=new THREE.Group();g.position.set(x,1.35,z);g.rotation.y=ry;D.add(g);g.add(B.boxC(0.12,0.12,0.03,white,0,0,0));const l=B.led(0.04,-0.03,0.025,0x4dabf7,0.012);g.add(l);
    W.envSensors[room]=dev({id:'env_'+room,name:'环境传感器 · '+room,category:'舒适',room,desc:'温度 / 湿度 / PM2.5 / CO₂ / 照度 五合一环境传感器。',object:g,led:l,state:{},controls:[]});}
  // 燃气阀门 / 燃气传感器
  {const gv=new THREE.Group();gv.position.set(-5.86,FY+0.45,2.65);gv.add(B.cyl(0.03,0.03,0.12,B.solid(0xf59f00,{metalness:.5}),0,0,0,10));const lever=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.02,0.03),B.solid(0xc92a2a));lever.position.y=0.14;gv.add(lever);D.add(gv);
   W.gasValveLever=lever;W.gasValve=dev({id:'gasvalve',name:'燃气紧急切断阀',category:'安全',room:'厨房',desc:'电磁自动切断阀。燃气泄漏时自动关闭，也可手动关闭。',object:gv,state:{open:true},controls:[{type:'toggle',key:'open',label:'阀门开启'}],onState:d=>{lever.rotation.y=d.state.open?0:Math.PI/2;}});}
  W.gas=sensor({id:'gas',name:'燃气泄漏传感器',category:'智慧',room:'厨房',x:-5.88,y:FY+1.45,z:2.65,desc:'催化燃烧式燃气传感器，检测甲烷浓度，超标（>8% LEL）立即报警并联动关阀、排风。',state:{ppm:0},controls:[]});
  // 智能门锁 / 摄像头 / 对讲 / 配电箱 / 报警器
  {const lk=new THREE.Group();lk.position.set(0.85,1.05,0.0);lk.add(B.boxC(0.04,0.28,0.06,B.solid(0x1b1b1b,{metalness:.6}),0,0,0));const l=B.led(0,0.09,0.04,0x2ecc71,0.012);lk.add(l);W.doors.entrance.pivot.add(lk);
   W.lock=dev({id:'lock',name:'智能门锁',category:'智慧',room:'玄关走廊',desc:'指纹 / 密码 / NFC 智能门锁，离家模式自动上锁，撬锁报警。',object:lk,led:l,state:{locked:true},controls:[{type:'toggle',key:'locked',label:'上锁'}],onState:d=>B.setLed(l,d.state.locked?0x2ecc71:0xf5b301)});}
  {const g=new THREE.Group();g.position.set(1.25,2.4,4.65);g.add(B.boxC(0.1,0.1,0.14,B.solid(0xf1f3f5),0,0,0));g.add(B.sph(0.035,B.solid(0x111111,{roughness:.1}),0,0,0.08));const led=B.led(0.04,0.04,0.07,0x2ecc71,0.012);g.add(led);O.add(g);
   W.camG=g;dev({id:'camera',name:'门口摄像头',category:'智慧',room:'室外',desc:'AI 摄像头，识别访客 / 陌生人，离家模式下异常移动报警。',object:g,led,state:{armed:false},controls:[{type:'toggle',key:'armed',label:'布防'}],onState:d=>B.setLed(led,d.state.armed?0xe5484d:0x2ecc71)});}
  {const g=new THREE.Group();g.position.set(1.86,1.45,4.1);g.add(B.boxC(0.03,0.2,0.14,B.solid(0x1b1b1b),0,0,0));g.add(B.boxC(0.005,0.14,0.1,B.emissive(0x15aabf,0.6),-0.02,0,0));D.add(g);
   dev({id:'intercom',name:'可视对讲 / 家庭网关面板',category:'智慧',room:'玄关走廊',desc:'门口机可视对讲 + 家庭网关中控屏，所有 Zigbee / Wi-Fi 设备由此接入。',object:g,state:{},controls:[]});}
  {const g=new THREE.Group();g.position.set(1.86,1.5,0.5);g.add(B.boxC(0.08,0.5,0.35,B.solid(0xdfe3e8,{metalness:.3}),0,0,0));g.add(B.boxC(0.01,0.4,0.26,B.solid(0xb0b8c1),-0.045,0,0));const led=B.led(-0.06,0.18,0.1,0x2ecc71,0.015);g.add(led);D.add(g);
   dev({id:'powerbox',name:'配电箱（智能断路器）',category:'安全',room:'玄关走廊',desc:'智能配电箱，分路计量、过载 / 漏电保护，异常自动断电并推送。',object:g,led,state:{},controls:[]});}
  {const g=new THREE.Group();g.position.set(1.86,2.2,1.3);g.add(B.boxC(0.08,0.2,0.2,B.solid(0xf1f3f5),0,0,0));const hl=B.sph(0.07,B.solid(0xe5484d),-0.05,0,0);g.add(hl);D.add(g);
   W.sirenHalo=hl;dev({id:'siren',name:'声光报警器',category:'安全',room:'玄关走廊',desc:'室内声光警报器，火灾 / 燃气 / 入侵 / 跌倒时鸣响并闪烁红光。',object:g,state:{on:false},controls:[{type:'toggle',key:'on',label:'报警'}],onState:d=>{hl.material=d.state.on?B.solid(0xff2d2d,{emissive:0xff2d2d,emissiveIntensity:1.5}):B.solid(0xe5484d);}});}
  {const g=new THREE.Group();g.position.set(-0.82,FY,-0.2);g.add(B.cyl(0.07,0.07,0.45,B.solid(0xc92a2a,{roughness:.4}),0,0,0,14));g.add(B.cyl(0.03,0.03,0.08,B.solid(0x222),0,0.45,0,10));g.add(B.boxC(0.03,0.12,0.08,B.solid(0x222),0,0.33,0.08));D.add(g);
   dev({id:'extinguisher',name:'灭火器',category:'安全',room:'客厅',desc:'手提式 ABC 干粉灭火器（3kg），有效期至 2027-06。',object:g,state:{},controls:[]});}
  // 一键呼叫按钮（主卧 / 卫生间）
  W.callButtons={};
  for(const[room,x,z,ry]of[['主卧',2.14,-1.9,Math.PI/2],['卫生间',1.86,-2.3,-Math.PI/2],['客厅',-1.14,-3.9,Math.PI/2]]){
    const g=new THREE.Group();g.position.set(x,0.95,z);g.rotation.y=ry;const ring=new THREE.Mesh(new THREE.TorusGeometry(0.06,0.012,8,24),B.solid(0xffd43b));g.add(ring);const btn=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.02,20),B.solid(0xe5484d));btn.rotation.x=Math.PI/2;btn.position.z=0.01;g.add(btn);D.add(g);
    const l=B.led(0,0.09,0.02,0x2ecc71,0.012);g.add(l);
    W.callButtons[room]=dev({id:'call_'+room,name:'一键呼叫按钮 · '+room,category:'安全',room,desc:'紧急呼叫按钮：按下后按钮变红、声光报警器鸣响、三维场景高亮求助位置，并通知物业值班终端。',object:g,led:l,state:{active:false},controls:[{type:'toggle',key:'active',label:'发起呼叫'}],onState:d=>{btn.material=B.solid(d.state.active?0xff1f1f:0xe5484d,d.state.active?{emissive:0xff1f1f,emissiveIntensity:1.2}:{});B.setLed(l,d.state.active?0xe5484d:0x2ecc71);}});}
  // 新风系统
  {const g=new THREE.Group();g.position.set(1.3,WH-0.3,2.9);g.add(B.boxC(0.7,0.35,0.6,B.solid(0xe9ecef,{roughness:.4}),0,0,0));const fan=new THREE.Group();fan.position.set(-0.36,0,0);for(let i=0;i<3;i++){const b=B.boxC(0.02,0.22,0.06,B.solid(0x9aa0a6),0,0,0);b.rotation.x=i*Math.PI/3;fan.add(b);}g.add(fan);const led=B.led(0.3,-0.12,0.31,0x868e96,0.02);g.add(led);D.add(g);
   W.freshAirFan=fan;W.freshAir=dev({id:'freshair',name:'新风系统（带 PM2.5 净化）',category:'智慧',room:'玄关走廊',desc:'全热交换新风机，监测到 PM2.5 / CO₂ 超标自动启动，引入过滤后的新鲜空气。',object:g,led,state:{on:false},controls:[{type:'toggle',key:'on',label:'开关'},{type:'toggle',key:'auto',label:'自动模式'}],onState:d=>{B.setLed(led,d.state.on?0x2ecc71:0x868e96);if(window.Scen)Scen.envDirty=true;}});}
  {dev({id:'tv',name:'智能电视（客厅）',category:'智慧',room:'客厅',desc:'65 寸 4K 智能电视，观影模式自动开启。',object:W.tvScreen,state:{on:false},controls:[{type:'toggle',key:'on',label:'开关'}],onState:d=>{W.tvScreen.material.emissive.setHex(d.state.on?0x2a6fd6:0x0a1018);W.tvScreen.material.emissiveIntensity=d.state.on?0.9:0.1;}});}
  // 房间信息
  for(const r of W.rooms){if(r.floorMesh){r.floorMesh.userData.info={name:r.name,category:'房间',desc:`面积 ${r.area.toFixed(1)} m²，层高 ${WH}m。`};}}
};

window.buildPeople=function(W){
  const FY=W.FY,P=W.g.people;
  const people={
    father:new Human({name:'爸爸',height:1.78,skin:0xf0c8a0,hair:0x1e1410,top:0x2f6fb3,bottom:0x2a3346,shoe:0x1a1a1a,style:'male',hairStyle:'short',speed:1.3}),
    mother:new Human({name:'妈妈',height:1.65,skin:0xf3cfae,hair:0x3b2416,top:0xd9648a,bottom:0x35455e,shoe:0x5a3b2e,style:'female',hairStyle:'long',sleeves:'long',speed:1.15}),
    child:new Human({name:'孩子',height:1.15,skin:0xf5d6b8,hair:0x2a1a10,top:0xf0a93b,bottom:0x2d6a4f,shoe:0xe8474b,style:'child',hairStyle:'short',speed:1.0}),
    grandma:new Human({name:'奶奶',height:1.56,skin:0xf0c9a5,hair:0xd9d9d9,top:0x8e7cc3,bottom:0x4a4a55,shoe:0x3a3a3a,style:'female',hairStyle:'bun',sleeves:'long',speed:0.6,cane:true}),
  };
  people.father.setPosition(-2.3,FY,-2.0);people.mother.setPosition(-3.0,FY,2.4);people.child.setPosition(3.6,FY,1.2);people.grandma.setPosition(3.3,FY,-3.0);
  people.father.face(-1,-3);people.mother.face(-5.5,2.0);people.child.face(2.4,2.2);people.grandma.face(5.0,-3.0);
  for(const k in people){P.add(people[k].root);dev({id:'person_'+k,name:'人物 · '+people[k].name,category:'人物',room:'—',desc:people[k].name+'（真人角色模型，程序化人体骨骼动画：行走 / 坐姿 / 跌倒）。',object:people[k].root,state:{},controls:[]});}
  W.people=people;W.humans=[people.father,people.mother,people.child,people.grandma];
  W.homes={father:[-2.3,-2.0],mother:[-3.0,2.4],child:[3.6,1.2],grandma:[3.3,-3.0]};
  const wc=new Wheelchair();wc.root.visible=false;wc.setPosition(2.9,FY,-2.3);P.add(wc.root);W.wheelchair=wc;
  // 日常活动路线（活动热力图）
  W.dailyRoutes={
    father:[[-3.5,-2.5],[-3.7,0.5],[-3.0,2.8],[-3.7,0.5],[-2.5,-0.6],[-1.0,-0.85],[0.5,0.2],[0.5,3.0],[0.5,0.5],[-1.0,-0.85],[-2.8,-2.6]],
    mother:[[-4.6,3.0],[-2.4,2.2],[-3.7,0.9],[-3.0,-1.0],[-2.2,-3.2],[-1.0,-0.85],[0.2,-0.85],[0.75,-1.2],[0.75,-2.6],[0.75,-1.2],[0.2,-0.85],[-1.0,-0.85],[-3.0,0.0],[-3.7,0.9],[-4.2,3.4]],
    child:[[3.6,2.6],[4.6,1.2],[2.0,2.05],[0.5,2.0],[0.5,0.2],[-1.0,-0.85],[-2.6,-1.6],[-2.6,-3.6],[-1.0,-0.85],[0.5,0.2],[0.5,2.0],[2.0,2.05],[3.4,3.4]],
    grandma:[[3.3,-3.0],[3.0,-2.0],[2.5,-0.9],[1.2,-0.9],[0.5,-0.4],[0.2,-0.85],[-1.0,-0.85],[-1.8,-1.5],[-2.6,-2.4],[-1.8,-1.5],[-1.0,-0.85],[0.2,-0.85],[0.5,-0.4],[1.2,-0.9],[2.5,-0.9],[3.0,-2.0],[3.3,-3.0]],
  };
};
})();
