/* characters.js — 真人角色模型（程序化人体）与轮椅，含行走/坐姿/跌倒动画 */
(function(){
'use strict';
const CAP=(r,l)=>new THREE.CapsuleGeometry(r,l,6,18);
const lerpAngle=(a,b,t)=>{let d=b-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return a+d*t;};

class Human{
  constructor(o){
    o=Object.assign({height:1.75,skin:0xf1c9a5,hair:0x2b1a0e,top:0x3b6fd6,bottom:0x2b3a55,shoe:0x222222,style:'male',hairStyle:'short',speed:1.25,name:'人员'},o);
    this.o=o; const H=this.H=o.height; this.speed=o.speed; this.name=o.name;
    const skin=B.solid(o.skin,{roughness:.55}), top=B.solid(o.top,{roughness:.9}), bottom=B.solid(o.bottom,{roughness:.9}),
          shoe=B.solid(o.shoe,{roughness:.45}), hair=B.solid(o.hair,{roughness:.85});
    const child=o.style==='child', fem=o.style==='female';
    const headR=(child?0.085:0.066)*H, shoulderW=(fem?0.225:0.26)*H*(child?1.1:1);
    this.root=new THREE.Group(); this.body=new THREE.Group(); this.root.add(this.body);
    const bd=this.body;
    // 躯干 / 骨盆 / 颈
    const torso=new THREE.Mesh(CAP(0.09*H,0.2*H),top); torso.position.y=0.67*H; torso.scale.set(shoulderW/(0.18*H),1,0.85); bd.add(torso);
    const hips=new THREE.Mesh(CAP(0.075*H,0.04*H),bottom); hips.position.y=0.5*H; hips.scale.set(1.35,1,0.9); bd.add(hips);
    const neck=new THREE.Mesh(new THREE.CylinderGeometry(0.03*H,0.03*H,0.06*H,12),skin); neck.position.y=0.84*H; bd.add(neck);
    // 头部
    const head=new THREE.Group(); head.position.y=0.93*H; bd.add(head); this.head=head;
    const skull=new THREE.Mesh(new THREE.SphereGeometry(headR,24,18),skin); skull.scale.set(1,1.15,1.02); head.add(skull);
    const eyeM=B.solid(0x1b1b1b,{roughness:.3});
    for(const s of[-1,1]){
      const e=new THREE.Mesh(new THREE.SphereGeometry(headR*0.11,10,8),eyeM); e.position.set(s*headR*0.36,headR*0.08,headR*0.86); head.add(e);
      const ear=new THREE.Mesh(new THREE.SphereGeometry(headR*0.18,10,8),skin); ear.position.set(s*headR*0.98,0,0); ear.scale.set(.5,1,.8); head.add(ear);
      const brow=new THREE.Mesh(new THREE.BoxGeometry(headR*0.3,headR*0.06,headR*0.06),hair); brow.position.set(s*headR*0.36,headR*0.32,headR*0.9); head.add(brow);
    }
    const nose=new THREE.Mesh(new THREE.SphereGeometry(headR*0.13,10,8),skin); nose.position.set(0,-headR*0.05,headR*0.98); head.add(nose);
    const mouth=new THREE.Mesh(new THREE.BoxGeometry(headR*0.34,headR*0.05,headR*0.05),B.solid(0xb5564e)); mouth.position.set(0,-headR*0.42,headR*0.9); head.add(mouth);
    // 发型
    const cap=new THREE.Mesh(new THREE.SphereGeometry(headR*1.07,24,14,0,Math.PI*2,0,Math.PI*0.52),hair); cap.rotation.x=-0.3; cap.position.y=headR*0.05; head.add(cap);
    if(o.hairStyle==='long'){const back=new THREE.Mesh(CAP(headR*0.95,headR*1.5),hair); back.position.set(0,-headR*0.45,-headR*0.75); back.scale.set(1.15,1,.6); head.add(back);}
    if(o.hairStyle==='bun'){const bun=new THREE.Mesh(new THREE.SphereGeometry(headR*0.5,12,10),hair); bun.position.set(0,headR*0.55,-headR*0.85); head.add(bun);}
    if(o.hairStyle==='pony'){const p=new THREE.Mesh(CAP(headR*0.4,headR*1.2),hair); p.position.set(0,headR*0.1,-headR*1.15); p.rotation.x=0.4; head.add(p);}
    // 手臂
    const mkArm=(side)=>{ // side: 1 左(+x) -1 右
      const arm=new THREE.Group(); arm.position.set(side*(shoulderW/2+0.025*H),0.8*H,0);
      const up=new THREE.Mesh(CAP(0.04*H,0.1*H),top); up.position.y=-0.09*H; arm.add(up);
      const elbow=new THREE.Group(); elbow.position.y=-0.18*H; arm.add(elbow);
      const fore=new THREE.Mesh(CAP(0.034*H,0.08*H),o.sleeves==='long'?top:skin); fore.position.y=-0.075*H; elbow.add(fore);
      const hand=new THREE.Mesh(new THREE.SphereGeometry(0.042*H,12,10),skin); hand.position.y=-0.165*H; hand.scale.set(.85,1.1,.6); elbow.add(hand);
      bd.add(arm); return {arm,elbow};
    };
    const L=mkArm(1),R=mkArm(-1); this.armL=L.arm;this.elbowL=L.elbow;this.armR=R.arm;this.elbowR=R.elbow;
    // 腿
    const mkLeg=(side)=>{
      const leg=new THREE.Group(); leg.position.set(side*0.07*H,0.5*H,0);
      const th=new THREE.Mesh(CAP(0.058*H,0.12*H),bottom); th.position.y=-0.115*H; leg.add(th);
      const knee=new THREE.Group(); knee.position.y=-0.23*H; leg.add(knee);
      const sh=new THREE.Mesh(CAP(0.047*H,0.14*H),bottom); sh.position.y=-0.115*H; knee.add(sh);
      const foot=new THREE.Mesh(new THREE.BoxGeometry(0.09*H,0.05*H,0.17*H),shoe); foot.position.set(0,-0.23*H+0.025*H,0.04*H); knee.add(foot);
      bd.add(leg); return {leg,knee};
    };
    const LL=mkLeg(1),RR=mkLeg(-1); this.legL=LL.leg;this.kneeL=LL.knee;this.legR=RR.leg;this.kneeR=RR.knee;
    bd.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=false;}});
    this.path=null; this.walking=false; this.walkT=0; this.pose='idle'; this.fallT=0; this.onArrive=null;
    this.cane=null;
    if(o.cane){ // 拐杖
      const c=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.85,8),B.solid(0x5a3b1e)); c.position.set(0,-0.42,0); c.castShadow=true;
      const grip=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,0.12,8),B.solid(0x222222)); grip.rotation.z=Math.PI/2; grip.position.y=0.05; c.add(grip);
      R.elbow.add(c); this.cane=c;
    }
  }
  setPosition(x,y,z){this.root.position.set(x,y,z);return this;}
  face(x,z){this.root.rotation.y=Math.atan2(x-this.root.position.x,z-this.root.position.z);return this;}
  moveTo(points,speed,onArrive){this.path=points.map(p=>new THREE.Vector3(p[0],this.root.position.y,p[1]));if(speed)this.speed=speed;this.onArrive=onArrive||null;return this;}
  resetPose(){this.body.rotation.set(0,0,0);this.body.position.set(0,0,0);this.head.rotation.set(0,0,0);this.pose='idle';this.fallT=0;}
  sit(){this.resetPose();this.pose='sit';
    this.legL.rotation.x=-Math.PI/2;this.legR.rotation.x=-Math.PI/2;this.kneeL.rotation.x=0.05;this.kneeR.rotation.x=0.05;
    this.armL.rotation.set(-0.45,0,0.12);this.armR.rotation.set(-0.45,0,-0.12);this.elbowL.rotation.x=-0.55;this.elbowR.rotation.x=-0.55;this.body.rotation.y=0;}
  fall(){ // 向后跌倒动画
    if(this.pose==='falling'||this.pose==='fallen')return; this.pose='falling'; this.fallT=0;
    this.legL.rotation.x=0.25;this.legR.rotation.x=-0.1;this.kneeL.rotation.x=0.5;this.kneeR.rotation.x=0.15;
    this.armL.rotation.set(0.3,0,1.3);this.armR.rotation.set(0.3,0,-1.3);this.elbowL.rotation.x=-0.3;this.elbowR.rotation.x=-0.3;
    this.path=null;this.walking=false;
  }
  idle(t){const b=Math.sin(t*2.2+this.H)*0.006*this.H;this.body.position.y=b;
    this.armL.rotation.set(0.05,0,0.1);this.armR.rotation.set(0.05,0,-0.1);this.elbowL.rotation.x=-0.25;this.elbowR.rotation.x=-0.25;
    if(this.cane){this.armR.rotation.set(-0.35,0,-0.08);this.elbowR.rotation.x=-0.2;}
    this.legL.rotation.set(0,0,0.02);this.legR.rotation.set(0,0,-0.02);this.kneeL.rotation.x=0.03;this.kneeR.rotation.x=0.03;this.body.rotation.y=0;}
  walk(t){const ph=t;const sl=Math.sin(ph);const A=0.5;
    this.legL.rotation.x=-sl*A;this.legR.rotation.x=sl*A;
    this.kneeL.rotation.x=Math.max(0,Math.sin(ph+2.0))*0.95+0.05;this.kneeR.rotation.x=Math.max(0,Math.sin(ph+2.0+Math.PI))*0.95+0.05;
    this.armL.rotation.x=sl*0.5;this.armR.rotation.x=-sl*0.5;this.armL.rotation.z=0.1;this.armR.rotation.z=-0.1;
    this.elbowL.rotation.x=-0.45;this.elbowR.rotation.x=-0.45;
    if(this.cane){this.armR.rotation.x=-0.35;this.elbowR.rotation.x=-0.2;}
    this.body.position.y=Math.abs(Math.cos(ph))*0.025*this.H;this.body.rotation.y=sl*0.07;}
  update(dt,now){
    if(this.pose==='falling'){this.fallT+=dt;const k=B.smooth(B.clamp(this.fallT/0.8,0,1));this.body.rotation.x=-k*Math.PI/2;this.body.position.y=k*0.11*this.H;if(this.fallT>=0.8)this.pose='fallen';return;}
    if(this.pose==='fallen'||this.pose==='sit'){this.body.position.y=(this.pose==='fallen'?0.11*this.H:0)+Math.sin(now*2)*0.003*this.H;return;}
    if(this.path&&this.path.length){
      const tg=this.path[0],dx=tg.x-this.root.position.x,dz=tg.z-this.root.position.z,dist=Math.hypot(dx,dz),step=this.speed*dt;
      if(dist<=step+0.02){this.root.position.x=tg.x;this.root.position.z=tg.z;this.path.shift();
        if(!this.path.length){this.walking=false;const cb=this.onArrive;this.onArrive=null;if(cb)cb(this);}}
      else{this.root.position.x+=dx/dist*step;this.root.position.z+=dz/dist*step;
        this.root.rotation.y=lerpAngle(this.root.rotation.y,Math.atan2(dx,dz),Math.min(1,dt*10));this.walkT+=dt*this.speed*4.6;this.walking=true;}
    } else this.walking=false;
    if(this.walking)this.walk(this.walkT);else this.idle(now);
  }
  room(){return App.W?App.W.roomAt(this.root.position.x,this.root.position.z):null;}
}

class Wheelchair{
  constructor(){
    const g=this.root=new THREE.Group();
    const metal=B.solid(0xb8c2cc,{metalness:.7,roughness:.35}), fabricM=B.solid(0x2a4a7a,{roughness:.9}), tire=B.solid(0x222222,{roughness:.8});
    g.add(B.box(0.46,0.06,0.44,fabricM,0,0.45,0));
    g.add(B.box(0.44,0.45,0.06,fabricM,0,0.51,-0.2));
    for(const s of[-1,1]){
      const wheel=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.03,10,28),tire); wheel.position.set(s*0.3,0.3,0.02); wheel.rotation.y=Math.PI/2; wheel.castShadow=true; g.add(wheel);
      for(let i=0;i<6;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(0.01,0.56,0.012),metal); sp.position.copy(wheel.position); sp.rotation.set(i*Math.PI/6,Math.PI/2,0); g.add(sp);}
      const rim=new THREE.Mesh(new THREE.TorusGeometry(0.22,0.012,8,24),metal); rim.position.copy(wheel.position); rim.rotation.y=Math.PI/2; g.add(rim);
      const cast=new THREE.Mesh(new THREE.TorusGeometry(0.08,0.025,8,16),tire); cast.position.set(s*0.24,0.08,0.3); cast.rotation.y=Math.PI/2; g.add(cast);
      const arm=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.04,0.4),metal); arm.position.set(s*0.25,0.66,-0.02); g.add(arm);
      const post=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.2,0.03),metal); post.position.set(s*0.25,0.56,0.14); g.add(post);
      const handle=new THREE.Mesh(new THREE.CylinderGeometry(0.015,0.015,0.1,8),tire); handle.position.set(s*0.25,1.02,-0.28); g.add(handle);
    }
    g.add(B.box(0.4,0.02,0.16,metal,0,0.15,0.32)); // 脚踏
    g.traverse(m=>{if(m.isMesh)m.castShadow=true;});
    this.path=null;this.walking=false;this.speed=0.7;this.onArrive=null;this.wheels=[];
  }
  setPosition(x,y,z){this.root.position.set(x,y,z);return this;}
  moveTo(points,speed,onArrive){this.path=points.map(p=>new THREE.Vector3(p[0],this.root.position.y,p[1]));if(speed)this.speed=speed;this.onArrive=onArrive||null;return this;}
  update(dt){ if(!this.path||!this.path.length){this.walking=false;return;}
    const tg=this.path[0],dx=tg.x-this.root.position.x,dz=tg.z-this.root.position.z,dist=Math.hypot(dx,dz),step=this.speed*dt;
    if(dist<=step+0.02){this.root.position.x=tg.x;this.root.position.z=tg.z;this.path.shift();if(!this.path.length){this.walking=false;const cb=this.onArrive;this.onArrive=null;if(cb)cb(this);}}
    else{this.root.position.x+=dx/dist*step;this.root.position.z+=dz/dist*step;this.root.rotation.y=lerpAngle(this.root.rotation.y,Math.atan2(dx,dz),Math.min(1,dt*8));this.walking=true;}
  }
}

window.Human=Human; window.Wheelchair=Wheelchair;
})();
