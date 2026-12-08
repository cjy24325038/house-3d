/* scenarios.js — 仿真核心：太阳/天空、室内环境、能源、雨水模型、定时任务 */
(function(){
'use strict';
const WF={'晴':1,'多云':0.62,'阴':0.28,'雨':0.12};
const SIDEN={S:[0,0,-1],N:[0,0,1],W:[-1,0,0],E:[1,0,0]};
const S=window.Scen={
  time:12,weather:'晴',autoTime:false,timeSpeed:0.3,scene:'normal',
  timers:[],flags:{},env:{},energy:{pv:0,load:0,grid:0,soc:55,battFlow:0},water:{level:1.8,irrigating:false,rain:0},outdoor:{temp:24,hum:60,pm:35},pmHist:[],autoLight:false,
  init(W){
    this.W=W;S.winInfo=[];for(const id in W.windows){const w=W.windows[id];S.winInfo.push([w.room,w.side,w.area,w]);}
    for(const r of W.rooms){if(r.id==='balcony')continue;S.env[r.id]={temp:24,hum:55,pm:28,co2:520,lux:0};}
    this.applySun();this.simEnv(0);this.simEnergy(0);this.simWater(0);
  },
  after(sec,tag,fn){this.timers.push({t:sec,tag,fn});},
  clearTag(tag){this.timers=this.timers.filter(t=>t.tag!==tag);},
  updateTimers(dt){if(!this.timers.length)return;for(const t of this.timers)t.t-=dt;const fire=this.timers.filter(t=>t.t<=0);this.timers=this.timers.filter(t=>t.t>0);for(const t of fire)try{t.fn();}catch(e){console.error(e);}},
  sunVec(h=S.time){h=B.clamp(h,6,18);const th=(h-6)/12*Math.PI;const el=Math.sin(th)*0.98,az=th-0.35;
    return new THREE.Vector3(Math.cos(az)*Math.cos(el),Math.sin(el),-Math.sin(az)*Math.cos(el)).normalize();},
  daylight(h=S.time){const th=(h-6)/12*Math.PI;return (h<6||h>18)?0:Math.max(0,Math.sin(th));},
  pvKw(h=S.time,wx=S.weather){const d=this.daylight(h);return d<=0?0:5.0*WF[wx]*Math.pow(d,0.75);},
  outdoorT(h=S.time){return 16+9*Math.sin((h-8)/14*Math.PI);},
  loadKw(h=S.time){const D=App.deviceMap;let p=0.25+0.1;for(const r in this.W.lights){const l=D['light_'+r];if(l&&l.state.on)p+=0.05*l.state.bri/100;}
    for(const r in this.W.acs)if(this.W.acs[r].state.on)p+=1.1;
    if(D.hood.state.on)p+=0.2;if(D.tv.state.on)p+=0.15;if(D.freshair.state.on)p+=0.08;if(D.pump.state.on)p+=0.3;
    if(D.heatpump.state.on)p+=((h>=7&&h<9)||(h>=19&&h<22))?0.9:0.15;return p;},
  // ---------- 光照 / 天空 ----------
  applySun(){const d=this.daylight(),wf=WF[S.weather],v=this.sunVec(),L=App.lights,k=Math.pow(Math.max(d,0),0.6)*wf;
    L.sun.position.copy(v).multiplyScalar(60);L.sun.intensity=3.4*k;L.sun.visible=d>0.01;
    L.sun.color.copy(new THREE.Color(0xffa94d).lerp(new THREE.Color(0xfff4e0),Math.min(1,d*2.5)));
    L.hemi.intensity=0.3+0.88*Math.pow(wf,0.5)*d;L.hemi.color.setHex(S.weather==='雨'?0x9fb0c4:0xbfd9ff);
    L.moon.intensity=d>0.02?0:0.62;
    const dd=Math.pow(d,0.55),top=new THREE.Color(0x10203f).lerp(new THREE.Color(0x4a90e2),dd).lerp(new THREE.Color(0x7a8ea3),1-wf),bot=new THREE.Color(0x24365a).lerp(new THREE.Color(0xcfe6f7),dd).lerp(new THREE.Color(0xb9c5d0),1-wf);
    if(d>0&&d<0.35){const s=(0.35-d)/0.35*wf;bot.lerp(new THREE.Color(0xf4a26a),s*0.7);top.lerp(new THREE.Color(0x5c5a9c),s*0.4);}
    const u=App.sky.material.uniforms;u.topColor.value.copy(top);u.bottomColor.value.copy(bot);u.sunDir.value.copy(v);u.sunI.value=k;
    App.scene.fog.color.copy(bot);
    this.W.streetGlow.material.emissiveIntensity=d<0.3?1.5:0.1;
    if(this.W.streetLamp)this.W.streetLamp.intensity=d<0.3?16*(1-0.35*(1-wf)):0;
    const night=d<0.25;if(night!==this.flags.night){this.flags.night=night;if(night&&S.scene!=='离家'){App.deviceMap['light_玄关走廊'].setState({on:true,bri:80});App.deviceMap['light_客厅'].setState({on:true,bri:80});}}
  },
  // ---------- 室内环境 ----------
  simEnv(dt){const W=this.W,D=App.deviceMap,h=S.time;const dtS=dt*240;
    const d=this.daylight(),wf=WF[S.weather];S.outdoor.temp=this.outdoorT(h);S.outdoor.pm=S.flags.pollute?280:(S.weather==='雨'?12:35);S.outdoor.hum=S.weather==='雨'?88:60;
    for(const r of W.rooms){const e=S.env[r.id];if(!e)continue;const ac=W.acs[r.id],acOn=ac&&ac.state.on;
      const win=S.winInfo.filter(w=>w[0]===r.name);const openArea=win.reduce((a,w)=>a+w[2]*Math.max(w[3].open,w[3].target),0);
      const cur=W.curtains[r.id+'x']||W.curtains[r.id+'z'];const curOpen=cur?cur.state.open/100:1;
      let inc=0;const v=this.sunVec();for(const[_,side,area]of win){const n=SIDEN[side];inc+=area*Math.max(0,n[0]*v.x+n[1]*v.y+n[2]*v.z);}
      e.lux=(3000*d*wf+65000*d*wf*inc/r.area)*(curOpen*0.88+0.12);
      const solar=7*d*wf*Math.min(1.2,inc/r.area*2)*(curOpen*0.9+0.1);const target=acOn?ac.state.temp:S.outdoor.temp+solar+(curOpen<0.5?-1.2:0)+(r.id==='kitchen'&&S.flags.cooking?3:0);
      e.temp+=(target-e.temp)*Math.min(1,dtS/(acOn?1200:3600));
      const humT=acOn?48:(r.id==='bath'?72:S.outdoor.hum*0.9);e.hum+=(humT-e.hum)*Math.min(1,dtS/(acOn?1500:6000));
      let pmT=S.outdoor.pm*0.7,k=1.8;if(openArea>0.3){pmT=S.outdoor.pm;k=3*openArea;}if(D.freshair.state.on){pmT=6;k=3.5;}if(r.id==='kitchen'&&S.flags.cooking)pmT=Math.max(pmT,180);
      e.pm+=(pmT-e.pm)*Math.min(1,dtS/3600*k);
      const occ=W.humans.filter(u=>u.root.parent===W.g.people&&u.room()===r).length;const vent=(openArea>0.3?2.5:0.3)+(D.freshair.state.on?2:0);
      e.co2=B.clamp(e.co2+(occ*130-(e.co2-420)*vent)/3600*dtS,400,2500);
    }
    for(const room in W.envSensors){const r=W.rooms.find(x=>x.name===room);if(r&&S.env[r.id])Object.assign(W.envSensors[room].state,{temp:S.env[r.id].temp,hum:S.env[r.id].hum,pm:S.env[r.id].pm,co2:S.env[r.id].co2,lux:S.env[r.id].lux});}
    if((S.flags.pollute||D.freshair.state.on)&&Math.random()<dt*2){S.pmHist.push([+(S.simT||0).toFixed(1),Math.round(S.outdoor.pm),Math.round(S.env.living.pm)]);if(S.pmHist.length>150)S.pmHist.shift();}
  },
  // ---------- 能源 ----------
  simEnergy(dt){const E=S.energy;E.pv=this.pvKw();E.load=this.loadKw();const net=E.pv-E.load,cap=10;let batt=0;
    if(net>0)batt=Math.min(net,3.5,(cap-E.soc/100*cap)*4);else batt=-Math.min(-net,3.5,E.soc/100*cap*4);
    const dtH=dt*(S.autoTime?S.timeSpeed:0.04);E.soc=B.clamp(E.soc+batt*dtH/cap*100,0,100);E.battFlow=batt;E.grid=E.pv-batt-E.load;},
  energyDay(){const pv=[],load=[],soc=[];let s=55;for(let h=0;h<=24;h+=0.5){const p=this.pvKw(h),l=this.loadKw(h);pv.push(+p.toFixed(2));load.push(+l.toFixed(2));let b=B.clamp(p-l,-3.5,3.5);b=b>0?Math.min(b,(10-s/10)*4):-Math.min(-b,s/10*4);s=B.clamp(s+b*0.5,0,100);soc.push(+s.toFixed(1));}return{pv,load,soc};},
  energyCompare(){const base={elec:16.8,water:320,carbon:16.8*0.58+0.6};const{pv,load}=this.energyDay();let imp=0,exp=0,s=55;for(let i=0;i<48;i++){let b=B.clamp(pv[i]-load[i],-3.5,3.5);b=b>0?Math.min(b,(10-s/10)*4):-Math.min(-b,s/10*4);s=B.clamp(s+b*0.5,0,100);const grid=load[i]-pv[i]+b;if(grid>0)imp+=grid*0.5;else exp+=-grid*0.5;}
    const green={elec:+imp.toFixed(1),water:230,carbon:+(imp*0.58+0.3).toFixed(1),exportKwh:+exp.toFixed(1),pvKwh:+(pv.reduce((a,b)=>a+b,0)*0.5).toFixed(1)};return{base,green};},
  // ---------- 雨水 ----------
  simWater(dt){const Wt=S.water,D=App.deviceMap;const raining=(S.weather==='雨'||this.flags.forceRain);Wt.rain=raining?(this.flags.heavy?45:18):0;
    const dtH=dt*(S.autoTime?S.timeSpeed:(this.flags.waterFast?0.12:0.01)); // 仿真小时
    if(raining)Wt.level=Math.min(5,Wt.level+130*0.9*(Wt.rain/1000)*dtH);
    Wt.irrigating=Wt.level>0.1&&(D.pump.state.on||this.flags.irrigate);
    if(Wt.irrigating){Wt.level=Math.max(0,Wt.level-0.6*dtH);Wt.used=(Wt.used||0)+0.6*dtH;}
    const sc=Math.max(0.02,Wt.level/5*1.6);this.W.tankWater.scale.y=sc;this.W.tankWater.position.y=-1.9+sc/2;},
  update(dt,now){
    S.simT=(S.simT||0)+dt;
    if(S.autoTime){S.time=(S.time+dt*S.timeSpeed)%24;UI.syncTime();}
    this.updateTimers(dt);this.applySun();this.simEnv(dt);this.simEnergy(dt);this.simWater(dt);
    if(S.autoLight&&!this.flags.sceneLock){for(const room in this.W.presence){const present=this.W.humans.some(u=>u.root.parent===this.W.g.people&&u.room()&&u.room().name===room);const l=App.deviceMap['light_'+room];
      if(l&&present&&!l.state.on)l.setState({on:true,bri:100});if(l&&!present&&l.state.on)l.setState({on:false});}}
  }
};
window.Scen=S;
})();
