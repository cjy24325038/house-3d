/* scenes.js — 安全 / 舒适 / 绿色 / 智慧 四类交互场景与特效 */
(function(){
'use strict';
const S=window.Scen;let W;const FX={ribbons:[]};
const dev=id=>App.deviceMap[id];
const FIRE_STEPS=['厨房灶台起火，烟雾上升扩散','烟雾探测器检测到烟雾，触发报警','防火门关闭、应急照明与出口标志点亮','系统计算并高亮疏散路线，人员撤离','全部人员到达安全集合点'];
const CALL_STEPS=['按下呼叫按钮，按钮变为红色报警状态','声光报警器鸣响闪烁','三维场景高亮求助房间与具体位置','物业值班终端 / 家人手机收到求助推送'];
const BF_STEPS=['主卧门洞宽 0.9m（≥0.8m）✓ 无门槛','走廊净宽 2.8m，转弯空间充足 ✓','卫生间门洞 0.9m，门扇 90° 开启 ✓','卫生间内 1.5m×1.5m 轮椅回转空间 ✓','连续安全抓杆 + 折叠淋浴座椅 ✓','全程无高差，家具未侵占通道 ✓'];
const GAS_STEPS=['燃气管路泄漏，浓度持续上升','燃气传感器报警（>8% LEL），声光警报','联动①：电磁切断阀自动关闭气源','联动②：油烟机排风 + 窗户开启 + 新风换气','浓度降至安全值，警报解除'];
const AQ_STEPS=['室外 PM2.5 飙升至 280（雾霾）','室内 PM2.5 缓慢渗透、超标（>75）','新风 + PM2.5 净化自动启动','室内 PM2.5 降至 15，空气质量优'];
const FALL_STEPS=['老人拄拐从主卧步行至客厅','人体存在传感器检测到跌倒姿态','声光报警 + 自动开启照明','位置高亮，通知紧急联系人与物业'];

S.initFX=function(){W=this.W;const G=W.g.effects;
  FX.smoke=new Particles(500,{size:.45,color:0x444444,opacity:.45,gravity:.5,spread:.3,life:[2,4]});G.add(FX.smoke.points);
  FX.gas=new Particles(400,{size:.3,color:0xa0e0a0,opacity:.28,gravity:.15,spread:.4,life:[2,4]});G.add(FX.gas.points);
  FX.airflow=new Flow([[0,1,-9],[0,1,-8]],{color:0x74c0fc,size:.13,speed:.35,count:170});G.add(FX.airflow.group);
  FX.energy=new Flow(ENERGY_PATHS,{color:0xffd43b,size:.15,speed:.4,count:150});G.add(FX.energy.group);
  FX.grid=new Flow([[6.13,1.0,1.0],[7.5,0.3,1.6],[9,0.3,4.5],[9,2.6,4.5]],{color:0xff8787,size:.12,speed:.35,count:40});G.add(FX.grid.group);
  FX.water=new Flow(WATER_PATHS,{color:0x4dabf7,size:.15,speed:.4,count:160});G.add(FX.water.group);
  FX.rain=new Rain(44,2600);G.add(FX.rain.points);
  FX.spray=new Particles(700,{size:.07,color:0xbfe3ff,opacity:.75,gravity:-4,spread:.04,life:[.5,.9]});G.add(FX.spray.points);
  FX.fireLight=new THREE.PointLight(0xff6a00,0,6,2);FX.fireLight.position.copy(W.stovePos);FX.fireLight.position.y+=0.3;G.add(FX.fireLight);
  FX.energy.setVisible(false);FX.grid.setVisible(false);FX.water.setVisible(false);FX.airflow.setVisible(false);
};
const ENERGY_PATHS=[
  [[3,3.9,-0.5],[5.5,3.7,0.6],[6.3,2.6,1.0],[6.13,1.7,1.0]],
  [[6.13,0.9,1.0],[6.4,0.9,1.6],[6.65,0.9,2.2]],
  [[6.13,1.25,1.0],[5.9,2.7,1.0],[4.5,2.7,1.0],[3.9,2.7,-1.6]],
  [[5.9,2.7,1.0],[2.6,2.7,1.0],[0.5,2.7,1.5]],
  [[0.5,2.7,1.5],[-1.8,2.7,0.3],[-3.4,2.7,-1.6]],
  [[0.5,2.7,1.5],[-1.4,2.7,1.9],[-3.2,2.7,2.6]],
  [[0.5,2.7,1.5],[0.5,2.7,0.2],[0.5,2.7,-2.4]],
  [[0.5,2.7,1.5],[0.5,2.7,2.4],[3.9,2.7,2.2]]];
const WATER_PATHS=[
  [[-3,3.35,-5.0],[3,3.35,-5.0],[6.3,3.35,4.7],[6.35,2.0,4.7],[6.35,-0.9,4.7],[7.5,-0.9,4.7],[8.6,-0.9,4.0],[8.8,-1.0,3.3]],
  [[8.8,-0.6,3.3],[-7.5,-0.6,-3],[-7.5,0.1,-3]],[[8.8,-0.6,3.3],[-7.5,-0.6,4],[-7.5,0.1,4]],
  [[8.8,-0.6,3.3],[8.6,-0.6,-4],[8.6,0.1,-4]],[[8.8,-0.6,3.3],[3.5,-0.6,7.5],[3.5,0.1,7.5]]];

S.updateFX=function(dt,now){
  if(S.fire&&S.fire.on){for(let i=0;i<3;i++)FX.smoke.spawn(W.stovePos);FX.fireLight.intensity=2.2+Math.sin(now*18)*0.6;}else FX.fireLight.intensity=0;
  if(S.flags.gasLeak)for(let i=0;i<2;i++)FX.gas.spawn(W.stovePos);
  FX.smoke.update(dt);FX.gas.update(dt);FX.airflow.update(dt);FX.energy.update(dt);FX.water.update(dt);FX.grid.update(dt);FX.rain.update(dt);FX.spray.update(dt);
  for(const r of FX.ribbons)r.update(dt);
  FX.rain.points.visible=!!(S.weather==='雨'||S.flags.forceRain);
  if(FX.energy.group.visible){const E=S.energy;FX.energy.setIntensity(Math.max(.05,E.pv/5));FX.grid.setIntensity(Math.max(.05,Math.abs(E.grid)/3));FX.grid.group.children.forEach(c=>{if(c.material)c.material.color.setHex(E.grid>=0?0x69db7c:0xff8787);});}
  if(FX.water.group.visible)FX.water.setIntensity(S.flags.forceRain?1:.3);
  if(S.water.irrigating)for(const sp of W.sprinklers)if(Math.random()<dt*70)FX.spray.spawn(sp.position.clone().add(new THREE.Vector3(0,0.25,0)),new THREE.Vector3((Math.random()-.5)*2.4,2.4+Math.random(),(Math.random()-.5)*2.4),0.9);
  if(S.flags.activity)for(const who of['father','mother','child','grandma']){const h=W.people[who];W.activity.add(h.root.position.x,h.root.position.z,dt*0.5);}
  if(W.heatMode==='activity')W.activity.update(dt);
  if(S.flags.airflow){S._afT=(S._afT||0)+dt;if(S._afT>0.8){S._afT=0;S.updateAirflow();}}
  if(W.heatMode==='env'){const m=W.heatMetric;const rs=W.rooms.filter(r=>r.heat&&S.env[r.id]);const vals=rs.map(r=>S.env[r.id][m]);const mn=Math.min(...vals),mx=Math.max(...vals);
    for(const r of rs){const v=S.env[r.id][m];r.heat.set(mx-mn>1e-6?(v-mn)/(mx-mn):0.5,[0.5,0.5]);}}
};
const roomByName=n=>W.rooms.find(r=>r.name===n);
const ribbonsFor=()=>FX.ribbons;
function addRibbon(pts,color){const rb=new RouteRibbon(pts,{color});W.g.effects.add(rb.mesh);FX.ribbons.push(rb);return rb;}
function clearRibbons(){for(const rb of FX.ribbons){W.g.effects.remove(rb.mesh);rb.mesh.geometry.dispose();}FX.ribbons.length=0;}
function roofForScene(){if(W.g.roof.visible){S._roofScene=true;W.setRoof(false);}}
function roofRestore(){if(S._roofScene){S._roofScene=false;W.setRoof(true);}}
function humansHome(){for(const k in W.people){const h=W.people[k];h.path=null;h.walking=false;h.resetPose();const p=W.homes[k];h.root.parent.remove(h.root);W.g.people.add(h.root);h.setPosition(p[0],W.FY,p[1]);}}

// ============================== 安全 ==============================
S.fireStart=function(){roofForScene();if(S.fire&&S.fire.on)return;S.fire={on:true,arrived:0,total:4};UI.notify('⚠ 模拟：厨房灶台起火，烟雾扩散','fault');UI.steps('fire',FIRE_STEPS,1);
  Scen.after(1.0,'fire',()=>{W.smoke['厨房'].setStatus('fault','烟雾浓度超标');W.alarmFlash=true;dev('siren').setState({on:true});dev('alarmlamp').setState({on:true});UI.notify('厨房烟雾探测器报警 → 声光报警器启动','fault');UI.steps('fire',FIRE_STEPS,2);});
  Scen.after(1.3,'fire',()=>{const h=W.people.mother,pts=[[h.root.position.x,h.root.position.z],...W.findRoute('kitchenC','safe',[])];addRibbon(pts,0x51cf66);h.moveTo(pts,1.7,()=>{S.fire.arrived++;UI.notify(`妈妈 已沿疏散路线到达安全区域（${S.fire.arrived}/${S.fire.total}）`,'ok');});});
  Scen.after(2.6,'fire',()=>{W.setDoor('kitchen',0);dev('emg').setState({on:true});dev('exitsign').setState({on:true});UI.notify('厨房防火门自动关闭 · 应急照明 / 疏散指示点亮','warn');UI.steps('fire',FIRE_STEPS,3);});
  Scen.after(3.4,'fire',()=>{for(const[who,node]of[['father','livingC'],['child','childC'],['grandma','masterC']]){const h=W.people[who];const path=W.findRoute(node,'safe',['kitchenC','kitchenDoor']);if(!path)continue;
      const pts=[[h.root.position.x,h.root.position.z],...path];addRibbon(pts,0x51cf66);h.moveTo(pts,who==='grandma'?1.1:1.7,()=>{S.fire.arrived++;UI.notify(`${h.name} 已沿疏散路线到达安全区域（${S.fire.arrived}/${S.fire.total}）`,'ok');if(S.fire.arrived>=S.fire.total)UI.steps('fire',FIRE_STEPS,5);});}
    UI.notify('根据起火位置动态计算疏散路线（避开厨房），人员开始疏散','warn');UI.steps('fire',FIRE_STEPS,4);});
  App.ctrl.flyTo(new THREE.Vector3(-0.5,6.8,8.6),new THREE.Vector3(-0.8,0.4,0.6),1.4);};
S.fireReset=function(){roofRestore();S.fire.on=false;Scen.clearTag('fire');FX.smoke.clear();clearRibbons();for(const k in W.smoke)W.smoke[k].setStatus('normal');W.alarmFlash=false;dev('siren').setState({on:false});dev('alarmlamp').setState({on:false});dev('emg').setState({on:false});dev('exitsign').setState({on:false});W.setDoor('kitchen',1);humansHome();UI.steps('fire',FIRE_STEPS,0);};

S.fallStart=function(){roofForScene();if(S.flags.fall)return;S.flags.fall=true;UI.notify('模拟：奶奶拄拐从主卧走向客厅','warn');UI.steps('fall',FALL_STEPS,1);
  const g=W.people.grandma;{const p=PRESETS.livingTop;App.ctrl.flyTo(new THREE.Vector3(...p.pos),new THREE.Vector3(...p.target),1.4);}
  g.moveTo([[2.6,-1.6],[2.0,-0.85],[0.8,-0.6],[0.2,-0.85],[-1.0,-0.85],[-2.2,-1.4]],0.75,()=>{
    Scen.after(0.8,'fall',()=>{g.fall();UI.steps('fall',FALL_STEPS,2);});
    Scen.after(2.2,'fall',()=>{W.presence['客厅'].setStatus('fault','检测到跌倒姿态');W.alarmFlash=true;dev('siren').setState({on:true});dev('light_客厅').setState({on:true,bri:100});dev('light_玄关走廊').setState({on:true,bri:100});for(const n of W.nightLights)n.setState({on:true});const r=roomByName('客厅');r.flash=true;r.heat.mesh.visible=true;
      UI.notify('⚠ 检测到老人跌倒！位置：客厅。已开启照明并通知紧急联系人 / 物业','fault');UI.steps('fall',FALL_STEPS,4);});});};
S.fallReset=function(){roofRestore();S.flags.fall=false;Scen.clearTag('fall');humansHome();W.presence['客厅'].setStatus('normal');W.alarmFlash=false;dev('siren').setState({on:false});const r=roomByName('客厅');r.flash=false;r.heat.mesh.visible=(W.heatMode==='env');UI.steps('fall',FALL_STEPS,0);};

S.callStart=function(name){roofForScene();const b=dev('call_'+name);b.setState({active:true});dev('siren').setState({on:true});W.alarmFlash=true;const r=roomByName(name);r.flash=true;r.heat.mesh.visible=true;
  UI.notify(`${name} 一键呼叫！按钮变红 · 声光报警 · 已推送至物业值班终端`,'fault');UI.steps('call',CALL_STEPS,CALL_STEPS.length);
  const p=PRESETS[name==='主卧'?'masterTop':name==='卫生间'?'bathTop':'livingTop'];App.ctrl.flyTo(new THREE.Vector3(...p.pos),new THREE.Vector3(...p.target),1.3);};
S.callReset=function(){roofRestore();for(const k in W.callButtons)W.callButtons[k].setState({active:false});dev('siren').setState({on:false});W.alarmFlash=false;for(const r of W.rooms)if(r.heat){r.flash=false;r.heat.mesh.visible=(W.heatMode==='env');}UI.steps('call',CALL_STEPS,0);};

// ============================== 舒适 ==============================
S.setHeatMode=function(mode,metric){W.setHeat(mode,metric);if(mode!=='none')roofForScene();else roofRestore();UI.chartMode=mode==='env'?'env-'+metric:mode==='activity'?'activity':null;if(UI.chartMode)UI.tickChart();else UI.hideChart();};
S.toggleAirflow=function(on){S.flags.airflow=on;if(!on){roofRestore();FX.airflow.setVisible(false);FX.airflow.setPaths([[0,1,-9],[0,1,-8]]);UI.refreshTab();return;}roofForScene();App.ctrl.flyTo(new THREE.Vector3(0.4,7.2,6.6),new THREE.Vector3(0,1.2,-0.2),1.4);S.updateAirflow();UI.refreshTab();};
S.updateAirflow=function(){
  const w=id=>W.windows[id],open=id=>w(id).target>0.3||w(id).open>0.3,doorOpen=W.doors.entrance.target>0.5;const paths=[];let area=0;
  if(open('livS')&&open('childN'))paths.push([[-5.1,1.6,-4.6],[-4.6,1.5,-3.4],[-3.5,1.4,-1.5],[-1.0,1.4,-0.85],[0.2,1.4,-0.85],[0.5,1.4,0.6],[0.5,1.4,2.2],[2.0,1.4,2.05],[3.6,1.4,2.2],[4.0,1.6,4.6]]),area+=1.0;
  if(open('balcony')&&open('kitchenN'))paths.push([[-3.2,1.5,-4.6],[-3.3,1.5,-2.5],[-3.7,1.5,0.9],[-3.7,1.5,2.0],[-4.0,1.6,4.6]]),area+=2.0;
  if(open('livS')&&doorOpen)paths.push([[-5.1,1.6,-4.6],[-4.6,1.5,-3.4],[-3.5,1.4,-1.5],[-1.0,1.4,-0.85],[0.2,1.4,-0.85],[0.5,1.4,0.6],[0.5,1.4,2.2],[0.5,1.4,4.4]]),area+=1.0;
  if(open('masterS')&&open('masterE'))paths.push([[4.0,1.6,-4.6],[4.0,1.5,-3.0],[5.9,1.6,-2.5]]),area+=2.0;
  if(open('livW')&&open('childN'))paths.push([[-5.9,1.6,-2.5],[-4.8,1.5,-2.0],[-3.5,1.4,-1.5],[-1.0,1.4,-0.85],[0.2,1.4,-0.85],[0.5,1.4,0.6],[0.5,1.4,2.2],[2.0,1.4,2.05],[3.6,1.4,2.2],[4.0,1.6,4.6]]),area+=2.0;
  const had=FX.airflow.curves.length;FX.airflow.setPaths(paths.length?paths:[[0,1,-9],[0,1,-8]]);FX.airflow.setVisible(paths.length>0);FX.airflow.setIntensity(1);
  const vol=W.rooms.filter(r=>r.id!=='balcony').reduce((a,r)=>a+r.vol,0);S.ach=+(area*0.5*0.6*3600/vol).toFixed(1);
  if(paths.length!==had)UI.notify(paths.length?`自然通风路径：${paths.length} 条，开启面积 ${area.toFixed(1)}m²，预计换气 ${S.ach} 次/h`:'请先打开外窗（点击“打开所有外窗”）','ok');UI.refreshTab();};
S.activityStart=function(){if(S.flags.activity)return;roofForScene();S.flags.activity=true;W.setHeat('activity');UI.chartMode='activity';
  for(const who of['father','mother','child','grandma']){const h=W.people[who],pts=W.dailyRoutes[who];let i=0;const step=()=>{if(!S.flags.activity)return;h.moveTo([pts[i]],who==='child'?1.1:who==='grandma'?0.8:1.5,()=>Scen.after(0.5,'act',step));i=(i+1)%pts.length;};step();}
  const p=PRESETS.actmap;App.ctrl.flyTo(new THREE.Vector3(...p.pos),new THREE.Vector3(...p.target),1.6);
  UI.notify('开始模拟家庭成员一天的活动轨迹（加速），地面热力图实时累积，越红代表停留时间越长','ok');UI.refreshTab();};
S.activityReset=function(){roofRestore();S.flags.activity=false;Scen.clearTag('act');W.activity.clear();W.setHeat('none');humansHome();UI.chartMode=null;UI.hideChart();UI.refreshTab();};
S.barrierStart=function(){roofForScene();if(S.flags.barrier)return;S.flags.barrier=true;const wc=W.wheelchair,g=W.people.grandma;wc.root.visible=true;wc.setPosition(2.9,W.FY,-2.3);
  g.root.parent.remove(g.root);wc.root.add(g.root);g.root.position.set(0,0.51-0.52*g.H,-0.05);g.root.rotation.y=0;g.sit();W.setDoor('bath',0.95);W.setDoor('master',0.9);
  const route=[[2.9,-2.3],[2.5,-1.6],[2.0,-0.85],[0.8,-0.6],[0.75,-1.5],[0.75,-3.1],[0.75,-1.5],[0.5,-0.3],[0.5,0.6],[0.2,-0.85],[-1.0,-0.85],[-2.3,-1.3],[-3.3,-2.6]];
  S.barrierRibbon=addRibbon(route,0x15aabf);wc.moveTo(route,0.75);UI.steps('barrier',BF_STEPS,BF_STEPS.length);UI.notify('轮椅通行验证：主卧 → 走廊 → 卫生间 → 客厅，通道净宽均 ≥0.9m','ok');
  App.ctrl.flyTo(new THREE.Vector3(0.7,8.6,1.4),new THREE.Vector3(0.5,0.2,-1.8),1.3);};
S.barrierReset=function(){roofRestore();S.flags.barrier=false;const wc=W.wheelchair;wc.path=null;wc.root.visible=false;clearRibbons();W.setDoor('bath',0.6);W.setDoor('master',0.85);humansHome();UI.steps('barrier',BF_STEPS,0);};

// ============================== 绿色 ==============================
S.setFlow=function(mode){FX.energy.setVisible(mode==='energy');FX.grid.setVisible(mode==='energy');FX.water.setVisible(mode==='water');S.flowMode=mode;
  if(mode==='water'){S.flags.forceRain=true;S.flags.waterFast=true;W.setUnderground(true);dev('pump').setState({on:true});UI.chartMode='water';UI.notify('雨水回用演示：切换为降雨 → 屋面收集 → 过滤 → 地下蓄水池 → 喷灌回用','ok');}
  else{S.flags.forceRain=false;S.flags.waterFast=false;W.setUnderground(false);dev('pump').setState({on:false});roofRestore();}
  if(mode==='energy'){roofForScene();UI.chartMode='energy';UI.notify('能量流动演示：光伏 → 逆变器 → 储能 / 家庭负载 / 电网','ok');}
  if(mode==='none'){UI.chartMode=null;UI.hideChart();}
  if(UI.chartMode)UI.tickChart();UI.refreshTab();};
S.compare=function(){UI.chartMode='compare';UI.tickChart();};

// ============================== 智慧 ==============================
S.applyScene=function(name){S.scene=name;S.autoLight=false;const D=dev,acts=[];
  const light=(r,on,bri=100,ct=4000)=>{D('light_'+r).setState({on,bri,ct});acts.push(`${r}灯 ${on?'开启 '+bri+'%':'关闭'}`);};
  const curtainAll=v=>{for(const k in W.curtains)W.curtains[k].setState({open:v});acts.push(`窗帘${v?'全部拉开':'全部关闭'}`);};
  const ac=(r,on,t=26)=>{if(W.acs[r]){W.acs[r].setState({on,temp:t});acts.push(`${r}空调 ${on?'开启 '+t+'℃':'关闭'}`);}};
  const nights=v=>{for(const n of W.nightLights)n.setState({on:v});if(v)acts.push('感应夜灯开启');};
  if(name==='回家'){D('lock').setState({locked:false});acts.push('智能门锁解锁');light('玄关走廊',true,100);light('客厅',true,100,4500);light('厨房',true,100);light('主卧',false);light('次卧',false);light('卫生间',false);curtainAll(100);ac('客厅',true,26);ac('主卧',true,26);D('tv').setState({on:false});D('camera').setState({armed:false});acts.push('摄像头撤防');}
  if(name==='离家'){for(const r in W.lights)light(r,false);nights(false);curtainAll(0);for(const r in W.acs)ac(r,false);D('tv').setState({on:false});D('freshair').setState({on:false});D('lock').setState({locked:true});acts.push('门锁上锁');D('camera').setState({armed:true});acts.push('摄像头布防');}
  if(name==='睡眠'){for(const r in W.lights)light(r,false);light('主卧',true,12,2700);nights(true);curtainAll(0);for(const r in W.acs)ac(r,false);ac('主卧',true,25);D('tv').setState({on:false});D('lock').setState({locked:true});acts.push('门锁上锁');}
  if(name==='观影'){for(const r in W.lights)light(r,false);light('客厅',true,8,3000);light('玄关走廊',true,40);curtainAll(0);ac('客厅',true,25);D('tv').setState({on:true});acts.push('电视开启');}
  UI.notify(`场景模式「${name}」：已联动 ${acts.length} 项设备`,'ok');UI.steps('scene',acts,acts.length);UI.refreshTab();};
S.gasStart=function(){roofForScene();if(S.flags.gasLeak)return;S.flags.gasLeak=true;UI.notify('⚠ 模拟：厨房燃气管路泄漏','fault');UI.steps('gas',GAS_STEPS,1);
  Scen.after(1.5,'gas',()=>{dev('gas').setStatus('fault','燃气浓度 12% LEL');W.alarmFlash=true;dev('siren').setState({on:true});UI.notify('燃气传感器报警（浓度 > 8% LEL）','fault');UI.steps('gas',GAS_STEPS,2);});
  Scen.after(3.0,'gas',()=>{dev('gasvalve').setState({open:false});UI.notify('联动①：电磁阀自动切断燃气','warn');UI.steps('gas',GAS_STEPS,3);});
  Scen.after(4.2,'gas',()=>{dev('hood').setState({on:true});W.setAllWindows(0.7);dev('freshair').setState({on:true});UI.notify('联动②：油烟机排风 + 窗户开启 + 新风换气','warn');UI.steps('gas',GAS_STEPS,4);});
  Scen.after(8,'gas',()=>{S.flags.gasLeak=false;UI.notify('联动③：浓度降至安全值，警报解除，通风继续','ok');UI.steps('gas',GAS_STEPS,5);});
  Scen.after(11,'gas',()=>{dev('gas').setStatus('normal');W.alarmFlash=false;dev('siren').setState({on:false});});
  App.ctrl.flyTo(new THREE.Vector3(-0.4,7.2,5.4),new THREE.Vector3(-4.3,0.8,2.0),1.3);};
S.gasReset=function(){roofRestore();S.flags.gasLeak=false;Scen.clearTag('gas');FX.gas.clear();dev('gas').setStatus('normal');dev('gasvalve').setState({open:true});W.alarmFlash=false;dev('siren').setState({on:false});dev('hood').setState({on:false});dev('freshair').setState({on:false});W.setAllWindows(0);UI.steps('gas',GAS_STEPS,0);};
S.aqStart=function(){roofForScene();if(S.flags.pollute)return;S.flags.pollute=true;S.pmHist=[];UI.chartMode='aq';UI.notify('模拟：室外 PM2.5 升至 280 μg/m³（雾霾），室内缓慢渗透','warn');UI.steps('aq',AQ_STEPS,1);
  Scen.after(4,'aq',()=>{UI.steps('aq',AQ_STEPS,2);UI.notify('室内 PM2.5 超标（>75），触发新风系统','warn');});
  Scen.after(6,'aq',()=>{dev('freshair').setState({on:true,auto:true});UI.steps('aq',AQ_STEPS,3);UI.notify('新风 + PM2.5 净化启动，引入过滤后的新鲜空气','ok');});
  Scen.after(16,'aq',()=>{UI.steps('aq',AQ_STEPS,4);UI.notify('室内 PM2.5 降至 15 以下，空气质量优','ok');});
  App.ctrl.flyTo(new THREE.Vector3(3.2,6.2,6.8),new THREE.Vector3(-0.6,1.0,1.4),1.4);};
S.aqReset=function(){roofRestore();S.flags.pollute=false;Scen.clearTag('aq');dev('freshair').setState({on:false});UI.steps('aq',AQ_STEPS,0);};
S.setOm=function(on){S.om=on;W.statusSprites(on);if(!on){W.setIsolate(null);}UI.notify(on?'进入数字孪生运维模式：绿=正常 黄=预警 红=故障；点击设备定位并隔离显示':'退出运维模式','ok');UI.refreshTab();};
S.fault=function(id,msg){const d=dev(id);d.setStatus('fault',msg||'模拟故障');UI.notify(`⚠ ${d.name}：${d.statusMsg}。系统已自动定位故障设备，其余构件透明化`,'fault');const f=W.focus(d);App.ctrl.flyTo(f.pos,f.target,1.2);W.setIsolate(d);App.select(d);};
S.omReset=function(){for(const id of['heatpump','pump','freshair','inverter','battery','hood'])dev(id).setStatus('normal');W.setIsolate(null);UI.notify('已恢复全部设备正常运行','ok');UI.refreshTab();};
S.setRoof=function(v){W.setRoof(v);};
})();
