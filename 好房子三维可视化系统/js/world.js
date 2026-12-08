/* world.js — 世界 API：动画更新、分层/剖切/隔离/高亮、路网寻路、热力图 */
(function(){
'use strict';
window.finalizeWorld=function(W){
  const G=W.g,scene=App.scene;
  // 门窗：设备状态 → 目标值（由 update 做平滑动画）
  for(const id in W.windows){const w=W.windows[id],d=App.deviceMap['win_'+id];d.onState=dd=>{w.target=dd.state.open/100;};}
  for(const id in W.doors){const dr=W.doors[id],d=App.deviceMap['door_'+id];d.onState=dd=>{dr.target=dd.state.open/100;};}
  // 热力图平面
  for(const r of W.rooms){if(r.id==='balcony')continue;const hp=new HeatPlane(r.cx,r.cz,r.w-0.2,r.d-0.2);G.effects.add(hp.mesh);r.heat=hp;}
  W.activity=new ActivityHeat(12,9,4);G.effects.add(W.activity.mesh);
  W.heatMode='none';W.heatMetric='temp';

  // 选中高亮框
  const hlBox=new THREE.Box3();const hl=new THREE.Box3Helper(hlBox,0xffd43b);hl.material.depthTest=false;hl.material.transparent=true;hl.material.opacity=.95;hl.visible=false;hl.renderOrder=30;scene.add(hl);W._hl=hl;W._hlBox=hlBox;
  const ghost=new THREE.MeshBasicMaterial({color:0xc8d2dc,transparent:true,opacity:.1,depthWrite:false});W._ghost=ghost;W._iso=null;
  // 剖切平面
  W.section={on:false,axis:'y',pos:1.4,plane:new THREE.Plane(new THREE.Vector3(0,-1,0),1.4)};
  const clipGroups=[G.structure,G.roof,G.furniture,G.devices,G.outdoor];
  W.setSection=function(on,axis,pos){const s=W.section;if(axis!==undefined)s.axis=axis;if(pos!==undefined)s.pos=pos;s.on=on;
    const n={x:[-1,0,0],y:[0,-1,0],z:[0,0,-1]}[s.axis];s.plane.normal.set(n[0],n[1],n[2]);s.plane.constant=s.pos;
    for(const g of clipGroups)g.traverse(o=>{if(!o.material)return;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if(!m.isMeshStandardMaterial&&!m.isMeshBasicMaterial&&!m.isMeshPhysicalMaterial)continue;m.clippingPlanes=on?[s.plane]:null;m.clipShadows=true;}});};
  W.setLayer=function(name,v){const map={structure:G.structure,furniture:G.furniture,devices:G.devices,people:G.people,outdoor:G.outdoor,roof:G.roof,labels:G.labels};if(name==='glass'){B.glass.visible=v;return;}if(map[name])map[name].visible=v;};
  W.setUnderground=function(v){W.ground.visible=!v;W.soil.visible=v;};
  W.setRoof=function(v){G.roof.visible=v;};
  W.setIsolate=function(d){ // 数字孪生：其余构件透明化
    if(W._iso){for(const m of W._iso){if(m.userData._mat){m.material=m.userData._mat;delete m.userData._mat;}}W._iso=null;}
    if(!d)return;const list=[];const keep=d.object;
    for(const g of [G.structure,G.roof,G.furniture,G.devices,G.outdoor]){g.traverse(o=>{if(o.isMesh&&!o.material.clippingPlanes&&o.material!==ghost){let p=o,inside=false;while(p){if(p===keep){inside=true;break;}p=p.parent;}if(!inside){list.push(o);}}});}
    for(const m of list){m.userData._mat=m.material;m.material=ghost;}W._iso=list;};
  W.highlight=function(d){W._hlTarget=d?d.object:null;hl.visible=!!d;};
  W.statusSprites=function(v){for(const d of App.devices){if(['结构','家具','室外','人物','房间'].includes(d.category))continue;
      if(!d.sprite){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:B.circleTex(),color:B.statusColor[d.status]||0x2ecc71,depthTest:false,transparent:true,opacity:.95}));s.scale.set(.36,.36,1);s.renderOrder=25;scene.add(s);d.sprite=s;d.spritePos=true;}
      if(d.spritePos){const b=new THREE.Box3().setFromObject(d.object);const c=b.getCenter(new THREE.Vector3());d.sprite.position.set(c.x,b.max.y+0.22,c.z);d.spritePos=false;}
      d.sprite.visible=v;}};
  W.focus=function(d){const b=new THREE.Box3().setFromObject(d.object),c=b.getCenter(new THREE.Vector3());let dir=new THREE.Vector3(c.x,0,c.z);if(dir.length()<1.5)dir.set(0.7,0,0.7);dir.normalize();
    const size=b.getSize(new THREE.Vector3()).length();const dist=Math.max(2.2,Math.min(6,size*1.6+1.5));return {pos:new THREE.Vector3(c.x+dir.x*dist,c.y+1.4,c.z+dir.z*dist),target:c.clone()};};
  W.findRoute=function(from,to,blocked=[]){const adj={};for(const[a,b]of W.routeEdges){(adj[a]=adj[a]||[]).push(b);(adj[b]=adj[b]||[]).push(a);}
    const prev={[from]:null},q=[from];while(q.length){const n=q.shift();if(n===to)break;for(const m of adj[n]||[]){if(m in prev||blocked.includes(m))continue;prev[m]=n;q.push(m);}}
    if(!(to in prev))return null;const path=[];let n=to;while(n){path.unshift(n);n=prev[n];}return path.map(k=>W.routeNodes[k].slice());};
  W.setAllWindows=function(t){for(const id in W.windows){App.deviceMap['win_'+id].setState({open:Math.round(t*100)});}};
  W.roomOfNode=(n)=>{const p=W.routeNodes[n];const r=W.roomAt(p[0],p[1]);return r?r.name:null;};
  W.setHeat=function(mode,metric){W.heatMode=mode;W.heatMetric=metric||W.heatMetric;for(const r of W.rooms)if(r.heat)r.heat.mesh.visible=(mode==='env');W.activity.mesh.visible=(mode==='activity');};

  W.t=0;
  W.update=function(dt,now){W.t+=dt;
    for(const id in W.doors){const d=W.doors[id];if(Math.abs(d.open-d.target)>0.002){d.open+=Math.sign(d.target-d.open)*Math.min(dt*1.6,Math.abs(d.target-d.open));d.setOpen(d.open);}}
    for(const id in W.windows){const w=W.windows[id];if(Math.abs(w.open-w.target)>0.002){w.open+=Math.sign(w.target-w.open)*Math.min(dt*1.2,Math.abs(w.target-w.open));w.setOpen(w.open);}}
    for(const h of W.humans)h.update(dt,now);W.wheelchair.update(dt);
    if(W.heatPumpBlades&&App.deviceMap.heatpump.state.on)W.heatPumpBlades.rotation.z+=dt*6;
    if(W.freshAirFan&&App.deviceMap.freshair.state.on)W.freshAirFan.rotation.x+=dt*8;
    // 报警闪烁
    if(W.alarmFlash){const k=(Math.sin(now*8)>0)?1:0;W.alarmLamp.material=B.solid(k?0xff2d2d:0x5a1010,k?{emissive:0xff2d2d,emissiveIntensity:2}:{});if(W.exitSign)W.exitSign.material.emissiveIntensity=App.deviceMap.exitsign.state.on?(k?2.5:0.6):0.05;}
    if(W._hlTarget){W._hlBox.setFromObject(W._hlTarget);W._hlBox.expandByScalar(0.05);}
    for(const r of W.rooms)if(r.heat&&r.flash)r.heat.flash(true);
    if(W.camG&&App.deviceMap.camera.state.armed)W.camG.rotation.y=Math.sin(now*0.8)*0.6;
  };
};
})();
