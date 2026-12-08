/* effects.js — 粒子（烟雾/气流/雨）、流线、疏散路线带、热力图 */
(function(){
'use strict';

class Particles{
  constructor(n,{size=.3,color=0xffffff,opacity=.6,gravity=0,blending=THREE.NormalBlending,map=null,spread=.2,life=[2,4]}={}){
    this.n=n; this.pos=new Float32Array(n*3); this.vel=new Float32Array(n*3); this.life=new Float32Array(n); this.maxLife=new Float32Array(n);
    for(let i=0;i<n;i++)this.pos[i*3+1]=-100;
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(this.pos,3));
    const mat=new THREE.PointsMaterial({size,color,transparent:true,opacity,depthWrite:false,blending,map:map||B.softTex(),sizeAttenuation:true});
    this.points=new THREE.Points(geo,mat); this.points.frustumCulled=false; this.points.renderOrder=5;
    this.gravity=gravity; this.spread=spread; this.life=life; this.next=0;
  }
  spawn(p,v=null,life=null){const i=this.next;this.next=(this.next+1)%this.n;
    this.pos[i*3]=p.x+(Math.random()-.5)*this.spread;this.pos[i*3+1]=p.y+(Math.random()-.5)*this.spread;this.pos[i*3+2]=p.z+(Math.random()-.5)*this.spread;
    if(v){this.vel[i*3]=v.x;this.vel[i*3+1]=v.y;this.vel[i*3+2]=v.z;}else{this.vel[i*3]=(Math.random()-.5)*.3;this.vel[i*3+1]=.6+Math.random()*.6;this.vel[i*3+2]=(Math.random()-.5)*.3;}
    this.life[i]=this.maxLife[i]=life||B.rand(this.life[0],this.life[1]);}
  update(dt){let any=false;for(let i=0;i<this.n;i++){if(this.life[i]<=0)continue;any=true;this.life[i]-=dt;
    if(this.life[i]<=0){this.pos[i*3+1]=-100;continue;}
    this.vel[i*3+1]+=this.gravity*dt;this.pos[i*3]+=this.vel[i*3]*dt;this.pos[i*3+1]+=this.vel[i*3+1]*dt;this.pos[i*3+2]+=this.vel[i*3+2]*dt;
    // 淡出：靠近生命周期末端下沉远离
    const k=this.life[i]/this.maxLife[i]; if(k<.25){this.pos[i*3+1]-=dt*(1-k*4)*.2;}}
    this.points.geometry.attributes.position.needsUpdate=true; return any;}
  clear(){this.life.fill(0);for(let i=0;i<this.n;i++)this.pos[i*3+1]=-100;this.points.geometry.attributes.position.needsUpdate=true;}
}

// 沿曲线流动的粒子（气流 / 能量 / 水）
class Flow{
  constructor(paths,{color=0x4dabf7,size=.14,speed=.35,count=90,opacity=.95,lineOpacity=.35,visible=true}={}){
    this.group=new THREE.Group(); this.curves=[]; this.items=[]; this.speed=speed; this.color=color;
    const mat=new THREE.PointsMaterial({size,color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,map:B.softTex()});
    const lmat=new THREE.LineBasicMaterial({color,transparent:true,opacity:lineOpacity});
    this.n=count;
    const pos=new Float32Array(count*3); const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    this.points=new THREE.Points(geo,mat); this.points.frustumCulled=false; this.points.renderOrder=6; this.group.add(this.points); this.pos=pos;
    for(const p of paths){
      const pts=p.map(q=>new THREE.Vector3(q[0],q[1],q[2]));
      const c=new THREE.CatmullRomCurve3(pts,false,'catmullrom',0.05); this.curves.push(c);
      const lg=new THREE.BufferGeometry().setFromPoints(c.getPoints(48)); const ln=new THREE.Line(lg,lmat); ln.renderOrder=5; this.group.add(ln);
    }
    for(let i=0;i<count;i++)this.items.push({c:(Math.random()*this.curves.length)|0,t:Math.random()});
    this.group.visible=visible; this.mat=mat;
  }
  setPaths(paths){ for(const c of this.group.children.slice())if(c.isLine){c.geometry.dispose();this.group.remove(c);}
    this.curves=[];const lmat=new THREE.LineBasicMaterial({color:this.color,transparent:true,opacity:.6});
    for(const p of paths){const c=new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(q[0],q[1],q[2])),false,'catmullrom',0.05);this.curves.push(c);
      const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(48)),lmat);ln.renderOrder=5;this.group.add(ln);}
    for(const it of this.items){it.c=(Math.random()*Math.max(1,this.curves.length))|0;it.t=Math.random();}}
  update(dt){ if(!this.group.visible||!this.curves.length)return; const m=this.curves.length; for(let i=0;i<this.n;i++){const it=this.items[i]; it.t+=dt*this.speed; if(it.t>1){it.t=0;it.c=(it.c+1)%m;}
      const p=this.curves[it.c].getPoint(it.t); this.pos[i*3]=p.x;this.pos[i*3+1]=p.y;this.pos[i*3+2]=p.z;}
    this.points.geometry.attributes.position.needsUpdate=true;}
  setVisible(v){this.group.visible=v;}
  setIntensity(k){this.mat.opacity=B.clamp(k,0,1);this.mat.size=.1+.12*k;}
}

class Rain{
  constructor(area=44,n=2600){ this.n=n; this.area=area; this.pos=new Float32Array(n*3); this.v=new Float32Array(n);
    for(let i=0;i<n;i++)this.reset(i,true);
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(this.pos,3));
    this.points=new THREE.Points(geo,new THREE.PointsMaterial({size:.11,color:0xcfe8ff,transparent:true,opacity:.55,depthWrite:false}));
    this.points.frustumCulled=false; this.points.visible=false; this.points.renderOrder=7;}
  reset(i,init){this.pos[i*3]=B.rand(-this.area/2,this.area/2);this.pos[i*3+1]=init?B.rand(0,22):B.rand(18,22);this.pos[i*3+2]=B.rand(-this.area/2,this.area/2);this.v[i]=B.rand(8,12);}
  update(dt){ if(!this.points.visible)return; for(let i=0;i<this.n;i++){this.pos[i*3+1]-=this.v[i]*dt; this.pos[i*3]-=dt*1.2; if(this.pos[i*3+1]<0)this.reset(i);} this.points.geometry.attributes.position.needsUpdate=true;}
}

// 带箭头的路线带（疏散/无障碍路线）
class RouteRibbon{
  constructor(points,{color=0x51cf66,radius=.07,y=null}={}){
    const fy=App.W?App.W.FY:0.05;
    const pts=points.map((p,i)=>new THREE.Vector3(p[0],y!==null?y:fy+0.09,p[1]));
    const curve=new THREE.CatmullRomCurve3(pts,false,'catmullrom',0.08); this.curve=curve;
    const len=curve.getLength();
    const tex=B.arrowTex().clone(); tex.needsUpdate=true; tex.repeat.set(Math.max(1,len/0.7),1);
    this.mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(32,len*10|0),radius,8,false),new THREE.MeshBasicMaterial({map:tex,color,transparent:true,opacity:.95,depthWrite:false}));
    this.mesh.renderOrder=8; this.mesh.frustumCulled=false; this.tex=tex; this.pulse=0;
  }
  update(dt){this.tex.offset.x-=dt*1.6;this.pulse+=dt;this.mesh.material.opacity=.8+Math.sin(this.pulse*4)*.15;}
}

// 房间环境热力图平面（红→黄→蓝）
class HeatPlane{
  constructor(cx,cz,w,d){
    this.canvas=document.createElement('canvas'); this.canvas.width=64; this.canvas.height=64;
    this.tex=new THREE.CanvasTexture(this.canvas); this.tex.colorSpace=THREE.SRGBColorSpace;
    this.mat=new THREE.MeshBasicMaterial({map:this.tex,transparent:true,opacity:.72,depthWrite:false});
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,d),this.mat); this.mesh.rotation.x=-Math.PI/2; this.mesh.position.set(cx,App.W.FY+0.014,cz); this.mesh.renderOrder=4; this.mesh.visible=false;
  }
  set(v01,hot=[.5,.5]){ // v01: 0..1；hot: 热点相对位置
    const g=this.canvas.getContext('2d'),col=B.colormap(v01); const rgbc=`rgb(${col[0]},${col[1]},${col[2]})`;
    const grd=g.createRadialGradient(64*hot[0],64*hot[1],4,64*hot[0],64*hot[1],70);
    grd.addColorStop(0,rgbc); grd.addColorStop(1,`rgba(${Math.round(col[0]*.55)},${Math.round(col[1]*.55)},${Math.round(col[2]*.75)},0.85)`);
    g.clearRect(0,0,64,64); g.fillStyle=grd; g.fillRect(0,0,64,64); this.tex.needsUpdate=true;
  }
  flash(on){ // 报警闪烁高亮
    if(on){this.mat.color.setHex(0xff2d2d);this.mat.opacity=.35+Math.abs(Math.sin(performance.now()/180))*.45;this.mesh.visible=true;}
    else{this.mat.color.setHex(0xffffff);this.mat.opacity=.72;}
  }
}

// 活动热力图（四口之家轨迹累积 → 高斯核扩散 → 可分离模糊 → 伪彩映射）
class ActivityHeat{
  constructor(w=12,d=9,res=6){ // res: 每米像素
    this.w=w;this.d=d;this.pw=Math.round(w*res);this.ph=Math.round(d*res);
    this.grid=new Float32Array(this.pw*this.ph);
    this.buf=new Float32Array(this.pw*this.ph);   // 模糊中间缓冲
    this.tmp=new Float32Array(this.pw*this.ph);
    this.canvas=document.createElement('canvas');this.canvas.width=this.pw;this.canvas.height=this.ph;
    this.ctx=this.canvas.getContext('2d');
    this.tex=new THREE.CanvasTexture(this.canvas);this.tex.colorSpace=THREE.SRGBColorSpace;
    this.tex.minFilter=THREE.LinearFilter;this.tex.magFilter=THREE.LinearFilter;
    this.mat=new THREE.MeshBasicMaterial({map:this.tex,transparent:true,depthWrite:false,depthTest:true});
    this.mat.polygonOffset=true;this.mat.polygonOffsetFactor=-4;this.mat.polygonOffsetUnits=-4;
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,d),this.mat);
    this.mesh.rotation.x=-Math.PI/2;this.mesh.position.set(0,App.W.FY+0.02,0);
    this.mesh.renderOrder=9;this.mesh.visible=false;
    this.acc=0; this.max=1; this.dirty=false;
  }
  add(x,z,amt){ const px=Math.round((x+this.w/2)/this.w*this.pw),py=Math.round((z+this.d/2)/this.d*this.ph);
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const X=px+dx,Y=py+dy;if(X<0||Y<0||X>=this.pw||Y>=this.ph)continue;
      const w=Math.exp(-(dx*dx+dy*dy)/4.5);this.grid[Y*this.pw+X]+=amt*w;}
    this.dirty=true;}
  // 可分离盒式模糊（两趟，半径 r），让离散轨迹点融合成连续热区
  blur(r=2){
    const {pw,ph,grid,tmp,buf}=this;const n=grid.length;
    for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){let s=0,c=0;
      for(let k=-r;k<=r;k++){const X=x+k;if(X<0||X>=pw)continue;s+=grid[y*pw+X];c++;}
      tmp[y*pw+x]=s/c;}
    for(let x=0;x<pw;x++)for(let y=0;y<ph;y++){let s=0,c=0;
      for(let k=-r;k<=r;k++){const Y=y+k;if(Y<0||Y>=ph)continue;s+=tmp[Y*pw+x];c++;}
      buf[y*pw+x]=s/c;}
    // 归一化峰值
    let m=0;for(let i=0;i<n;i++)if(buf[i]>m)m=buf[i];
    if(m>this.max)this.max=m;
  }
  update(dt){ this.acc+=dt; if(this.acc<.12||!this.dirty)return; this.acc=0; this.dirty=false;
    this.blur(2);this.blur(2);
    const g=this.ctx,img=g.createImageData(this.pw,this.ph),m=Math.max(1e-6,this.max);
    for(let i=0;i<this.grid.length;i++){const v=this.buf[i]/m; if(v<0.015)continue;
      const c=B.colormap(Math.pow(v,.42));
      img.data[i*4]=c[0];img.data[i*4+1]=c[1];img.data[i*4+2]=c[2];
      img.data[i*4+3]=Math.min(245,34+430*Math.pow(v,.7));}
    g.putImageData(img,0,0); this.tex.needsUpdate=true;}
  clear(){this.grid.fill(0);this.buf.fill(0);this.tmp.fill(0);this.max=1;this.dirty=false;this.ctx.clearRect(0,0,this.pw,this.ph);this.tex.needsUpdate=true;}
  shares(rooms){ // 各房间活动占比
    const out={}; let tot=0; for(const r of rooms){let s=0;const [x0,z0,x1,z1]=r.bounds;
      for(let y=Math.max(0,Math.floor((z0+this.d/2)/this.d*this.ph));y<Math.min(this.ph,Math.ceil((z1+this.d/2)/this.d*this.ph));y++)
        for(let x=Math.max(0,Math.floor((x0+this.w/2)/this.w*this.pw));x<Math.min(this.pw,Math.ceil((x1+this.w/2)/this.w*this.pw));x++)s+=this.grid[y*this.pw+x];
      out[r.name]=s; tot+=s;} for(const k in out)out[k]=tot?out[k]/tot:0; return out;}
}

window.Particles=Particles; window.Flow=Flow; window.Rain=Rain; window.RouteRibbon=RouteRibbon; window.HeatPlane=HeatPlane; window.ActivityHeat=ActivityHeat;
})();
