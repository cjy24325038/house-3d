/* furniture.js — 室内家具、灯具、窗帘、空调、卫浴与适老设施 */
(function(){
'use strict';
window.buildFurniture=function(W){
  const FY=W.FY,WH=W.WH,G=W.g,F=G.furniture,D=G.devices;
  const fab=c=>B.solid(c,{roughness:.95}),woodD=B.mat('woodDark',1,1),woodL=B.mat('wood',1,1),white=B.solid(0xf4f4f2,{roughness:.4}),dark=B.solid(0x2b2b2b,{roughness:.5}),steel=B.solid(0xb9c0c7,{metalness:.7,roughness:.35});
  const finfo={category:'家具'};

  // ================= 客厅 =================
  {const g=new THREE.Group();
   const rug=B.plane(3.4,2.4,fab(0x7f9cc0),-3.3,FY+0.012,-2.9);g.add(rug);
   const sofaM=fab(0x4a6fa5);g.add(B.rbox(1.0,0.42,2.5,0.08,sofaM,-4.9,FY,-2.9));g.add(B.rbox(0.3,0.85,2.5,0.1,sofaM,-5.45,FY,-2.9));
   for(let i=0;i<3;i++){g.add(B.rbox(0.85,0.14,0.72,0.06,fab(0x5a7fb5),-4.85,FY+0.42,-3.7+i*0.8));g.add(B.rbox(0.2,0.5,0.72,0.06,fab(0x5a7fb5),-5.28,FY+0.42,-3.7+i*0.8));}
   for(const z of[-4.2,-1.6])g.add(B.rbox(0.9,0.55,0.22,0.08,sofaM,-4.9,FY+0.42,z));
   g.add(B.rbox(0.9,0.42,0.9,0.08,fab(0x8a6fb0),-2.6,FY,-4.2));g.add(B.rbox(0.9,0.5,0.22,0.08,fab(0x8a6fb0),-2.6,FY+0.42,-4.6));
   g.add(B.rbox(1.1,0.4,0.6,0.05,woodD,-3.3,FY,-2.9));for(const[x,z]of[[-3.75,-3.1],[-2.85,-3.1],[-3.75,-2.7],[-2.85,-2.7]])g.add(B.box(0.05,0.1,0.05,dark,x,FY,z));
   g.add(B.box(0.45,0.4,1.8,woodD,-1.4,FY,-3.0));
   const tv=B.boxC(0.05,0.8,1.45,dark,-1.2,1.25,-3.0);tv.castShadow=false;g.add(tv);const scr=B.boxC(0.01,0.72,1.37,B.emissive(0x0a1018,0.1),-1.17,1.25,-3.0);g.add(scr);W.tvScreen=scr;
   g.add(B.box(1.0,1.9,0.32,woodD,-5.25,FY,0.6));for(let i=0;i<4;i++){g.add(B.box(0.92,0.03,0.28,B.solid(0x8a6a48),-5.25,FY+0.4+i*0.45,0.6));for(let j=0;j<5;j++)g.add(B.box(0.1,0.3,0.2,B.solid([0xc0392b,0x2980b9,0x27ae60,0xf39c12,0x8e44ad][(i+j)%5]),-5.6+j*0.17,FY+0.43+i*0.45,0.6));}
   g.add(B.cyl(0.18,0.22,0.03,dark,-5.5,FY,-4.0,16));g.add(B.cyl(0.015,0.015,1.5,dark,-5.5,FY+0.03,-4.0,8));const shade=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.25,0.3,16,1,true),B.solid(0xfff3d6,{side:THREE.DoubleSide}));shade.position.set(-5.5,FY+1.6,-4.0);g.add(shade);W.floorLampShade=shade;
   g.add(B.rbox(1.3,0.05,0.8,0.03,woodL,-2.5,FY+0.72,-0.2));for(const[x,z]of[[-3.05,-0.5],[-1.95,-0.5],[-3.05,0.1],[-1.95,0.1]])g.add(B.box(0.05,0.72,0.05,woodD,x,FY,z));
   const chair=(x,z,ry,parent)=>{const c=new THREE.Group();c.position.set(x,FY,z);c.rotation.y=ry;c.add(B.rbox(0.42,0.04,0.42,0.03,woodD,0,0.45,0));for(const[a,b]of[[-0.18,-0.18],[0.18,-0.18],[-0.18,0.18],[0.18,0.18]])c.add(B.box(0.035,0.45,0.035,woodD,a,0,b));c.add(B.box(0.42,0.42,0.035,woodD,0,0.49,-0.19));(parent||g).add(c);return c;};
   chair(-2.85,-1.0,0);chair(-2.15,-1.0,0);chair(-2.85,0.6,Math.PI);chair(-2.15,0.6,Math.PI);
   F.add(g);info(g,Object.assign({name:'客厅家具（沙发 / 茶几 / 电视柜 / 餐桌椅 / 书架）',desc:'圆角家具，避免儿童、老人磕碰；布局预留 ≥1.2m 通行宽度。'},finfo));
   W.chair=chair;}
  // ================= 厨房 =================
  {const g=new THREE.Group();const counter=B.mat('marble',1,1),cab=B.solid(0xdfe6ee,{roughness:.5}),cabD=B.solid(0x2f3b4a,{roughness:.5});
   g.add(B.box(4.3,0.85,0.6,cab,-3.65,FY,4.0));g.add(B.box(4.34,0.05,0.64,counter,-3.65,FY+0.85,4.0));
   g.add(B.box(0.6,0.85,2.6,cab,-5.5,FY,2.3));g.add(B.box(0.64,0.05,2.64,counter,-5.5,FY+0.85,2.3));
   g.add(B.box(1.6,0.8,0.35,cabD,-5.0,FY+1.55,4.12));g.add(B.box(1.3,0.8,0.35,cabD,-2.3,FY+1.55,4.12));
   g.add(B.boxC(0.6,0.02,0.45,B.solid(0xcfd6dd,{metalness:.8,roughness:.2}),-4.0,FY+0.88,4.0));g.add(B.cyl(0.015,0.015,0.3,steel,-4.0,FY+0.9,4.22,8));
   g.add(B.box(0.62,0.03,0.62,dark,-5.5,FY+0.9,2.0));for(const dz of[-0.15,0.15]){const b=new THREE.Mesh(new THREE.TorusGeometry(0.11,0.015,8,24),B.solid(0x555));b.rotation.x=Math.PI/2;b.position.set(-5.5,FY+0.94,2.0+dz);g.add(b);}
   W.stovePos=new THREE.Vector3(-5.5,FY+0.95,2.0);
   const hoodG=new THREE.Group();hoodG.position.set(-5.55,FY+1.85,2.0);hoodG.add(B.boxC(0.5,0.35,0.6,B.solid(0xd9dde2,{metalness:.5,roughness:.3}),0,0,0));hoodG.add(B.boxC(0.25,0.9,0.25,B.solid(0xd9dde2,{metalness:.5,roughness:.3}),-0.1,0.6,0));D.add(hoodG);
   const hled=B.led(0.25,-0.12,0.0,0x868e96,0.02);hoodG.add(hled);
   W.hood=dev({id:'hood',name:'智能油烟机',category:'智慧',room:'厨房',desc:'燃气泄漏或油烟超标时自动启动排风。',object:hoodG,led:hled,state:{on:false},controls:[{type:'toggle',key:'on',label:'开关'}],onState:d=>B.setLed(hled,d.state.on?0x2ecc71:0x868e96)});
   g.add(B.rbox(0.75,1.85,0.72,0.06,B.solid(0xe9ecef,{metalness:.4,roughness:.3}),-1.55,FY,4.0));g.add(B.box(0.02,0.03,0.5,steel,-1.17,FY+1.2,4.0));
   F.add(g);info(g,Object.assign({name:'厨房橱柜 / 水槽 / 灶台 / 冰箱',desc:'L 型整体橱柜，台面高 0.85m。'},finfo));}
  // ================= 卫生间 =================
  {const g=new THREE.Group();const cer=B.solid(0xf7f7f7,{roughness:.25});
   g.add(B.rbox(0.4,0.42,0.42,0.15,cer,1.55,FY,-3.0));const bowl=B.sph(0.21,cer,1.5,FY+0.42,-3.0);bowl.scale.set(1.2,0.6,1);g.add(bowl);g.add(B.rbox(0.18,0.75,0.45,0.06,cer,1.8,FY,-3.0));
   g.add(B.box(0.5,0.8,0.9,B.solid(0x3f5b73,{roughness:.5}),-0.62,FY,-3.8));g.add(B.box(0.54,0.05,0.94,B.mat('marble',1,1),-0.62,FY+0.8,-3.8));const basin=B.sph(0.17,cer,-0.6,FY+0.86,-3.8);basin.scale.set(1,0.5,1);g.add(basin);
   g.add(B.boxC(0.02,0.7,0.7,B.solid(0xcfe8ff,{metalness:.9,roughness:.05}),-0.87,FY+1.5,-3.8));g.add(B.box(0.02,0.02,0.25,steel,-0.6,FY+0.95,-3.55));
   g.add(B.box(0.02,2.0,1.1,B.solid(0xa9d6f3,{transparent:true,opacity:.3,roughness:.1}),0.35,FY,-3.7));
   g.add(B.cyl(0.015,0.015,0.3,steel,-0.7,FY+2.0,-4.1,8));g.add(B.cyl(0.1,0.1,0.02,steel,-0.7,FY+2.2,-4.0,16));
   g.add(B.rbox(0.4,0.04,0.35,0.02,B.solid(0xf1f3f5),-0.68,FY+0.45,-4.1));g.add(B.box(0.02,0.45,0.02,steel,-0.88,FY,-4.25));g.add(B.box(0.02,0.45,0.02,steel,-0.88,FY,-3.95));
   const gb=(x,y,z,len,alongX)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,len,10),B.solid(0xf59f00,{metalness:.3,roughness:.4}));if(alongX)m.rotation.z=Math.PI/2;else m.rotation.x=Math.PI/2;m.position.set(x,y,z);m.castShadow=true;g.add(m);};
   gb(-0.35,FY+0.75,-4.28,0.9,true);gb(-0.88,FY+0.75,-3.8,0.8,false);gb(1.85,FY+0.75,-2.4,0.8,false);gb(0.75,FY+0.75,-1.62,0.6,true);
   F.add(g);info(g,Object.assign({name:'卫浴设施 / 安全抓杆 / 淋浴座椅',desc:'适老设计：连续安全抓杆（高 0.75m）、折叠淋浴座椅、防滑地面、宽门洞 0.9m。'},finfo));}
  // ================= 玄关 =================
  {const g=new THREE.Group();g.add(B.box(0.4,1.0,1.0,woodD,1.65,FY,3.6));g.add(B.box(0.05,0.02,1.0,B.solid(0x8a6a48),1.43,FY+0.5,3.6));F.add(g);info(g,Object.assign({name:'鞋柜',desc:'玄关收纳鞋柜。'},finfo));}
  // ================= 主卧 =================
  {const g=new THREE.Group();
   g.add(B.rbox(1.8,0.35,2.1,0.05,B.solid(0x6b4f3a,{roughness:.8}),4.0,FY,-1.35));g.add(B.rbox(1.7,0.2,1.95,0.08,fab(0xf1e7dc),4.0,FY+0.35,-1.35));g.add(B.rbox(1.7,0.06,1.3,0.03,fab(0x8aa4c8),4.0,FY+0.55,-1.7));
   for(const x of[3.55,4.45])g.add(B.rbox(0.6,0.12,0.35,0.06,fab(0xffffff),x,FY+0.55,-0.6));
   g.add(B.rbox(1.8,1.0,0.08,0.04,B.solid(0x6b4f3a,{roughness:.8}),4.0,FY,-0.32));
   for(const[x,z]of[[3.2,-2.3],[4.8,-2.3],[3.2,-0.4],[4.8,-0.4]])g.add(B.box(0.06,0.35,0.06,woodD,x,FY,z));
   g.add(B.rbox(0.45,0.5,0.45,0.04,woodD,5.25,FY,-0.5));g.add(B.cyl(0.1,0.12,0.25,B.solid(0xfff3d6),5.25,FY+0.5,-0.5,12));
   g.add(B.box(0.6,2.2,1.2,B.solid(0xe6e0d6,{roughness:.6}),2.42,FY,-3.4));g.add(B.box(0.02,2.1,0.02,B.solid(0xb9b1a4),2.73,FY+0.05,-3.4));
   g.add(B.rbox(1.2,0.05,0.55,0.03,woodL,4.8,FY+0.74,-3.95));for(const[x,z]of[[4.3,-4.15],[5.3,-4.15],[4.3,-3.75],[5.3,-3.75]])g.add(B.box(0.05,0.74,0.05,woodD,x,FY,z));
   W.chair(4.8,-3.4,Math.PI,g);
   F.add(g);info(g,Object.assign({name:'主卧家具（双人床 / 衣柜 / 书桌）',desc:'1.8m 双人床，衣柜深度 0.6m。'},finfo));}
  // ================= 次卧 =================
  {const g=new THREE.Group();
   g.add(B.rbox(1.0,0.3,2.0,0.05,B.solid(0x5b7fa6,{roughness:.8}),5.2,FY,3.2));g.add(B.rbox(0.95,0.18,1.9,0.08,fab(0xdfeefa),5.2,FY+0.3,3.2));g.add(B.rbox(0.95,0.05,1.2,0.03,fab(0xf6c445),5.2,FY+0.48,2.9));g.add(B.rbox(1.0,0.9,0.08,0.04,B.solid(0x5b7fa6,{roughness:.8}),5.2,FY,4.22));
   for(const[x,z]of[[4.8,2.3],[5.6,2.3],[4.8,4.1],[5.6,4.1]])g.add(B.box(0.06,0.3,0.06,woodD,x,FY,z));
   g.add(B.rbox(1.2,0.05,0.55,0.08,woodL,3.0,FY+0.7,4.0));for(const[x,z]of[[2.5,3.8],[3.5,3.8],[2.5,4.2],[3.5,4.2]])g.add(B.box(0.05,0.7,0.05,B.solid(0xf6c445),x,FY,z));
   const ch=new THREE.Group();ch.position.set(3.0,FY,3.4);ch.add(B.rbox(0.4,0.04,0.4,0.1,B.solid(0xf6c445),0,0.42,0));ch.add(B.cyl(0.03,0.12,0.42,B.solid(0x4dabf7),0,0,0,10));g.add(ch);
   g.add(B.rbox(0.3,1.1,0.9,0.04,B.solid(0x74c0fc,{roughness:.6}),2.3,FY,3.3));for(let i=0;i<3;i++)g.add(B.box(0.26,0.02,0.8,B.solid(0xffffff),2.3,FY+0.3+i*0.35,3.3));
   g.add(B.rbox(0.7,0.4,0.5,0.12,B.solid(0xf783ac,{roughness:.8}),4.0,FY,0.5));g.add(B.plane(1.8,1.4,fab(0xb2f2bb),3.9,FY+0.012,2.0));
   F.add(g);info(g,Object.assign({name:'次卧家具（单人床 / 书桌 / 圆角玩具箱）',desc:'儿童房：圆角家具、书桌、玩具收纳箱。'},finfo));}

  // ================= 灯具 =================
  function applyLight(room,st){const L=W.lights[room];if(!L)return;const k=B.clamp((st.ct-2700)/3800,0,1);const col=new THREE.Color(0xffd6a3).lerp(new THREE.Color(0xe3edff),k);
    L.pt.color.copy(col);L.pt.intensity=st.on?26*st.bri/100:0;L.disc.material.emissive.copy(col);L.disc.material.emissiveIntensity=st.on?0.4+1.8*st.bri/100:0.04;}
  W.applyLight=applyLight;
  function lamp(room,x,z){const g=new THREE.Group();g.position.set(x,WH-0.06,z);D.add(g);
    g.add(B.cyl(0.012,0.012,0.12,B.solid(0x333),0,-0.12,0,8));const shade=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.32,0.1,24),white);shade.position.y=-0.17;g.add(shade);
    const disc=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.28,0.02,24),B.emissive(0xffd6a3,0.04));disc.position.y=-0.23;g.add(disc);
    const pt=new THREE.PointLight(0xffd6a3,0,9,2);pt.position.y=-0.45;g.add(pt);W.lights[room]={pt,disc};
    return dev({id:'light_'+room,name:'智能灯具 · '+room,category:'智慧',room,desc:'可调亮度与色温的 LED 吸顶灯，支持“人来灯亮”、场景模式联动。',object:g,state:{on:false,bri:100,ct:4000},controls:[{type:'toggle',key:'on',label:'开关'},{type:'slider',key:'bri',label:'亮度 %',min:5,max:100,step:5},{type:'slider',key:'ct',label:'色温 K',min:2700,max:6500,step:100}],onState:d=>applyLight(room,d.state)});}
  lamp('客厅',-3.4,-1.6);lamp('厨房',-3.2,2.6);lamp('卫生间',0.5,-2.4);lamp('玄关走廊',0.5,1.5);lamp('主卧',3.9,-1.6);lamp('次卧',3.9,2.2);
  for(const r of['客厅','玄关走廊','厨房'])App.deviceMap['light_'+r].setState({on:true,bri:70},true);
  for(const r of['主卧','次卧','卫生间'])App.deviceMap['light_'+r].setState({on:true,bri:55},true);
  function nightLight(id,name,x,z,room){const nl=new THREE.Group();nl.position.set(x,0.3,z);nl.add(B.boxC(0.08,0.06,0.03,white,0,0,0));const e=B.boxC(0.06,0.03,0.01,B.emissive(0xffe8a3,0),0,0,0.02);nl.add(e);D.add(nl);const pt=new THREE.PointLight(0xffe8a3,0,3,2);pt.position.set(0,0,0.2);nl.add(pt);
    const d=dev({id,name,category:'舒适',room,desc:'人体感应夜灯，夜间起夜自动点亮，照度低不刺眼，引导至卫生间。',object:nl,state:{on:false,auto:true},controls:[{type:'toggle',key:'on',label:'点亮'},{type:'toggle',key:'auto',label:'自动感应'}],onState:dd=>{pt.intensity=dd.state.on?3:0;e.material.emissiveIntensity=dd.state.on?1.5:0;}});
    d._pt=pt;W.nightLights=W.nightLights||[];W.nightLights.push(d);return d;}
  nightLight('night_hall','夜间感应照明（走廊）',0.5,-1.2,'玄关走廊');nightLight('night_bath','夜间感应照明（卫生间门口）',-0.6,-1.62,'玄关走廊');
  {const el=new THREE.Group();el.position.set(0.5,2.62,4.1);el.add(B.boxC(0.3,0.1,0.08,B.solid(0xf1f3f5),0,0,0));const lens=B.boxC(0.26,0.06,0.02,B.emissive(0x69db7c,0.05),0,0,0.05);el.add(lens);const pt=new THREE.PointLight(0x69db7c,0,6,2);pt.position.set(0,-0.1,0.4);el.add(pt);D.add(el);W.emgLight={pt,lens};
   dev({id:'emg',name:'消防应急照明',category:'安全',room:'玄关走廊',desc:'火灾时自动点亮，持续供电 ≥90 分钟，照亮疏散路径。',object:el,state:{on:false},controls:[{type:'toggle',key:'on',label:'点亮'}],onState:d=>{pt.intensity=d.state.on?10:0;lens.material.emissiveIntensity=d.state.on?2:0.05;}});}
  {const es=new THREE.Group();es.position.set(0.5,2.25,4.36);const sign=B.boxC(0.5,0.2,0.03,B.emissive(0x51cf66,0.05),0,0,0);es.add(sign);const txt=B.label('安全出口',{scale:0.16,color:'#eaffea',bg:'rgba(0,0,0,0)'});txt.position.set(0,0,0.03);es.add(txt);D.add(es);W.exitSign=sign;
   dev({id:'exitsign',name:'疏散指示标志（安全出口）',category:'安全',room:'玄关走廊',desc:'指向最近安全出口，火灾时点亮闪烁。',object:es,state:{on:false},controls:[{type:'toggle',key:'on',label:'点亮'}],onState:d=>{sign.material.emissiveIntensity=d.state.on?2.5:0.05;}});}
  // 走廊壁装报警指示灯（红）
  {const g=new THREE.Group();g.position.set(0.5,WH-0.1,1.0);g.add(B.cyl(0.09,0.09,0.04,B.solid(0xf1f3f5),0,-0.04,0,16));const hl=B.sph(0.07,B.solid(0x9b1c1c),0,-0.1,0);g.add(hl);D.add(g);W.alarmLamp=hl;
   dev({id:'alarmlamp',name:'报警指示灯（声光）',category:'安全',room:'玄关走廊',desc:'报警时红色闪烁，提示报警位置。',object:g,state:{on:false},controls:[]});}

  // ================= 空调 / 窗帘 =================
  W.acs={};
  function acUnit(room,x,y,z,rotY){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rotY;D.add(g);
    g.add(B.boxC(0.9,0.3,0.22,B.solid(0xf7f7f7,{roughness:.4}),0,0,0));const louv=new THREE.Mesh(new THREE.BoxGeometry(0.8,0.03,0.1),B.solid(0xdddddd));louv.position.set(0,-0.14,0.08);g.add(louv);
    const led=B.led(0.35,-0.08,0.12,0x868e96,0.02);g.add(led);
    W.acs[room]=dev({id:'ac_'+room,name:'智能空调 · '+room,category:'舒适',room,desc:'高效变频空调（由空气源热泵驱动），支持场景联动、温度调节与能耗监测。',object:g,led,state:{on:false,temp:26},controls:[{type:'toggle',key:'on',label:'开关'},{type:'slider',key:'temp',label:'设定温度 ℃',min:16,max:30,step:1}],onState:d=>{B.setLed(led,d.state.on?0x2ecc71:0x868e96);louv.rotation.x=d.state.on?0.5:0;if(window.Scen)Scen.envDirty=true;}});}
  acUnit('客厅',-5.86,2.3,-0.3,Math.PI/2);acUnit('主卧',2.16,2.3,-2.1,Math.PI/2);acUnit('次卧',2.16,2.3,3.9,Math.PI/2);
  function curtain(room,axis,fixed,center,w,y0,y1){const g=new THREE.Group();g.position.set(axis==='x'?center-w/2:fixed,0,axis==='x'?fixed:center-w/2);D.add(g);
    const geo=new THREE.BoxGeometry(axis==='x'?w:0.06,y1-y0,axis==='x'?0.06:w);if(axis==='x')geo.translate(w/2,0,0);else geo.translate(0,0,w/2);
    const panel=new THREE.Mesh(geo,fab(0xd8c7b0));panel.position.y=(y0+y1)/2;panel.castShadow=true;g.add(panel);
    const rail=new THREE.Mesh(new THREE.CylinderGeometry(0.015,0.015,w+0.3,8),dark);rail.position.set(axis==='x'?w/2:0,y1+0.08,axis==='x'?0:w/2);if(axis==='x')rail.rotation.z=Math.PI/2;else rail.rotation.x=Math.PI/2;g.add(rail);
    const d=dev({id:'curtain_'+room+axis,name:'智能窗帘 · '+room,category:'舒适',room,desc:'电动遮光帘，随时间与场景自动开合；夏季遮阳可降低空调负荷约 20%。',object:g,state:{open:100},controls:[{type:'slider',key:'open',label:'开合 %',min:0,max:100,step:5}],onState:dd=>{const s=Math.max(0.03,1-dd.state.open/100);if(axis==='x')panel.scale.x=s;else panel.scale.z=s;}});
    W.curtains[room+axis]=d;return d;}
  curtain('客厅','x',-4.36,-3.9,3.6,0.85,2.5);curtain('客厅','z',-5.84,-2.5,2.4,0.85,2.5);
  curtain('主卧','x',-4.36,4.0,2.4,0.85,2.5);curtain('主卧','z',5.84,-2.5,2.4,0.85,2.5);
  curtain('次卧','x',4.36,4.0,2.4,0.85,2.5);curtain('次卧','z',5.84,2.5,2.4,0.85,2.5);
  // 房间标注
  for(const r of W.rooms){if(r.id==='balcony')continue;const lb=B.label(r.name,{scale:0.55,bg:'rgba(20,30,45,.6)'});lb.position.set(r.cx,2.55,r.cz-0.6);W.g.labels.add(lb);}
};
})();
