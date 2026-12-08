/* controls.js — 相机控制：轨道视角（旋转/缩放/平移）+ 第一人称漫游（WASD）+ 预设视点平滑飞行 */
(function(){
'use strict';
class CameraController{
  constructor(camera,dom,onClick){
    this.camera=camera;this.dom=dom;this.onClick=onClick;
    this.mode='orbit';this.target=new THREE.Vector3(0,1.0,0);
    this.radius=24;this.theta=0.75;this.phi=1.05;
    this.thetaS=this.theta;this.phiS=this.phi;this.radiusS=this.radius;   // 平滑后的实际角度/距离（阻尼跟随，消除拖动抖动）
    this.roamPos=new THREE.Vector3(0.5,1.6,2.6);this.yaw=Math.PI;this.pitch=-0.05;
    this.keys=new Set();this.fly=null;this.autoOrbit=false;this._down=null;this._drag=false;
    camera.rotation.order='YXZ';
    dom.addEventListener('pointerdown',e=>this.onDown(e));
    window.addEventListener('pointermove',e=>this.onMove(e));
    window.addEventListener('pointerup',e=>this.onUp(e));
    dom.addEventListener('wheel',e=>this.onWheel(e),{passive:false});
    dom.addEventListener('contextmenu',e=>e.preventDefault());
    window.addEventListener('keydown',e=>{const t=e.target.tagName;if(t==='INPUT'||t==='SELECT'||t==='TEXTAREA')return;this.keys.add(e.code);if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyQ','KeyE'].includes(e.code))e.preventDefault();});
    window.addEventListener('keyup',e=>this.keys.delete(e.code));
  }
  onDown(e){this.fly=null;this._down={b:e.button,t:performance.now()};this._drag=false;try{this.dom.setPointerCapture(e.pointerId);}catch(_){}}
  onMove(e){if(!this._down)return;let dx=e.movementX||0,dy=e.movementY||0;
    // 指针捕获或跨屏时偶尔会给出异常大的位移，直接使用会让视角瞬移（看起来像闪跳），先限幅
    if(Math.abs(dx)>120)dx=Math.sign(dx)*120;if(Math.abs(dy)>120)dy=Math.sign(dy)*120;
    if(Math.abs(dx)+Math.abs(dy)>0)this._drag=true;
    if(this.mode==='orbit'){if(this._down.b===0){this.theta-=dx*0.005;this.phi=B.clamp(this.phi-dy*0.005,0.12,1.52);}
      else if(this._down.b===2||this._down.b===1){const s=this.radius*0.0016;const right=new THREE.Vector3().setFromMatrixColumns(this.camera.matrix,0),up=new THREE.Vector3().setFromMatrixColumns(this.camera.matrix,1);
        this.target.addScaledVector(right,dx*s).addScaledVector(up,-dy*s);this.target.y=B.clamp(this.target.y,0,8);}}
    else{this.yaw-=dx*0.0032;this.pitch=B.clamp(this.pitch-dy*0.0032,-1.35,1.35);}}
  onUp(e){const d=this._down;this._down=null;if(d&&!this._drag&&d.b===0&&performance.now()-d.t<600)this.onClick(e);this._drag=false;}
  onWheel(e){e.preventDefault();const k=Math.exp(e.deltaY*0.0012);
    if(this.mode==='orbit')this.radius=B.clamp(this.radius*k,1.5,90);else this.roamPos.addScaledVector(this.forward(),-e.deltaY*0.012);}
  forward(){return new THREE.Vector3(-Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),-Math.cos(this.yaw)*Math.cos(this.pitch));}
  setMode(m){if(m===this.mode)return;
    if(m==='roam'){this.roamPos.copy(this.camera.position);this.yaw=this.camera.rotation.y;this.pitch=this.camera.rotation.x;}
    else{const f=this.forward();this.target.copy(this.roamPos).addScaledVector(f,6);const off=this.camera.position.clone().sub(this.target);this.radius=off.length();this.phi=Math.acos(B.clamp(off.y/this.radius,-1,1));this.theta=Math.atan2(off.x,off.z);this.syncAngles();}
    this.mode=m;this.fly=null;}
  syncAngles(){this.thetaS=this.theta;this.phiS=this.phi;this.radiusS=this.radius;return this;}
  flyTo(pos,target,dur=1.4){if(this.mode==='roam')this.setMode('orbit');this.fly={p0:this.camera.position.clone(),p1:pos.clone(),t0:this.target.clone(),t1:target.clone(),t:0,dur};}
  update(dt){const c=this.camera;dt=B.clamp(dt||0.016,0.001,0.05);
    if(this.fly){const f=this.fly;f.t=Math.min(1,f.t+dt/f.dur);const k=B.smooth(f.t);c.position.lerpVectors(f.p0,f.p1,k);this.target.lerpVectors(f.t0,f.t1,k);c.lookAt(this.target);
      if(f.t>=1){const off=c.position.clone().sub(this.target);this.radius=off.length();this.phi=Math.acos(B.clamp(off.y/this.radius,-1,1));this.theta=Math.atan2(off.x,off.z);this.syncAngles();this.fly=null;}return;}
    if(this.mode==='orbit'){if(this.autoOrbit&&!this._down)this.theta+=dt*0.1;
      // 指数衰减（与帧率无关）：不同帧间隔下跟随速度一致，不会因掉帧造成忽快忽慢的抖动
      const aT=1-Math.exp(-dt*20),aR=1-Math.exp(-dt*18);
      this.thetaS+=(this.theta-this.thetaS)*aT;this.phiS+=(this.phi-this.phiS)*aT;this.radiusS+=(this.radius-this.radiusS)*aR;
      const p=new THREE.Vector3().setFromSphericalCoords(this.radiusS,this.phiS,this.thetaS).add(this.target);c.position.copy(p);c.lookAt(this.target);return;}
    const k=this.keys,sp=(k.has('ShiftLeft')||k.has('ShiftRight')?6:2.4)*dt;
    const f=new THREE.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw)),r=new THREE.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw));
    if(k.has('KeyW')||k.has('ArrowUp'))this.roamPos.addScaledVector(f,sp);if(k.has('KeyS')||k.has('ArrowDown'))this.roamPos.addScaledVector(f,-sp);
    if(k.has('KeyA')||k.has('ArrowLeft'))this.roamPos.addScaledVector(r,-sp);if(k.has('KeyD')||k.has('ArrowRight'))this.roamPos.addScaledVector(r,sp);
    if(k.has('KeyQ')||k.has('KeyR'))this.roamPos.y-=sp;if(k.has('KeyE')||k.has('KeyF'))this.roamPos.y+=sp;
    this.roamPos.y=B.clamp(this.roamPos.y,0.35,40);this.roamPos.x=B.clamp(this.roamPos.x,-60,60);this.roamPos.z=B.clamp(this.roamPos.z,-60,60);
    c.position.copy(this.roamPos);c.rotation.set(this.pitch,this.yaw,0,'YXZ');}
}
// 预设视点
const PRESETS={
  overview:{pos:[16,15,18],target:[0,0.8,0],name:'鸟瞰总览'},
  front:{pos:[2,3.2,17],target:[0,1.2,0],name:'正面（入户）'},
  south:{pos:[-3,3.5,-15],target:[-2,1.2,-3],name:'南侧阳台'},
  living:{pos:[-1.6,1.7,0.3],target:[-4.0,1.0,-3.0],name:'客厅'},
  kitchen:{pos:[-1.55,1.72,1.45],target:[-4.9,1.05,3.4],name:'厨房'},
  master:{pos:[2.6,1.7,-0.6],target:[4.6,0.9,-2.4],name:'主卧'},
  child:{pos:[2.6,1.7,1.0],target:[4.8,0.9,3.0],name:'次卧'},
  bath:{pos:[0.95,1.75,-2.05],target:[0.15,0.85,-3.75],name:'卫生间'},
  hall:{pos:[0.5,1.6,-0.9],target:[0.5,1.2,4.4],name:'玄关走廊'},
  roof:{pos:[9,9,-9],target:[0,3.4,-1],name:'屋顶光伏'},
  tank:{pos:[13.6,5.2,9.2],target:[8.8,-0.9,3.3],name:'雨水蓄水池'},
  heatpump:{pos:[10,2.2,1.5],target:[6.9,0.6,-1.3],name:'热泵 / 逆变器 / 储能'},
  actmap:{pos:[0.6,15.0,10.2],target:[0,0,0.2],name:'活动热力图（俯视）'},
  bathTop:{pos:[3.7,5.2,1.0],target:[0.5,0.3,-2.9],name:'卫生间（俯视）'},
  masterTop:{pos:[7.0,5.6,1.2],target:[3.9,0.3,-2.4],name:'主卧（俯视）'},
  livingTop:{pos:[-0.9,4.9,2.4],target:[-3.4,0.35,-1.9],name:'客厅（俯视）'},
};
window.CameraController=CameraController;window.PRESETS=PRESETS;
})();
