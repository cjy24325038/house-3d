/* util.js — 纹理生成、材质缓存、几何体辅助工具 */
(function(){
'use strict';
const B = window.B = {};
B.clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
B.lerp=(a,b,t)=>a+(b-a)*t;
B.smooth=t=>t*t*(3-2*t);
B.rand=(a,b)=>a+Math.random()*(b-a);
B.fmt=(v,d=1)=>Number(v).toFixed(d);
B.statusColor={normal:0x2ecc71,warn:0xf5b301,fault:0xe5484d,off:0x868e96};

const rnd=(a,b)=>a+Math.random()*(b-a);
function speckle(g,w,h,n,colors,aMin,aMax){
  for(let i=0;i<n;i++){g.fillStyle=colors[(Math.random()*colors.length)|0];g.globalAlpha=rnd(aMin,aMax);g.fillRect(rnd(0,w),rnd(0,h),rnd(1,2.5),rnd(1,2.5));}
  g.globalAlpha=1;
}
function grain(g,w,h,n,alpha){
  for(let i=0;i<n;i++){g.strokeStyle=`rgba(80,50,20,${rnd(0.04,alpha)})`;g.lineWidth=rnd(0.5,1.5);g.beginPath();const y=rnd(0,h);g.moveTo(0,y);g.bezierCurveTo(w*.3,y+rnd(-5,5),w*.7,y+rnd(-5,5),w,y+rnd(-3,3));g.stroke();}
}
const painters={
  wood(g,w,h){g.fillStyle='#cfa26c';g.fillRect(0,0,w,h);grain(g,w,h,30,.15);
    g.strokeStyle='rgba(90,55,20,.55)';g.lineWidth=2;const rows=4;
    for(let r=0;r<=rows;r++){g.beginPath();g.moveTo(0,r*h/rows);g.lineTo(w,r*h/rows);g.stroke();}
    for(let r=0;r<rows;r++){const x=((r*0.37)%1)*w;g.beginPath();g.moveTo(x,r*h/rows);g.lineTo(x,(r+1)*h/rows);g.stroke();}
    speckle(g,w,h,200,['#b88a50','#e3bf86'],.05,.15);},
  woodDark(g,w,h){g.fillStyle='#7b5634';g.fillRect(0,0,w,h);grain(g,w,h,40,.25);speckle(g,w,h,150,['#5e3f22','#946a42'],.05,.2);},
  tile(g,w,h){g.fillStyle='#f4f3ee';g.fillRect(0,0,w,h);speckle(g,w,h,300,['#e6e4dd','#ffffff'],.1,.3);
    g.strokeStyle='#cfcdc5';g.lineWidth=3;g.strokeRect(1,1,w-2,h/2-1);g.strokeRect(1,h/2+1,w-2,h/2-2);},
  nonslip(g,w,h){g.fillStyle='#9fb1bd';g.fillRect(0,0,w,h);g.fillStyle='#7d909c';
    for(let y=8;y<h;y+=16)for(let x=8;x<w;x+=16){g.beginPath();g.arc(x,y,2.5,0,7);g.fill();}
    g.strokeStyle='#8ea1ad';g.lineWidth=3;g.strokeRect(1,1,w-2,h/2-1);g.strokeRect(1,h/2+1,w-2,h/2-2);},
  wall(g,w,h){g.fillStyle='#f3f0e9';g.fillRect(0,0,w,h);speckle(g,w,h,500,['#e9e5dc','#faf8f3'],.1,.25);},
  wallOut(g,w,h){g.fillStyle='#e9e1d3';g.fillRect(0,0,w,h);const bh=h/8,bw=w/4;
    for(let r=0;r<8;r++){const off=(r%2)*bw/2;for(let c=-1;c<5;c++){g.fillStyle=`rgba(${190+rnd(-15,15)|0},${175+rnd(-15,15)|0},${150+rnd(-15,15)|0},.45)`;g.fillRect(c*bw+off+2,r*bh+2,bw-4,bh-4);}}
    g.strokeStyle='rgba(160,145,125,.6)';g.lineWidth=1.5;for(let r=0;r<=8;r++){g.beginPath();g.moveTo(0,r*bh);g.lineTo(w,r*bh);g.stroke();}
    speckle(g,w,h,300,['#d9cfbd','#f3ece0'],.1,.3);},
  grass(g,w,h){g.fillStyle='#4f8a35';g.fillRect(0,0,w,h);speckle(g,w,h,1800,['#457a2d','#5f9e42','#3d6f28','#6aa84c'],.2,.5);},
  concrete(g,w,h){g.fillStyle='#bdbab2';g.fillRect(0,0,w,h);speckle(g,w,h,900,['#a9a69e','#ccc9c1','#999690'],.1,.3);
    g.strokeStyle='rgba(120,118,112,.5)';g.lineWidth=2;g.strokeRect(0,0,w,h);},
  paver(g,w,h){g.fillStyle='#c9c3b8';g.fillRect(0,0,w,h);g.strokeStyle='#9d978c';g.lineWidth=3;
    for(let r=0;r<4;r++){const off=(r%2)*w/4;for(let c=-1;c<3;c++)g.strokeRect(c*w/2+off+2,r*h/4+2,w/2-4,h/4-4);}speckle(g,w,h,400,['#b5afa4','#d8d3c9'],.1,.3);},
  asphalt(g,w,h){g.fillStyle='#4b4b50';g.fillRect(0,0,w,h);speckle(g,w,h,1500,['#3a3a3e','#5a5a5f','#666'],.15,.4);},
  marble(g,w,h){g.fillStyle='#f5f5f2';g.fillRect(0,0,w,h);for(let i=0;i<12;i++){g.strokeStyle=`rgba(140,140,160,${rnd(.08,.25)})`;g.lineWidth=rnd(.5,2);g.beginPath();g.moveTo(rnd(0,w),0);g.bezierCurveTo(rnd(0,w),h*.3,rnd(0,w),h*.7,rnd(0,w),h);g.stroke();}},
  roof(g,w,h){g.fillStyle='#5a5e63';g.fillRect(0,0,w,h);speckle(g,w,h,700,['#4e5257','#666a70'],.1,.3);g.strokeStyle='rgba(40,40,45,.6)';g.lineWidth=2;for(let x=0;x<=w;x+=w/4){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}},
  solar(g,w,h){g.fillStyle='#1f3f8f';g.fillRect(0,0,w,h);
    for(let r=0;r<6;r++)for(let c=0;c<6;c++){g.fillStyle=`rgba(${40+rnd(0,25)|0},${70+rnd(0,30)|0},${170+rnd(0,40)|0},1)`;g.fillRect(c*w/6+3,r*h/6+3,w/6-6,h/6-6);}
    g.strokeStyle='#0b1f4f';g.lineWidth=2;for(let i=0;i<=6;i++){g.beginPath();g.moveTo(i*w/6,0);g.lineTo(i*w/6,h);g.stroke();g.beginPath();g.moveTo(0,i*h/6);g.lineTo(w,i*h/6);g.stroke();}},
  soil(g,w,h){g.fillStyle='#6b4e2e';g.fillRect(0,0,w,h);speckle(g,w,h,900,['#57402a','#7f5f3a','#4a3622'],.2,.5);},
  tileBlue(g,w,h){g.fillStyle='#dfe9ee';g.fillRect(0,0,w,h);speckle(g,w,h,200,['#d2dde3','#eef4f7'],.1,.3);
    g.strokeStyle='#b8c6cd';g.lineWidth=2;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*w/4,0);g.lineTo(i*w/4,h);g.stroke();g.beginPath();g.moveTo(0,i*h/4);g.lineTo(w,i*h/4);g.stroke();}},
};

// ---------- 纹理 / 材质缓存 ----------
const texCache={}, matCache={};
B.tex=function(name){
  if(texCache[name]) return texCache[name];
  const size=512, c=document.createElement('canvas'); c.width=c.height=size;
  const g=c.getContext('2d'); painters[name](g,size,size);
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; t.colorSpace=THREE.SRGBColorSpace;
  texCache[name]=t; return t;
};
B.mat=function(name,rx=1,ry=1,extra){
  const key=`${name}|${rx}|${ry}|${extra?JSON.stringify(extra):''}`;
  if(matCache[key]) return matCache[key];
  const t=B.tex(name).clone(); t.needsUpdate=true; t.repeat.set(rx,ry);
  const m=new THREE.MeshStandardMaterial(Object.assign({map:t,roughness:.75,metalness:.02},extra||{}));
  matCache[key]=m; return m;
};
B.solid=function(color,extra){
  const key=`s|${color}|${extra?JSON.stringify(extra):''}`;
  if(matCache[key]) return matCache[key];
  const m=new THREE.MeshStandardMaterial(Object.assign({color,roughness:.7,metalness:.05},extra||{}));
  matCache[key]=m; return m;
};
B.glass=B.solid(0x9fd3f5,{transparent:true,opacity:.32,roughness:.08,metalness:.25,depthWrite:false,side:THREE.DoubleSide});
B.glass.envMapIntensity=1;

// ---------- 几何体辅助 ----------
function shadowed(m){m.castShadow=true;m.receiveShadow=true;return m;}
B.box=(w,h,d,material,x,yb,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,yb+h/2,z);return shadowed(m);};
B.boxC=(w,h,d,material,x,yc,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,yc,z);return shadowed(m);};
B.cyl=(rt,rb,h,material,x,yb,z,seg=24)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),material);m.position.set(x,yb+h/2,z);return shadowed(m);};
B.sph=(r,material,x,y,z,seg=20)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,seg,seg*0.75|0),material);m.position.set(x,y,z);return shadowed(m);};
B.cap=(r,len,material,x,y,z)=>{const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,6,18),material);m.position.set(x,y,z);return shadowed(m);};
B.plane=(w,h,material,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;return m;};
B.rbox=(w,h,d,r,material,x,yb,z)=>{ // 圆角盒（圆角家具）
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d,2,2,2),material);
  const p=m.geometry.attributes.position; const hw=w/2-r,hh=h/2-r,hd=d/2-r;
  for(let i=0;i<p.count;i++){const vx=p.getX(i),vy=p.getY(i),vz=p.getZ(i);
    const cx=B.clamp(vx,-hw,hw),cy=B.clamp(vy,-hh,hh),cz=B.clamp(vz,-hd,hd);
    const dx=vx-cx,dy=vy-cy,dz=vz-cz;const l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;
    p.setXYZ(i,cx+dx/l*r,cy+dy/l*r,cz+dz/l*r);}
  m.geometry.computeVertexNormals(); m.position.set(x,yb+h/2,z); return shadowed(m);
};
B.led=function(x,y,z,color=0x2ecc71,r=.045){
  const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,8),new THREE.MeshBasicMaterial({color}));
  m.position.set(x,y,z); m.userData.ledColor=color; return m;
};
B.setLed=(led,status)=>{const c=B.statusColor[status]||0x2ecc71; led.material.color.setHex(c); led.userData.ledColor=c;};
B.emissive=(color,intensity=1,extra)=>new THREE.MeshStandardMaterial(Object.assign({color:0x222222,emissive:color,emissiveIntensity:intensity,roughness:.5},extra||{}));

// 文字标签（Sprite）
B.label=function(text,{color='#ffffff',bg='rgba(0,0,0,0.55)',size=28,scale=1.6,pad=12}={}){
  const c=document.createElement('canvas'),g=c.getContext('2d');g.font=`bold ${size}px "Microsoft YaHei",sans-serif`;
  const w=Math.ceil(g.measureText(text).width)+pad*2,h=size+pad;c.width=w;c.height=h;
  g.font=`bold ${size}px "Microsoft YaHei",sans-serif`;g.fillStyle=bg;g.beginPath();g.roundRect(0,0,w,h,h/2);g.fill();
  g.fillStyle=color;g.textBaseline='middle';g.textAlign='center';g.fillText(text,w/2,h/2+1);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));
  s.scale.set(scale*w/h,scale,1); s.renderOrder=20; return s;
};
B.circleTex=function(){
  if(texCache._circle) return texCache._circle;
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const gr=g.createRadialGradient(32,32,0,32,32,30);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);texCache._circle=t;return t;
};
B.softTex=B.circleTex;
B.arrowTex=function(){ // 疏散路线箭头纹理
  if(texCache._arrow) return texCache._arrow;
  const c=document.createElement('canvas');c.width=128;c.height=32;const g=c.getContext('2d');
  g.fillStyle='#ffffff';g.beginPath();g.moveTo(10,4);g.lineTo(50,16);g.lineTo(10,28);g.lineTo(10,20);g.lineTo(2,20);g.lineTo(2,12);g.lineTo(10,12);g.closePath();g.fill();
  g.beginPath();g.moveTo(74,4);g.lineTo(114,16);g.lineTo(74,28);g.lineTo(74,20);g.lineTo(66,20);g.lineTo(66,12);g.lineTo(74,12);g.closePath();g.fill();
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;texCache._arrow=t;return t;
};
B.colormap=function(v){ // 0(蓝)→1(红)
  v=B.clamp(v,0,1);
  const stops=[[0,[43,108,255]],[0.25,[34,211,238]],[0.5,[46,204,113]],[0.75,[255,212,59]],[1,[224,49,49]]];
  for(let i=0;i<stops.length-1;i++){const a=stops[i],b=stops[i+1];if(v<=b[0]){const t=(v-a[0])/(b[0]-a[0]);return a[1].map((c,k)=>Math.round(c+(b[1][k]-c)*t));}}
  return stops[4][1];
};
B.rgba=(rgb,a=1)=>`rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
})();
