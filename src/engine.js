/* Weird West town kit. Shared pixel-3D engine for the town variants page.
   Plain script. Needs THREE r128 and THREE.BufferGeometryUtils on the page. */
(function(){
const T=THREE,PI=Math.PI;
const E=window.WWE={};

/* ---------- random ---------- */
let s0=1,t0=99;
const rng=s=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return[s,((t^t>>>14)>>>0)/4294967296]};
const R=E.R=()=>{const r=rng(s0);s0=r[0];return r[1]};
const TR=()=>{const r=rng(t0);t0=r[0];return r[1]};
E.seed=n=>{s0=n|0};
const rr=E.rr=(a,b)=>a+(b-a)*R();
const clamp=E.clamp=(v,a,b)=>v<a?a:v>b?b:v;
const sm=E.sm=t=>t*t*(3-2*t);
const lerp=E.lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- pixel textures: 32 px = 2 m, no filtering ---------- */
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const sh=(h,k)=>`rgb(${hx(h).map(v=>clamp(Math.round(v*k),0,255))})`;
const mk=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');fn(g,w,h);const t=new T.CanvasTexture(c);t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const px=(g,x,y,c,w=1,h=1)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const TX={};
const tx=(k,f)=>TX[k]||(TX[k]=f());
const G={
 plank:b=>mk(32,32,g=>{for(let i=0;i<8;i++){const k=.78+TR()*.4;for(let x=0;x<4;x++)for(let y=0;y<32;y++){let q=k*(.9+TR()*.18);if(x===3)q*=.5;if(x===0)q*=1.08;px(g,i*4+x,y,sh(b,q))}px(g,i*4,TR()*32|0,sh(b,.42),3,1);if(TR()<.5)px(g,i*4+1,TR()*30|0,sh(b,.55),1,2)}}),
 clap:b=>mk(32,32,g=>{for(let r=0;r<8;r++){const k=.82+TR()*.3,j=TR()*32|0;[1.16,1.05,.95,.5].forEach((v,i)=>{for(let x=0;x<32;x++)px(g,x,r*4+i,sh(b,k*v*(.93+TR()*.12)))});px(g,j,r*4,sh(b,.45),1,3)}}),
 bat:b=>mk(32,32,g=>{for(let x=0;x<32;x++){const m=x%8;const v=m===0?1.25:m===1?.95:m===2?.55:.88;for(let y=0;y<32;y++)px(g,x,y,sh(b,v*(.9+TR()*.16)))}for(let i=0;i<6;i++)px(g,TR()*32|0,TR()*32|0,sh(b,.5),1,2)}),
 log:b=>mk(32,32,g=>{for(let r=0;r<8;r++){const k=.8+TR()*.35;[1.2,1.02,.84,.42].forEach((v,j)=>{for(let x=0;x<32;x++)px(g,x,r*4+j,sh(b,k*v*(.92+TR()*.16)))});if(TR()<.6)px(g,TR()*30|0,r*4+1,sh(b,.5),2,1)}}),
 adobe:b=>mk(32,32,g=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++)px(g,x,y,sh(b,(.9+TR()*.14)*(y>27?.86:1)));for(let i=0;i<5;i++){const x=TR()*28|0,y=TR()*26|0;px(g,x,y,sh(b,1.08),4,3)}for(let i=0;i<3;i++){let x=TR()*32|0,y=TR()*24|0;for(let j=0;j<6;j++){px(g,x,y,sh(b,.62));x+=TR()<.5?1:0;y++}}}),
 rubble:b=>mk(32,32,g=>{px(g,0,0,sh(b,.38),32,32);let y=0;while(y<32){const rh=3+(TR()*3|0);let x=-(TR()*4|0);while(x<32){const w=4+(TR()*5|0),k=.75+TR()*.45;px(g,x+1,y+1,sh(b,k),w-1,rh-1);px(g,x+1,y+1,sh(b,k*1.2),w-1,1);px(g,x+1,y+rh-1,sh(b,k*.72),w-1,1);x+=w}y+=rh}}),
 brick:b=>mk(32,32,g=>{px(g,0,0,'#3a2a22',32,32);for(let r=0;r<16;r++)for(let c=-1;c<6;c++){px(g,c*6+(r%2?3:0),r*2,sh(b,.75+TR()*.45),5,1)}}),
 shingle:b=>mk(32,32,g=>{for(let r=0;r<8;r++)for(let c=-1;c<5;c++){const x=c*8+(r%2?4:0);px(g,x,r*4,sh(b,.72+TR()*.5),8,4);px(g,x,r*4+3,sh(b,.38),8,1);px(g,x+7,r*4,sh(b,.42),1,4)}}),
 snowroof:b=>mk(32,32,g=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++)px(g,x,y,sh('#eef3fb',.9+TR()*.1));for(let r=0;r<8;r++)if(TR()<.5)px(g,TR()*28|0,r*4+3,sh(b,.9),3+(TR()*4|0),1)}),
 tin:b=>mk(32,32,g=>{for(let x=0;x<32;x++){const v=[1.22,1.02,.84,.66][x%4];for(let y=0;y<32;y++)px(g,x,y,sh(b,v*(.92+TR()*.12)))}for(let i=0;i<7;i++){const cx=TR()*32|0,cy=TR()*32|0;for(let j=0;j<10;j++)px(g,(cx+(TR()*6|0))%32,(cy+(TR()*5|0))%32,sh('#8a4a24',.8+TR()*.5))}}),
 tar:b=>mk(32,32,g=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++)px(g,x,y,sh(b,.85+TR()*.3));for(let y=0;y<32;y+=8)px(g,0,y,sh(b,1.5),32,1)}),
 canvas:b=>mk(32,32,g=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++)px(g,x,y,sh(b,.88+TR()*.16));px(g,0,15,sh(b,.8),32,1);px(g,15,0,sh(b,.86),1,32);px(g,20,4,sh(b,.92),8,7)}),
 thatch:b=>mk(32,32,g=>{for(let x=0;x<32;x++){let k=.75+TR()*.4;for(let y=0;y<32;y++){if(TR()<.15)k=.75+TR()*.4;px(g,x,y,sh(b,k*(y%8===7?.55:1)))}}}),
 sod:b=>mk(32,32,g=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++)px(g,x,y,sh(b,.8+TR()*.35));for(let i=0;i<90;i++)px(g,TR()*32|0,TR()*32|0,TR()<.5?'#56602c':'#6e7034',1,TR()<.5?2:1)}),
 ground:()=>mk(64,64,g=>{for(let y=0;y<64;y++)for(let x=0;x<64;x++){const v=190+TR()*55|0;px(g,x,y,`rgb(${v},${v},${v})`)}for(let i=0;i<260;i++){const v=TR()<.5?140:255;px(g,TR()*63|0,TR()*63|0,`rgb(${v},${v},${v})`,TR()<.3?2:1,1)}}),
 bark:b=>mk(16,32,g=>{for(let x=0;x<16;x++){const k=.7+TR()*.5;for(let y=0;y<32;y++)px(g,x,y,sh(b,k*(.9+TR()*.2)))}}),
 leaf:b=>mk(32,32,g=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++)px(g,x,y,sh(b,.8+TR()*.3));for(let i=0;i<40;i++)px(g,TR()*31|0,TR()*31|0,sh(b,TR()<.6?.55:1.35),2,2)}),
 moss:b=>mk(16,32,g=>{for(let x=0;x<16;x++){if(TR()<.45)continue;const L=8+TR()*24|0;for(let y=0;y<L;y++)px(g,x,y,sh(b,.75+TR()*.4))}}),
 reed:b=>mk(16,32,g=>{for(let x=0;x<16;x+=2){const L=10+TR()*22|0;for(let y=32-L;y<32;y++)px(g,x+(y<12&&TR()<.3?1:0),y,sh(b,.7+TR()*.5))}}),
 cloud:b=>mk(64,24,g=>{for(let i=0;i<9;i++){const cx=10+TR()*44,cy=12+TR()*5,r=5+TR()*7;for(let y=0;y<24;y++)for(let x=0;x<64;x++){const d=Math.hypot(x-cx,(y-cy)*1.4);if(d<r)px(g,x,y,sh(b,y<cy-2?1.08:y>cy+3?.84:1))}}}),
 water:b=>mk(64,64,g=>{for(let y=0;y<64;y++)for(let x=0;x<64;x++)px(g,x,y,sh(b,.92+TR()*.1));for(let i=0;i<50;i++)px(g,TR()*60|0,TR()*63|0,sh(b,1.45),2+(TR()*4|0),1)}),
 win:lit=>mk(8,12,g=>{px(g,0,0,'#2a1a10',8,12);px(g,1,1,lit?'#ffb347':'#18202c',6,10);px(g,1,1,lit?'#ffd98a':'#2c3a52',2,3);px(g,1,1,lit?'#c96a20':'#0c1018',6,1);px(g,4,1,'#3a2618',1,10);px(g,1,6,'#3a2618',6,1);if(lit){px(g,1,1,'#a3301a',1,10);px(g,6,1,'#a3301a',1,10)}}),
 door:b=>mk(12,20,g=>{px(g,0,0,'#1c1209',12,20);for(let x=1;x<11;x++)for(let y=1;y<20;y++)px(g,x,y,sh(b,(x%3===0?.6:.85)+TR()*.25));px(g,1,6,sh(b,.5),10,1);px(g,1,13,sh(b,.5),10,1);px(g,8,10,'#c9a050')}),
 sign:s=>mk(96,16,g=>{px(g,0,0,'#24160d',96,16);px(g,1,1,'#3e281a',94,14);g.fillStyle='#ecdfc2';let f=11;g.font=`bold ${f}px Georgia,serif`;while(g.measureText(s).width>88&&f>6){f--;g.font=`bold ${f}px Georgia,serif`}g.textAlign='center';g.textBaseline='middle';g.fillText(s,48,8.5)}),
 puff:()=>mk(16,16,g=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,y-7.5)+Math.sin(x*1.7+y)*.9;if(d<7.2)px(g,x,y,d<4?'#ffffff':d<6?'#e4e4e4':'#c8c8c8')}}),
 hole:b=>mk(16,16,g=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,(y-10)*.8)/9;px(g,x,y,d<.35?sh(b,1):d<.6?sh(b,.55):d<.85?sh(b,.2):'#000')}}),
 glyph:b=>mk(32,32,g=>{px(g,0,0,'rgba(0,0,0,0)',32,32);g.strokeStyle=b;g.lineWidth=2;g.beginPath();for(let a=0;a<12;a+=.3){const r=a*1.1;g.lineTo(16+Math.cos(a)*r,16+Math.sin(a)*r)}g.stroke()})
};
E.tex=(kind,arg='')=>tx(kind+arg,()=>G[kind](arg));

/* ---------- materials ---------- */
const MC={};
const ph=(o)=>new T.MeshPhongMaterial(Object.assign({specular:0,shininess:0},o));
E.m=k=>{if(typeof k!=='string')return k;if(MC[k])return MC[k];const i=k.indexOf(':'),t=i<0?k:k.slice(0,i),c=i<0?'':k.slice(i+1);let m;
 if(t==='col')m=ph({color:c});
 else if(t==='flat')m=ph({color:c,flatShading:true});
 else if(t==='glow'){m=new T.MeshBasicMaterial({color:c});m.userData.noShadow=1}
 else if(t==='winL'){m=new T.MeshBasicMaterial({map:E.tex('win',1)});m.userData.noShadow=1;m.userData.win=1}
 else if(t==='winD'){m=new T.MeshBasicMaterial({map:E.tex('win',0)});m.userData.noShadow=1}
 else if(t==='black'){m=new T.MeshBasicMaterial({color:0x050302});m.userData.noShadow=1}
 else if(t==='moss'||t==='reed'||t==='glyph'){m=ph({map:E.tex(t,c),alphaTest:.5,side:T.DoubleSide,transparent:false})}
 else if(t==='sign')m=ph({map:E.tex('sign',c)});
 else if(t==='hole'){m=new T.MeshBasicMaterial({map:E.tex('hole',c)});m.userData.noShadow=1}
 else if(t==='canvas')m=ph({map:E.tex('canvas',c),side:T.DoubleSide});
 else if(t==='leafF')m=ph({map:E.tex('leaf',c),flatShading:true});
 else m=ph({map:E.tex(t,c)});
 return MC[k]=m};

/* ---------- geometry helpers ---------- */
const bxg=(sx,sy,sz,rot)=>{const g=new T.BoxGeometry(sx,sy,sz),uv=g.attributes.uv,dm=[[sz,sy],[sz,sy],[sx,sz],[sx,sz],[sx,sy],[sx,sy]];for(let f=0;f<6;f++)for(let i=0;i<4;i++){const k=f*4+i;let u=uv.getX(k)*dm[f][0]/2,v=uv.getY(k)*dm[f][1]/2;if(rot&&(f===2||f===3)){const q=u;u=v;v=q}uv.setXY(k,u,v)}return g};
const bx=E.bx=(sx,sy,sz,m,rot)=>new T.Mesh(bxg(sx,sy,sz,rot),E.m(m));
const ms=E.mesh=(geo,m)=>new T.Mesh(geo,E.m(m));
const pl=E.pl=(w,h,m)=>new T.Mesh(new T.PlaneGeometry(w,h),E.m(m));
const cy=E.cyl=(rt,rb,h,seg,m)=>new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg),E.m(m));
const ad=E.add=(p,o,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);p.add(o);return o};
const grp=E.grp=(p,x=0,y=0,z=0,ry=0)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;if(p)p.add(g);return g};
/* profile in (x,y), extruded along z, centred */
const prism=E.prism=(pts,d,m)=>{const s=new T.Shape();s.moveTo(pts[0][0],pts[0][1]);pts.slice(1).forEach(q=>s.lineTo(q[0],q[1]));const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/2,u.getY(i)/2);return new T.Mesh(g,E.m(m))};
/* local -> world for a group placed at (x,z) with rotation ry */
const rot2=E.rot2=(lx,lz,ry)=>{const c=Math.cos(ry),s=Math.sin(ry);return[lx*c+lz*s,-lx*s+lz*c]};

/* ---------- height: base function + flat pads and ramps ---------- */
/* pad: {x,z,w,d,ry,y} or ramp {.., y0,y1} along local z; f = falloff metres */
E.pads=(x,z,h,pads)=>{for(const p of pads){const c=Math.cos(p.ry||0),s=Math.sin(p.ry||0),dx=x-p.x,dz=z-p.z,lx=dx*c-dz*s,lz=dx*s+dz*c;const ex=Math.max(Math.abs(lx)-p.w/2,0),ez=Math.max(Math.abs(lz)-p.d/2,0),dist=Math.hypot(ex,ez),f=p.f??4;if(dist>=f)continue;const t=dist<=0?1:sm(1-dist/f);const ty=p.y!==undefined?p.y:lerp(p.y0,p.y1,clamp((lz+p.d/2)/p.d,0,1));h+=(ty-h)*t}return h};
/* distance from point to a polyline; returns {d,t (0..1 along whole path),x,z} */
E.path=(pts)=>{const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,L,len:L[L.length-1]}};
E.near=(P,x,z)=>{let best=1e9,bt=0,bx2=0,bz=0;const p=P.pts;for(let i=0;i<p.length-1;i++){const ax=p[i][0],az=p[i][1],vx=p[i+1][0]-ax,vz=p[i+1][1]-az,l2=vx*vx+vz*vz||1;let t=((x-ax)*vx+(z-az)*vz)/l2;t=clamp(t,0,1);const qx=ax+vx*t,qz=az+vz*t,d=Math.hypot(x-qx,z-qz);if(d<best){best=d;bt=(P.L[i]+Math.sqrt(l2)*t)/P.len;bx2=qx;bz=qz}}return{d:best,t:bt,x:bx2,z:bz}};
E.along=(P,t)=>{const D=t*P.len;let i=0;while(i<P.L.length-2&&P.L[i+1]<D)i++;const a=P.pts[i],b=P.pts[i+1],k=(D-P.L[i])/((P.L[i+1]-P.L[i])||1);return[lerp(a[0],b[0],k),lerp(a[1],b[1],k),Math.atan2(b[0]-a[0],b[1]-a[1])]};

/* ---------- terrain mesh with vertex colours ---------- */
E.terrain=(root,o)=>{const g=new T.PlaneGeometry(o.size,o.size,o.seg,o.seg);g.rotateX(-PI/2);g.translate(o.cx||0,0,o.cz||0);const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,o.H(x,z));u.setXY(i,x/4,-z/4)}g.computeVertexNormals();const n=g.attributes.normal,col=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const c=o.C(p.getX(i),p.getY(i),p.getZ(i),n.getY(i));col[i*3]=c[0];col[i*3+1]=c[1];col[i*3+2]=c[2]}g.setAttribute('color',new T.BufferAttribute(col,3));const m=new T.Mesh(g,ph({map:E.tex('ground'),vertexColors:true}));m.receiveShadow=true;m.castShadow=!!o.cast;m.userData.keep=1;root.add(m);root.userData.C=o.C;return m};

/* stone facing that follows a bank: edge = list of [x,z] on top, n = outward normal [nx,nz], drop width */
E.facing=(root,H,edge,n,fall,m,lift=.25)=>{const pos=[],uv=[];let acc=0;for(let i=0;i<edge.length-1;i++){const a=edge[i],b=edge[i+1],seg=Math.hypot(b[0]-a[0],b[1]-a[1]);const q=[[a[0],a[1]],[b[0],b[1]],[b[0]+n[0]*fall,b[1]+n[1]*fall],[a[0]+n[0]*fall,a[1]+n[1]*fall]];const y=q.map(v=>H(v[0],v[1])+lift);const ya=y[0]+.35,yb=y[1]+.35;const V=[[q[0][0],ya,q[0][1]],[q[1][0],yb,q[1][1]],[q[2][0],y[2]-.2,q[2][1]],[q[3][0],y[3]-.2,q[3][1]]];const h0=(ya-y[3])/2,h1=(yb-y[2])/2;const U=[[acc/2,h0],[(acc+seg)/2,h1],[(acc+seg)/2,0],[acc/2,0]];[0,1,2,0,2,3].forEach(k=>{pos.push(...V[k]);uv.push(...U[k])});acc+=seg}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();const msh=new T.Mesh(g,E.m(m));msh.material.side=T.DoubleSide;root.add(msh);
 for(let i=0;i<edge.length-1;i++){const a=edge[i],b=edge[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;ad(root,bx(L+.2,.35,.7,m),mx,H(mx,mz)+.55,mz,0,Math.atan2(-(b[1]-a[1]),b[0]-a[0]),0)}return msh};

/* ---------- bake static meshes into one mesh per material ---------- */
const clean=g=>{const o=new T.BufferGeometry();['position','normal','uv'].forEach(a=>{if(g.attributes[a])o.setAttribute(a,g.attributes[a])});if(!o.attributes.uv)o.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));return o};
const slice=(g,st,ct)=>{const o=new T.BufferGeometry();for(const a of['position','normal','uv']){const at=g.attributes[a];if(!at)continue;o.setAttribute(a,new T.BufferAttribute(at.array.slice(st*at.itemSize,(st+ct)*at.itemSize),at.itemSize))}return o};
E.bake=root=>{root.updateMatrixWorld(true);const B=new Map(),kill=[];root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;let lay=null;for(let p=o;p;p=p.parent){if(p.userData&&p.userData.keep)return;if(!lay&&p.userData&&p.userData.layer)lay=p}kill.push(o);let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(!g.attributes.normal)g.computeVertexNormals();const put=(gg,m)=>{const key=(lay?lay.uuid:'')+'|'+m.uuid;if(!B.has(key))B.set(key,{m,lay,list:[]});B.get(key).list.push(clean(gg))};if(Array.isArray(o.material)){g.groups.forEach(gr=>put(slice(g,gr.start,gr.count),o.material[gr.materialIndex]))}else put(g,o.material)});
 kill.forEach(o=>o.parent&&o.parent.remove(o));let n=0;B.forEach(({m,lay,list})=>{const g=T.BufferGeometryUtils.mergeBufferGeometries(list);if(!g)return;const mm=new T.Mesh(g,m);mm.castShadow=!m.userData.noShadow;mm.receiveShadow=true;root.add(mm);if(lay)(lay.userData.baked||(lay.userData.baked=[])).push(mm);n+=list.length});return n};

/* ---------- building kit (local origin = floor centre, front faces +z) ---------- */
const FACE={F:[0,1,0],B:[0,-1,PI],R:[1,0,PI/2],L:[-1,0,-PI/2]};
const face=(g,o,k,off=0)=>{const f=FACE[k],x=f[0]*(o.w/2+off),z=f[1]*(o.d/2+off);return grp(g,x,0,z,f[2])};
/* window with casing, sill, head and optional shutters; drawn on a face group */
E.window=(fg,x,y,o,lit,st)=>{const w=st.ww||1,h=st.wh||1.4,T2=st.trim;ad(fg,pl(w,h,lit?'winL':'winD'),x,y,.02);if(st.inT){ad(fg,pl(w,h,lit?'winL':'winD'),x,y,-st.inT-.02,0,PI,0);[-1,1].forEach(v=>ad(fg,bx(.1,h+.1,.06,st.trim),x+v*(w/2+.05),y,-st.inT-.03));ad(fg,bx(w+.3,.06,.22,st.trim),x,y-h/2-.05,-st.inT-.1);ad(fg,bx(w+.3,.08,.06,st.trim),x,y+h/2+.06,-st.inT-.03);if(st.curt)[-1,1].forEach(v=>ad(fg,bx(.28,h+.2,.04,st.curt),x+v*(w/2+.02),y,-st.inT-.08))}
 if(st.adobe){const A=st.wall;ad(fg,bx(.22,h+.1,.3,A),x-w/2-.11,y,.13);ad(fg,bx(.22,h+.1,.3,A),x+w/2+.11,y,.13);ad(fg,bx(w+.44,.16,.3,A),x,y-h/2-.08,.13);ad(fg,bx(w+.9,.24,.4,T2),x,y+h/2+.14,.16);ad(fg,bx(.08,h,.06,T2),x,y,.04);ad(fg,bx(w,.08,.06,T2),x,y,.04);return}
 ad(fg,bx(.14,h+.14,.12,T2),x-w/2-.07,y,.06);ad(fg,bx(.14,h+.14,.12,T2),x+w/2+.07,y,.06);ad(fg,bx(w+.5,.1,.28,T2),x,y-h/2-.1,.13);ad(fg,bx(w+.5,.2,.16,T2),x,y+h/2+.12,.08);ad(fg,bx(w+.62,.07,.22,T2),x,y+h/2+.25,.1);
 if(st.shut&&R()<.8){const S=st.shut;[-1,1].forEach(v=>{const sg=grp(fg,x+v*(w/2+.12),y,.1);const aj=R()<.25?v*rr(.4,1.2):0;sg.rotation.y=aj;ad(sg,bx(w/2+.04,h+.02,.06,S),v*(w/4+.04),0,0);ad(sg,bx(w/2-.04,.07,.04,T2),v*(w/4+.04),h/4,.04);ad(sg,bx(w/2-.04,.07,.04,T2),v*(w/4+.04),-h/4,.04)})}
 if(st.box&&R()<.35){ad(fg,bx(w+.2,.3,.35,st.box),x,y-h/2-.32,.2);for(let i=0;i<4;i++)ad(fg,bx(.18,.2,.18,'flat:#7a4a6a'),x-w/2+.2+i*(w-.2)/3,y-h/2-.1,.24)}};
E.door=(fg,x,o,st)=>{const w=st.dw||1.3,h=st.dh||2.3,T2=st.trim;if(st.open){if(st.doorM!=='black'){const lf=grp(fg,x-w/2+.05,0,-st.inT+.05,1.75);ad(lf,bx(w-.08,h-.04,.07,st.doorM||'door:#5a3a22'),(w-.08)/2,h/2,0);ad(lf,bx(.06,.06,.1,'col:#c9a050'),w-.25,h/2,.06)}ad(fg,bx(w,.06,st.inT+.1,'plank:#5a4028'),x,.02,-st.inT/2)}else ad(fg,pl(w,h,st.doorM||'door:#5a3a22'),x,h/2,.02);if(st.inT){if(!st.open)ad(fg,pl(w,h,st.doorM||'door:#5a3a22'),x,h/2,-st.inT-.02,0,PI,0);[-1,1].forEach(v=>ad(fg,bx(.12,h+.1,.06,st.trim),x+v*(w/2+.06),h/2,-st.inT-.03));ad(fg,bx(w+.36,.12,.06,st.trim),x,h+.06,-st.inT-.03)}
 if(st.adobe){ad(fg,bx(w+1,.28,.45,T2),x,h+.14,.2);ad(fg,bx(.25,h,.32,st.wall),x-w/2-.12,h/2,.14);ad(fg,bx(.25,h,.32,st.wall),x+w/2+.12,h/2,.14);return}
 ad(fg,bx(.16,h+.16,.12,T2),x-w/2-.08,h/2,.06);ad(fg,bx(.16,h+.16,.12,T2),x+w/2+.08,h/2,.06);ad(fg,bx(w+.5,.24,.18,T2),x,h+.14,.09);if(st.transom)ad(fg,pl(w,.4,'winL'),x,h+.5,.02)};

E.house=(o)=>{
 o=Object.assign({w:8,d:10,h:3.4,fl:1,wall:'clap:#8a6a48',trim:'plank:#3a2a1e',roofM:'shingle:#4a3a30',roof:'gable',pitch:.6,ov:.55,base:'rubble:#7a7268',bh:.45,lit:.5,shut:null,porch:null,ff:0,chim:null,chimM:'rubble:#6e6458',side:true,door:0,sign:null,snow:false,logs:false,adobe:false,vigas:true,gh:.45},o);
 const g=new T.Group(),{w,d,h,fl}=o,H=h*fl,I=!!o.inside,TW=.25,st={trim:o.trim,shut:o.shut,box:o.box,adobe:o.adobe,wall:o.wall,doorM:o.doorM,transom:o.transom,ww:o.ww,wh:o.wh,curt:o.curt};g.userData.smoke=[];g.userData.lights=[];
 const gr=I?grp(g):g,gu=I?grp(g):g;if(I){gr.userData.layer='roof';gu.userData.layer='up';g.userData.L={roof:gr,up:gu}}const FL=f=>f>0?gu:g;const COL=g.userData.col=[],SURF=g.userData.surf=[];const cs=(ax,az,bx2,bz,y0,y1)=>COL.push([ax,az,bx2,bz,y0,y1]);const DW=o.dw||1.3,DH=o.dh||2.3,DX=o.door||0;
 /* body */
 if(o.base)ad(g,bx(w+.3,2+o.bh,d+.3,o.base),0,(o.bh-2)/2-o.bh+.02,0);
 const ext=(!o.base&&o.gh>0)?1.2:0;
 if(!I){ad(g,bx(w,H+ext,d,o.wall),0,(H-ext)/2,0);cs(-w/2,-d/2,w/2,-d/2,-1,H+2);cs(w/2,-d/2,w/2,d/2,-1,H+2);cs(w/2,d/2,-w/2,d/2,-1,H+2);cs(-w/2,d/2,-w/2,-d/2,-1,H+2)}
 else{const IM=o.inner||'plank:#9a7a58';if(ext)ad(g,bx(w,ext,d,o.wall),0,-ext/2,0);ad(g,bx(w-2*TW,.12,d-2*TW,o.floorM||'plank:#6a4a30'),0,-.02,0);
  for(let f=0;f<fl;f++){const c=FL(f),y=f*h+h/2;if(f===0){const zf=d/2-TW/2,l0=-w/2,l1=DX-DW/2,r0=DX+DW/2,r1=w/2;ad(c,bx(l1-l0,h,TW,o.wall),(l0+l1)/2,y,zf);ad(c,bx(r1-r0,h,TW,o.wall),(r0+r1)/2,y,zf);ad(c,bx(DW,h-DH,TW,o.wall),DX,DH+(h-DH)/2,zf);cs(l0,zf,l1,zf,0,h);cs(r0,zf,r1,zf,0,h)}else{ad(c,bx(w,h,TW,o.wall),0,y,d/2-TW/2);cs(-w/2,d/2-TW/2,w/2,d/2-TW/2,f*h,f*h+h)}cs(-w/2,-d/2+TW/2,w/2,-d/2+TW/2,f*h,f*h+h);cs(-w/2+TW/2,-d/2,-w/2+TW/2,d/2,f*h,f*h+h);cs(w/2-TW/2,-d/2,w/2-TW/2,d/2,f*h,f*h+h);ad(c,bx(w,h,TW,o.wall),0,y,-d/2+TW/2);ad(c,bx(TW,h,d-2*TW,o.wall),-w/2+TW/2,y,0);ad(c,bx(TW,h,d-2*TW,o.wall),w/2-TW/2,y,0);
   if(f===0){const a0=-w/2+TW,a1=DX-DW/2,b0=DX+DW/2,b1=w/2-TW;ad(c,pl(a1-a0,h,IM),(a0+a1)/2,y,d/2-TW-.01,0,PI,0);ad(c,pl(b1-b0,h,IM),(b0+b1)/2,y,d/2-TW-.01,0,PI,0);ad(c,pl(DW,h-DH,IM),DX,DH+(h-DH)/2,d/2-TW-.01,0,PI,0)}else ad(c,pl(w-2*TW,h,IM),0,y,d/2-TW-.01,0,PI,0);ad(c,pl(w-2*TW,h,IM),0,y,-d/2+TW+.01);ad(c,pl(d-2*TW,h,IM),-w/2+TW+.01,y,0,0,PI/2,0);ad(c,pl(d-2*TW,h,IM),w/2-TW-.01,y,0,0,-PI/2,0);
   ad(c,bx(w-2*TW,.14,.06,o.trim),0,f*h+.07,d/2-TW-.04);ad(c,bx(w-2*TW,.14,.06,o.trim),0,f*h+.07,-d/2+TW+.04);ad(c,bx(.06,.14,d-2*TW,o.trim),-w/2+TW+.04,f*h+.07,0);ad(c,bx(.06,.14,d-2*TW,o.trim),w/2-TW-.04,f*h+.07,0)}
  ad(gr,bx(w-2*TW,.08,d-2*TW,o.ceilM||o.inner||'plank:#9a7a58'),0,H-.04,0);st.inT=TW;st.open=1;SURF.push([-w/2,w/2,-d/2,d/2,.04,0])}
 const band=(c,y,hh,e)=>{if(!I){ad(c,bx(w+e,hh,d+e,o.trim),0,y,0);return}ad(c,bx(w+e,hh,.1,o.trim),0,y,d/2+e/2-.05);ad(c,bx(w+e,hh,.1,o.trim),0,y,-d/2-e/2+.05);ad(c,bx(.1,hh,d+e,o.trim),w/2+e/2-.05,y,0);ad(c,bx(.1,hh,d+e,o.trim),-w/2-e/2+.05,y,0)};
 if(!o.adobe&&!o.logs){for(let f=0;f<fl;f++)[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>ad(FL(f),bx(.22,h,.22,o.trim),a*(w/2+.01),f*h+h/2,b*(d/2+.01)));band(g,.11,.22,.14);band(FL(fl-1),H-.15,.3,.12);for(let f=1;f<fl;f++)band(gu,f*h,.24,.16)}
 if(o.logs){const L=o.wall;for(let y=.15,i=0;y<H;y+=.3,i++){[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{const c=cy(.15,.15,.75,6,L);if(i%2){c.rotation.z=PI/2;c.position.set(a*(w/2+.12),y,b*(d/2-.05))}else{c.rotation.x=PI/2;c.position.set(a*(w/2-.05),y,b*(d/2+.12))}(y>h?gu:g).add(c)})}}
 /* roof */
 const ov=o.ov;let rise=0;
 if(o.roof==='gable'){rise=o.pitch*w/2;const th=Math.atan(rise/(w/2)),a=w/2+ov,yE=H-rise*ov/(w/2),L=a/Math.cos(th)+.05,ovf=o.ff?-.1:ov,D=d+ov+ovf,zc=(ovf-ov)/2,RM=o.snow?'snowroof:#5a4a40':o.roofM;
  [-1,1].forEach(v=>{const cx=v*a/2,cyy=(H+rise+yE)/2;const s=ad(gr,bx(L,.2,D,RM,true),cx+v*Math.sin(th)*.1,cyy+Math.cos(th)*.1,zc,0,0,-v*th);if(o.snow)ad(gr,bx(L*.96,.22,D-.1,'col:#eef2fa'),cx+v*Math.sin(th)*.28,cyy+Math.cos(th)*.28,zc,0,0,-v*th)});
  ad(gr,bx(.32,.24,D,o.trim),0,H+rise+.12,zc);ad(gr,prism([[-w/2,0],[w/2,0],[0,rise]],d,o.wall),0,H,0);
  [-1,1].forEach(z=>{if(z>0&&o.ff)return;[-1,1].forEach(v=>ad(gr,bx(L,.28,.12,o.trim),v*a/2,(H+rise+yE)/2-.05,zc+z*(D/2+.03),0,0,-v*th))});
  if(!o.adobe)for(let z=-d/2+.4;z<=d/2-.3;z+=.8)[-1,1].forEach(v=>ad(gr,bx(ov+.1,.14,.12,o.trim),v*(w/2+ov/2),H-.08-ov*rise/(w/2)/2,z,0,0,-v*th))}
 else if(o.roof==='shed'){rise=o.pitch*d/2;const th=Math.atan(rise/d),D=d+2*ov,L=D/Math.cos(th);ad(gr,bx(w+2*ov*.6,.2,L,o.snow?'snowroof:#5a4a40':o.roofM),0,H+rise/2+.1,0,-th,0,0);[-1,1].forEach(v=>{const s=new T.Shape();s.moveTo(-d/2,0);s.lineTo(d/2,0);s.lineTo(d/2,rise);s.lineTo(-d/2,0);const eg=new T.ExtrudeGeometry(s,{depth:.01,bevelEnabled:false});const m=ms(eg,o.wall);ad(gr,m,v*w/2,H,0,0,-PI/2,0)})}
 else if(o.roof==='hip'){rise=o.pitch*Math.min(w,d)/2;const c=ms(new T.ConeGeometry(.7072,1,4,1),o.snow?'snowroof:#5a4a40':o.roofM);c.rotation.y=PI/4;c.scale.set((w+2*ov),rise,(d+2*ov));ad(gr,c,0,H+rise/2,0,0,0,0);c.rotation.y=PI/4}
 else if(o.roof==='flat'){const P=o.wall;ad(gr,bx(w+.1,.6,.35,P),0,H+.3,d/2-.17);ad(gr,bx(w+.1,.6,.35,P),0,H+.3,-d/2+.17);ad(gr,bx(.35,.6,d,P),-w/2+.17,H+.3,0);ad(gr,bx(.35,.6,d,P),w/2-.17,H+.3,0);ad(gr,bx(w-.6,.12,d-.6,o.snow?'col:#eef2fa':'adobe:#7a6048'),0,H+.06,0);
  if(o.adobe&&o.vigas)for(let x=-w/2+.6;x<w/2-.3;x+=1.1)[-1,1].forEach(z=>{const v=cy(.12,.12,.7,6,'bark:#6a4a30');ad(gr,v,x,H-.35,z*(d/2+.3),PI/2,0,0)});
  if(o.adobe)[-1,1].forEach(v=>ad(gr,bx(.26,.2,1,'plank:#6a4a30'),v*(w/3),H+.1,-d/2-.45));rise=.6}
 /* false front */
 if(o.ff){const top=H+rise+o.ff,fz=d/2+.2;if(I){const DW2=(o.dw||1.3),DX2=o.door||0,DH2=o.dh||2.3,l0=-w/2-.15,l1=DX2-DW2/2,r0=DX2+DW2/2,r1=w/2+.15;ad(g,bx(l1-l0,H,.36,o.wall),(l0+l1)/2,H/2,fz);ad(g,bx(r1-r0,H,.36,o.wall),(r0+r1)/2,H/2,fz);ad(g,bx(DW2,H-DH2,.36,o.wall),DX2,DH2+(H-DH2)/2,fz);ad(gr,bx(w+.3,top-H,.36,o.wall),0,H+(top-H)/2,fz)}else ad(gr,bx(w+.3,top,.36,o.wall),0,top/2,fz);[-1,1].forEach(v=>ad(gr,bx(.4,top,.52,o.trim),v*(w/2+.05),top/2,fz+.05));ad(gr,bx(w+1,.26,.68,o.trim),0,top+.1,fz+.06);ad(gr,bx(w+.7,.2,.5,o.trim),0,top-.14,fz+.04);for(let x=-w/2+.6;x<w/2-.4;x+=.7)ad(gr,bx(.14,.2,.12,o.trim),x,top-.36,fz+.22);
  if(o.sign){const sw=Math.min(w*.78,12),shh=sw/6;ad(gr,pl(sw,shh,'sign:'+o.sign),0,top-.6-shh/2,fz+.19);ad(gr,bx(sw+.3,.12,.12,o.trim),0,top-.6+.06,fz+.22);ad(gr,bx(sw+.3,.12,.12,o.trim),0,top-.6-shh-.06,fz+.22)}}
 const fo=o.ff?.38:0;
 /* faces: door and windows */
 const F=face(g,o,'F',fo),ex=[];const dx=o.door;const stF=Object.assign({},st,{inT:st.inT?st.inT+fo:0});E.door(F,dx,o,stF);ex.push([dx-1.3,dx+1.3]);
 for(let f=0;f<fl;f++){const FF=f?face(gu,o,'F',fo):F,y=f*h+(f?h*.55:1.55),cnt=o.wf??Math.max(1,Math.floor((w-1.4)/2.4));for(let i=0;i<cnt;i++){const x=-w/2+(i+.5)*w/cnt;if(!f&&ex.some(e=>x>e[0]-.6&&x<e[1]+.6))continue;E.window(FF,x,y,o,R()<o.lit,stF)}}
 if(o.side)['L','R'].forEach(k=>{const S0=face(g,o,k),S1=fl>1?face(gu,o,k):S0,n=o.sw??Math.floor((d-1.4)/3.2);for(let f=0;f<fl;f++)for(let i=0;i<n;i++){const x=-d/2+(i+.5)*d/n,y=f*h+(f?h*.55:1.55);E.window(f?S1:S0,x,y,Object.assign({},o,{w:d}),R()<o.lit*.6,st)}});
 if(I&&o.back!==false){const B0=face(g,o,'B'),n=Math.max(1,Math.floor((w-1.4)/3.4));for(let i=0;i<n;i++)E.window(B0,-w/2+(i+.5)*w/n,1.55,o,R()<o.lit*.5,st)}
 if(!o.ff&&o.sign&&o.roof!=='flat'){const sw=Math.min(w*.6,8);ad(F,pl(sw,sw/6,'sign:'+o.sign),0,(o.porch?(o.porch.two?o.h*2+.3:(o.porch.h||3.1)+.8):2.9),.06)}
 if(!o.ff&&o.sign&&o.roof==='flat'){const sw=Math.min(w*.7,9);ad(F,pl(sw,sw/6,'sign:'+o.sign),0,H-.45-sw/12,.06)}
 /* porch or ramada */
 if(o.porch){const P=o.porch,pd=P.d||2.4,ph2=P.h||3.1,pw=P.w||w,z0=d/2+fo,deckH=.18,two=P.two;ad(g,bx(pw,deckH,pd,'plank:#5a4028'),0,-deckH/2,z0+pd/2);ad(g,bx(pw,.32,.08,o.trim),0,-.18,z0+pd+.02);
  SURF.push([-pw/2,pw/2,z0,z0+pd,0,0]);const top=two?h*2-.1:ph2,n=Math.max(2,Math.ceil(pw/3)+1);for(let i=0;i<n;i++){const x=-pw/2+.15+i*(pw-.3)/(n-1);ad(g,bx(.22,top,.22,o.trim),x,top/2,z0+pd-.15);[-1,1].forEach(v=>{if((i===0&&v<0)||(i===n-1&&v>0))return;ad(g,bx(.55,.12,.1,o.trim),x+v*.25,(two?h:ph2)-.3,z0+pd-.15,0,0,v*.7)})}
  if(two){ad(g,bx(pw,.2,pd,'plank:#5a4028'),0,h,z0+pd/2);for(let x=-pw/2+.2;x<=pw/2-.2;x+=.32)ad(g,bx(.06,.75,.06,o.trim),x,h+.47,z0+pd-.1);ad(g,bx(pw,.1,.12,o.trim),0,h+.88,z0+pd-.1)}
  if(P.rail&&!two){for(let x=-pw/2+.2;x<=pw/2-.2;x+=.32){if(Math.abs(x-dx)<.9)continue;ad(g,bx(.06,.7,.06,o.trim),x,.38,z0+pd-.1)}[-1,1].forEach(v=>{const L=pw/2-Math.abs(dx)-.9;ad(g,bx(L,.1,.12,o.trim),v*(pw/2-L/2)+dx*0,.78,z0+pd-.1)})}
  const rm=P.m||o.roofM;ad(gr,bx(pw+.4,.14,pd+.35,o.snow?'col:#eef2fa':rm,true),0,top+.12,z0+pd/2+.1,.09,0,0);if(o.snow)ad(gr,bx(pw+.3,.12,pd+.2,'col:#eef2fa'),0,top+.25,z0+pd/2+.1,.09,0,0);ad(gr,bx(pw+.4,.26,.08,o.trim),0,top+.02,z0+pd+.28);
  const steps=Math.round((o.gh)/.2);for(let i=0;i<steps;i++)ad(g,bx(1.7,.2,.32,'plank:#4a3422'),dx,-(i+1)*.2+.1,z0+pd+.16+i*.32)}
 else if(o.gh>.15){const steps=Math.round(o.gh/.2);for(let i=0;i<steps;i++)ad(g,bx(1.8,.2,.34,o.adobe?o.wall:'rubble:#6e6458'),dx,-(i+1)*.2+.1,d/2+fo+.17+i*.34)}
 if(o.ramada){const rd=o.ramada,z0=d/2;for(let x=-w/2+.2;x<=w/2;x+=w/3-.1)ad(g,cy(.12,.14,2.7,6,'bark:#6a4a30'),x,1.35,z0+rd-.2);ad(g,cy(.13,.13,w+.4,6,'bark:#6a4a30'),0,2.7,z0+rd-.2,0,0,PI/2);for(let x=-w/2;x<=w/2;x+=.35)ad(g,cy(.05,.05,rd+.4,4,'bark:#8a6a48'),x,2.82,z0+rd/2-.1,PI/2,0,0)}
 /* chimney */
 if(o.chim){const cx=o.chim==='L'?-(w/2+.45):o.chim==='R'?w/2+.45:0,cz=o.chim==='B'?-(d/2+.45):-d/5,ch=H+rise+1.1;ad(g,bx(1,ch+.6,.95,o.chimM),cx,ch/2-.3,cz);ad(g,bx(.7,.6,.7,o.chimM),cx,ch+.2,cz);ad(g,bx(1.2,.18,1.15,o.trim==='plank:#3a2a1e'?'rubble:#5a5248':o.chimM),cx,ch-.1,cz);g.userData.smoke.push([cx,ch+.6,cz])}
 /* lean-to */
 if(o.lean){const L=o.lean,lw=L.w||2.6,lh=h*.72,ld=L.d||d*.7,v=L.side==='L'?-1:1;ad(g,bx(lw,lh,ld,L.m||o.wall),v*(w/2+lw/2),lh/2,-d/2+ld/2);ad(g,bx(lw+.5,.16,ld+.5,o.roofM,true),v*(w/2+lw/2+.1),lh+.25,-d/2+ld/2,0,0,-v*.28);const LF=grp(g,v*(w/2+lw/2),0,-d/2+ld,0);ad(LF,pl(1,1.9,'door:#4a3020'),0,.95,.02)}
 if(I&&E.fitout)E.fitout(g,gu,o,o.inside);g.userData.top=H+rise+(o.ff||0);g.userData.o=o;return g};

/* place a building; piles=true builds stilts down to H */
E.put=(root,g,x,z,ry,y,H,piles)=>{g.position.set(x,y,z);g.rotation.y=ry;root.add(g);const o=g.userData.o;if(piles&&H){const pts=[];const pd=o.porch?(o.porch.d||2.4)+(o.ff?.38:0):0;for(let lx=-o.w/2+.2;lx<=o.w/2;lx+=Math.max(1.8,(o.w-.4)/Math.ceil((o.w-.4)/2.4)))for(let lz=-o.d/2+.2;lz<=o.d/2+pd;lz+=2.4)if(Math.abs(lx)>o.w/2-.5||Math.abs(lz)>o.d/2-.5||lz>o.d/2)pts.push([lx,lz]);pts.forEach(([lx,lz])=>{const[wx,wz]=rot2(lx,lz,ry),gy=H(x+wx,z+wz),L=y-gy+.6;if(L>.2)ad(g,cy(.13,.16,L,6,'bark:#4a3a2a'),lx,-L/2,lz)});for(let lz=-o.d/2+.2;lz<o.d/2;lz+=4.8)[-1,1].forEach(v=>{const[wx,wz]=rot2(v*(o.w/2-.2),lz,ry),gy=H(x+wx,z+wz),L=y-gy;if(L>1)ad(g,bx(.08,Math.hypot(L,2.4)*.9,.14,'plank:#3a2a1e'),v*(o.w/2-.15),-L/2,lz+1.2,Math.atan2(2.4,L)*.85,0,0)})}return g};

/* ---------- props ---------- */
E.barrel=(p,x,y,z)=>{const g=grp(p,x,y,z);ad(g,cy(.36,.36,.9,8,'plank:#6a4a30'),0,.45,0);[.18,.72].forEach(h=>ad(g,cy(.38,.38,.06,8,'col:#2e2e32'),0,h,0));return g};
E.crate=(p,x,y,z,s=.8)=>{const g=grp(p,x,y,z,R()*.6);ad(g,bx(s,s,s,'plank:#7a5a38'),0,s/2,0);ad(g,bx(s+.04,.12,s+.04,'plank:#3a2a1e'),0,s-.08,0);return g};
E.lantern=(p,x,y,z,glow='glow:#ffb347')=>{ad(p,bx(.22,.3,.22,glow),x,y,z);ad(p,bx(.28,.06,.28,'col:#2e2e32'),x,y+.18,z)};
E.fence=(p,H,pts,o={})=>{const h=o.h||1.2,st=o.step||2.4,m=o.m||'plank:#4a3828';for(let i=0;i<pts.length-1;i++){const[ax,az]=pts[i],[bx2,bz]=pts[i+1],len=Math.hypot(bx2-ax,bz-az),n=Math.max(1,Math.ceil(len/st)),ry=Math.atan2(-(bz-az),bx2-ax);for(let j=0;j<=n;j++){const x=ax+(bx2-ax)*j/n,z=az+(bz-az)*j/n;ad(p,bx(.16,h+.4,.16,m),x,H(x,z)+h/2-.2,z)}for(let j=0;j<n;j++){const x0=ax+(bx2-ax)*j/n,z0=az+(bz-az)*j/n,x1=ax+(bx2-ax)*(j+1)/n,z1=az+(bz-az)*(j+1)/n,mx=(x0+x1)/2,mz=(z0+z1)/2,y0=H(x0,z0),y1=H(x1,z1),sl=Math.atan2(y1-y0,len/n);(o.picket?[.35]:[.85,.45]).forEach(k=>ad(p,bx(len/n+.1,.1,.08,m),mx,(y0+y1)/2+h*k,mz,0,ry,sl));if(o.picket)for(let t=0;t<1;t+=.12){const x=lerp(x0,x1,t),z=lerp(z0,z1,t);ad(p,bx(.1,h,.06,m),x,H(x,z)+h/2,z,0,ry,0)}}}};
E.line=(root,pts,w,c,dash)=>{(root.userData.lines||(root.userData.lines=[])).push({pts,w,c,dash})};
E.boardwalk=(p,H,pts,y,o={})=>{const w=o.w||2.2,m='plank:#5a4430';let rt=p;while(rt.parent)rt=rt.parent;E.line(rt,pts,w,'#8a6a44');for(let i=0;i<pts.length-1;i++){const[ax,az]=pts[i],[bx2,bz]=pts[i+1],len=Math.hypot(bx2-ax,bz-az),ry=Math.atan2(bx2-ax,bz-az),mx=(ax+bx2)/2,mz=(az+bz)/2,ya=Array.isArray(y)?y[i]:y,yb=Array.isArray(y)?y[i+1]:y;ad(p,bx(w,.16,len+.1,m),mx,(ya+yb)/2,mz,Math.atan2(ya-yb,len),ry,0);const n=Math.ceil(len/2.4);for(let j=0;j<=n;j++){const t=j/n,x=lerp(ax,bx2,t),z=lerp(az,bz,t),yy=lerp(ya,yb,t);[-1,1].forEach(v=>{const[ox,oz]=rot2(v*(w/2-.1),0,ry),gx=x+ox,gz=z+oz,L=yy-H(gx,gz)+.5;if(L>.1)ad(p,cy(.11,.13,L,6,'bark:#4a3a2a'),gx,yy-L/2,gz)})}if(o.rail)[-1,1].forEach(v=>{const[ox,oz]=rot2(v*(w/2-.08),0,ry);ad(p,bx(.08,.08,len,m),mx+ox,(ya+yb)/2+.9,mz+oz,Math.atan2(ya-yb,len),ry,0);for(let t=0;t<=1;t+=1/Math.ceil(len/1.6)){ad(p,bx(.08,.9,.08,m),lerp(ax,bx2,t)+ox,lerp(ya,yb,t)+.45,lerp(az,bz,t)+oz)}})}};
E.grave=(p,H,x,z,o={})=>{const y=H(x,z),g=grp(p,x,y,z,o.ry||0);g.rotation.z=rr(-.15,.15);if(o.stone){ad(g,bx(.7,1,.2,'rubble:#8a857a'),0,.45,0)}else{ad(g,bx(.16,1.5,.12,'plank:#5a4a38'),0,.75,0);ad(g,bx(.8,.14,.12,'plank:#5a4a38'),0,1.1,0)}if(o.mound!==false)ad(p,bx(.9,.3,1.9,'ground'),x,y+.08,z+1.1,0,o.ry||0,0);return g};
E.wagon=(p,x,y,z,ry,cover=true)=>{const g=grp(p,x,y,z,ry);ad(g,bx(1.7,.55,3.4,'plank:#6a4a30'),0,1.05,0);ad(g,bx(1.75,.12,3.45,'plank:#3a2a1e'),0,1.3,0);if(cover){const cg=new T.CylinderGeometry(1.02,1.02,3,10,1,true,-PI/2,PI);cg.rotateX(-PI/2);ad(g,ms(cg,'canvas:#d8ccb0'),0,1.32,0);for(let i=-1;i<=1;i++)ad(g,ms(new T.TorusGeometry(1.03,.04,3,10,PI),'plank:#3a2a1e'),0,1.32,i*1.4)}[[-.95,-1.1],[.95,-1.1],[-.95,1.1],[.95,1.1]].forEach(([a,b])=>{const w=ms(new T.TorusGeometry(.55,.07,4,10),'col:#3a2a1e');ad(g,w,a,.58,b,0,PI/2,0)});ad(g,bx(.12,.12,2.4,'plank:#3a2a1e'),0,.6,2.6,.2,0,0);return g};
E.boat=(p,x,y,z,ry,L=4.4)=>{const g=grp(p,x,y,z,ry);ad(g,prism([[-.85,.5],[.85,.5],[.55,0],[-.55,0]],L,'plank:#5a4430'),0,-.15,0);ad(g,bx(1.5,.08,.4,'plank:#3a2a1e'),0,.3,.6);ad(g,bx(.08,.08,2.6,'plank:#3a2a1e'),.5,.4,0,0,.08,.6);return g};
E.wtower=(p,x,y,z,r=2.6)=>{const g=grp(p,x,y,z);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>ad(g,bx(.35,8.6,.35,'plank:#4a3828'),a*1.7,4.3,b*1.7,b*.05,0,-a*.05));[2.6,5.2].forEach(h=>{ad(g,bx(3.8,.18,.18,'plank:#4a3828'),0,h,1.7);ad(g,bx(3.8,.18,.18,'plank:#4a3828'),0,h,-1.7);ad(g,bx(.18,.18,3.8,'plank:#4a3828'),1.7,h,0);ad(g,bx(.18,.18,3.8,'plank:#4a3828'),-1.7,h,0)});const tt=E.tex('bat','#6a4a30').clone();tt.needsUpdate=true;tt.repeat.set(8,2);ad(g,new T.Mesh(new T.CylinderGeometry(r,r,4,12),ph({map:tt})),0,10.6,0);[9,10.6,12.2].forEach(h=>ad(g,cy(r+.05,r+.05,.12,12,'col:#2e2e32'),0,h,0));ad(g,ms(new T.ConeGeometry(r+.3,1.5,12),'shingle:#4a3a30'),0,13.35,0);ad(g,bx(.3,.3,2.6,'col:#2e2e32'),0,9.2,-r-1,.4,0,0);return g};
E.windmill=(p,x,y,z,anim)=>{const g=grp(p,x,y,z);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>ad(g,bx(.16,10.2,.16,'plank:#5a4430'),a*.9,5,b*.9,b*.09,0,-a*.09));for(let h=2;h<10;h+=2.2){const k=1-h/14;ad(g,bx(1.9*k,.1,.1,'plank:#5a4430'),0,h,.9*k);ad(g,bx(1.9*k,.1,.1,'plank:#5a4430'),0,h,-.9*k)}const hub=grp(g,0,10.4,.4);const fan=grp(hub);for(let i=0;i<14;i++){const a=i/14*PI*2,b=ad(fan,bx(.32,1.6,.04,'plank:#c9bfa9'),Math.cos(a)*1.2,Math.sin(a)*1.2,0,0,.4,a-PI/2)}ad(g,bx(.12,.12,2,'col:#3a3a3e'),0,10.4,-.8);ad(g,bx(.06,1,1.2,'tin:#8a8f94'),0,10.4,-1.8);fan.userData.keep=1;hub.userData.keep=1;anim&&anim.push(t=>fan.rotation.z=t*1.4);return g};
E.wheel=(p,x,y,z,ry,r,anim)=>{const g=grp(p,x,y,z,ry),wh=grp(g);wh.userData.keep=1;for(let i=0;i<12;i++){const a=i/12*PI*2;ad(wh,bx(.9,.14,1.6,'plank:#5a4430'),Math.cos(a)*r,Math.sin(a)*r,0,0,0,a+PI/2);ad(wh,bx(r*2,.12,.12,'plank:#3a2a1e'),0,0,-.7,0,0,a)}[-.8,.8].forEach(z=>ad(wh,ms(new T.TorusGeometry(r-.2,.08,4,16),'plank:#3a2a1e'),0,0,z));ad(wh,cy(.25,.25,2,8,'col:#3a3a3e'),0,0,0,PI/2,0,0);anim&&anim.push(t=>wh.rotation.z=-t*.6);return g};

/* ---------- people and animals (low-poly, flat colours) ---------- */
const COATS=['#4a3a2c','#2e3440','#5a2a24','#3a4a36','#6a5a44','#2a2a2a','#7a6a52','#3e4a5a'],SKIN=['#c89a7a','#a8785a','#8a5a40','#d8b090','#6a4630'],HATS=['#2a2420','#5a4a36','#1e1e22','#7a6448','#3a3028'];
E.person=(p,x,y,z,ry,o={})=>{const g=grp(p,x,y,z,ry),pk=a=>a[Math.floor(R()*a.length)],coat=o.coat||pk(COATS),skin=o.skin||pk(SKIN),hat=o.hat||pk(HATS),pants=o.pants||pk(['#3a3430','#4a4038','#2a2a30','#5a4a3a']),s=o.s||rr(.92,1.05);g.scale.setScalar(s);
 [-1,1].forEach(v=>{ad(g,bx(.19,.86,.22,'col:'+pants),v*.12,.43,0);ad(g,bx(.21,.12,.3,'col:#1e1810'),v*.12,.06,.04)});
 if(o.dress){ad(g,ms(new T.CylinderGeometry(.22,.42,.95,6),'flat:'+coat),0,.6,0)}
 ad(g,bx(.5,.62,.3,'col:'+coat),0,1.16,0);if(o.long!==false&&R()<.5)ad(g,bx(.52,.4,.32,'col:'+coat),0,.8,0);
 [-1,1].forEach(v=>{const a=grp(g,v*.31,1.42,0);a.rotation.x=o.wave&&v>0?-2.4:rr(-.25,.25);a.rotation.z=v*.08;ad(a,bx(.14,.6,.16,'col:'+coat),0,-.28,0);ad(a,bx(.12,.12,.12,'col:'+skin),0,-.62,0)});
 ad(g,bx(.12,.1,.12,'col:'+skin),0,1.5,0);ad(g,bx(.26,.28,.26,'col:'+skin),0,1.68,0);ad(g,bx(.27,.06,.06,'col:#1e1810'),0,1.7,.13);
 if(!o.nohat){ad(g,cy(.3,.3,.04,8,'col:'+hat),0,1.83,0);ad(g,bx(.22,.17,.22,'col:'+hat),0,1.92,0)}else ad(g,bx(.29,.12,.29,'col:'+(o.hair||'#2a1e14')),0,1.84,-.02);
 if(o.rifle)ad(g,bx(.05,.05,1.1,'col:#3a2a1e'),.3,1.1,.1,1.1,0,0);if(o.lamp)E.lantern(g,.34,.85,.12);return g};
E.horse=(p,x,y,z,ry,o={})=>{let rt=p;while(rt.parent)rt=rt.parent;(rt.userData.obst||(rt.userData.obst=[])).push([x,y,z]);const g=grp(p,x,y,z,ry),c=o.c||['#5a3a24','#3a2a1e','#8a6a4a','#2a2420','#c8b8a0','#6a4a34'][Math.floor(R()*6)],m='flat:'+c,dk='flat:#1e1610',s=o.s||1;g.scale.setScalar(s);
 ad(g,bx(.62,.72,1.6,m),0,1.32,0);ad(g,bx(.58,.6,.5,m),0,1.28,.7);[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([a,b])=>{ad(g,bx(.16,.95,.18,m),a*.21,.5,b*.62);ad(g,bx(.17,.12,.2,dk),a*.21,.06,b*.62)});
 const n=grp(g,0,1.55,.85);n.rotation.x=o.graze?1.6:.65;ad(n,bx(.3,.85,.36,m),0,.38,0);ad(n,bx(.08,.7,.1,dk),0,.4,-.18);const h=grp(n,0,.85,.06);h.rotation.x=o.graze?.1:-1.1;ad(h,bx(.26,.3,.62,m),0,0,.22);ad(h,bx(.06,.14,.06,m),-.08,.2,-.02);ad(h,bx(.06,.14,.06,m),.08,.2,-.02);
 ad(g,bx(.12,.75,.12,dk),0,1.25,-.85,-.35,0,0);if(o.saddle){ad(g,bx(.66,.14,.6,'col:#4a2a1a'),0,1.72,.1);ad(g,bx(.7,.3,.08,'col:#6a2a20'),0,1.5,.1)}return g};

/* ---------- instanced vegetation and rocks ---------- */
const parts={};
const flat=c=>ph({color:c,flatShading:true});
E.trees=(root,kind,list,H,o={})=>{if(!list.length)return;if(!root.userData.trees)root.userData.trees=[];if(['cypress','pine','cottonwood','dead','saguaro','joshua'].includes(kind))list.forEach(t=>root.userData.trees.push([kind,t.x,t.z,t.s||1]));const P=[];const add2=(geo,mat,mtx)=>P.push({geo,mat,mtx:mtx||new T.Matrix4()});const M4=(x,y,z,sx=1,sy=1,sz=1,ry=0,rx=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,0)),new T.Vector3(sx,sy,sz));
 const c=o.c||{};
 if(kind==='cypress'){add2(new T.CylinderGeometry(.28,1.1,10,7),ph({map:E.tex('bark','#5a4a3a')}),M4(0,5,0));add2(new T.CylinderGeometry(1.4,1.6,.8,6),ph({map:E.tex('bark','#4a3a2a')}),M4(0,.2,0));[[0,8.6,0,3.8,1.1],[1.2,10.2,.6,3,1],[-.8,11.4,-.5,2.4,.9],[.4,12.4,.2,1.6,.8]].forEach(([x,y,z,r,h])=>add2(new T.CylinderGeometry(r*.8,r,h,7),flat(c.leaf||'#3d4a26'),M4(x,y,z)));const mg=new T.PlaneGeometry(3.4,4.4);[0,PI/2,PI/4].forEach(a=>add2(mg,E.m('moss:'+(c.moss||'#8a937a')),M4(rr(-.5,.5),6.2,0,1,1,1,a)))}
 else if(kind==='pine'){add2(new T.CylinderGeometry(.18,.32,4,6),ph({map:E.tex('bark','#4a3424')}),M4(0,2,0));[[3.4,4,3],[2.8,3.6,5.2],[2.1,3.2,7.2],[1.3,2.8,9]].forEach(([r,h,y])=>{add2(new T.ConeGeometry(r,h,7),flat(c.leaf||'#2c4030'),M4(0,y,0));if(o.snow)add2(new T.ConeGeometry(r*.8,h*.45,7),flat('#e8eef8'),M4(0,y+h*.32,0))})}
 else if(kind==='cottonwood'){add2(new T.CylinderGeometry(.3,.55,5,7),ph({map:E.tex('bark','#6a5a48')}),M4(0,2.5,0));[[0,6.5,0,3.2],[1.8,5.6,.8,2.4],[-1.6,5.8,-.6,2.5],[.4,7.8,-.4,2.2]].forEach(([x,y,z,r])=>add2(new T.IcosahedronGeometry(r,0),flat(c.leaf||'#7a8a3a'),M4(x,y,z,1,.8,1)))}
 else if(kind==='dead'){add2(new T.CylinderGeometry(.14,.4,7,6),ph({map:E.tex('bark','#5a5048')}),M4(0,3.5,0));[[.8,5,0,.9],[-.7,4,.3,-.8],[.2,6,-.6,.6]].forEach(([x,y,z,a])=>add2(new T.CylinderGeometry(.05,.12,2.6,5),ph({map:E.tex('bark','#5a5048')}),M4(x,y,z,1,1,1,0,0).multiply(new T.Matrix4().makeRotationZ(a))))}
 else if(kind==='saguaro'){const m=flat('#4e6a3a');add2(new T.CylinderGeometry(.42,.48,6,8),m,M4(0,3,0));add2(new T.SphereGeometry(.42,8,4,0,PI*2,0,PI/2),m,M4(0,6,0));[[-1,1],[1,-1]].forEach(([v,k],i)=>{add2(new T.CylinderGeometry(.3,.3,1.2,8),m,M4(v*.75,2.6+i*.8,0).multiply(new T.Matrix4().makeRotationZ(PI/2)));add2(new T.CylinderGeometry(.3,.3,2,8),m,M4(v*1.3,3.6+i*.8,0));add2(new T.SphereGeometry(.3,8,4,0,PI*2,0,PI/2),m,M4(v*1.3,4.6+i*.8,0))})}
 else if(kind==='joshua'){const b=ph({map:E.tex('bark','#7a6a50')});add2(new T.CylinderGeometry(.22,.35,3,6),b,M4(0,1.5,0));[[.9,3.6,.5,-.6],[-.8,3.4,-.3,.7],[.1,4,-.9,.1]].forEach(([x,y,z,a])=>{add2(new T.CylinderGeometry(.14,.2,2.2,6),b,M4(x/2,y-.6,z/2).multiply(new T.Matrix4().makeRotationZ(a)));add2(new T.IcosahedronGeometry(.6,0),flat('#5a6a34'),M4(x,y+.3,z))})}
 else if(kind==='reed'){const g2=new T.PlaneGeometry(1.6,2.2);[0,PI/2].forEach(a=>add2(g2,E.m('reed:'+(c.leaf||'#7a7a3a')),M4(0,1.1,0,1,1,1,a)))}
 else if(kind==='lily'){add2(new T.CylinderGeometry(.6,.6,.04,7),flat('#4a6a2a'),M4(0,0,0))}
 else if(kind==='rock'){add2(new T.DodecahedronGeometry(1,0),flat(c.leaf||'#6e665c'),M4(0,0,0))}
 else if(kind==='shrub'){add2(new T.IcosahedronGeometry(.8,0),flat(c.leaf||'#6a6a3a'),M4(0,.4,0,1,.7,1))}
 else if(kind==='stump'){add2(new T.CylinderGeometry(.35,.45,.7,7),ph({map:E.tex('bark','#5a4a3a')}),M4(0,.35,0))}
 P.forEach(pt=>{const im=new T.InstancedMesh(pt.geo,pt.mat,list.length),m=new T.Matrix4();list.forEach((t,i)=>{const y=(t.y!==undefined?t.y:H(t.x,t.z))-(o.sink??.15),s=t.s||1;m.compose(new T.Vector3(t.x,y,t.z),new T.Quaternion().setFromEuler(new T.Euler(t.rx||0,t.ry??R()*6.28,t.rz||0)),new T.Vector3(s*(t.sx||1),s*(t.sy||1),s*(t.sz||1)));m.multiply(pt.mtx);im.setMatrixAt(i,m)});im.castShadow=!o.noShadow&&!pt.mat.alphaTest;im.receiveShadow=true;im.userData.keep=1;root.add(im)})};
/* scatter n points in a region where ok(x,z) is true */
E.scatter=(n,x0,x1,z0,z1,ok,s0=.8,s1=1.3,tries=20)=>{const out=[];for(let i=0;i<n*tries&&out.length<n;i++){const x=rr(x0,x1),z=rr(z0,z1);if(!ok||ok(x,z))out.push({x,z,s:rr(s0,s1)})}return out};

/* ---------- sky, ranges, clouds, sprites ---------- */
E.sky=(root)=>{const sg=new T.SphereGeometry(600,20,14),c=new Float32Array(sg.attributes.position.count*3);sg.setAttribute('color',new T.BufferAttribute(c,3));const m=new T.Mesh(sg,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));m.renderOrder=-3;m.userData.keep=1;root.add(m);const disk=new T.Mesh(new T.CircleGeometry(18,16),new T.MeshBasicMaterial({color:0xffffff,fog:false,depthWrite:false}));disk.renderOrder=-2;disk.userData.keep=1;root.add(disk);
 const st=[];for(let i=0;i<500;i++){const a=R()*PI*2,e=Math.asin(.06+R()*.94);st.push(Math.cos(a)*Math.cos(e)*560,Math.sin(e)*560,Math.sin(a)*Math.cos(e)*560)}const sgeo=new T.BufferGeometry();sgeo.setAttribute('position',new T.Float32BufferAttribute(st,3));const stars=new T.Points(sgeo,new T.PointsMaterial({color:0xd6deff,size:1,sizeAttenuation:false,fog:false,depthWrite:false}));stars.renderOrder=-2;root.add(stars);
 return{dome:m,disk,stars,paint(top,hor,low){const a=new T.Color(top),b=new T.Color(hor),l=new T.Color(low),cc=new T.Color(),p=sg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/600;if(y>=0)cc.copy(b).lerp(a,Math.pow(clamp(y*2.4,0,1),.6));else cc.copy(b).lerp(l,clamp(-y*6,0,1));c[i*3]=cc.r;c[i*3+1]=cc.g;c[i*3+2]=cc.b}sg.attributes.color.needsUpdate=true}}};
E.range=(root,o)=>{const m=new T.MeshBasicMaterial({color:o.c,fog:false});m.userData.range=o.k;for(let i=0;i<o.n;i++){const a=i/o.n*PI*2+R()*.25+(o.a0||0),r=o.r+R()*o.rv,h=rr(o.h0,o.h1);let geo;if(o.kind==='mesa'){geo=new T.CylinderGeometry(rr(20,45),rr(35,70),h,7);}else if(o.kind==='hill'){geo=new T.SphereGeometry(rr(40,80),8,5,0,PI*2,0,PI/2);geo.scale(1,h/60,1)}else geo=new T.ConeGeometry(rr(30,70),h,6);const msh=new T.Mesh(geo,m);msh.position.set((o.cx||0)+Math.cos(a)*r,o.kind==='mesa'?h/2-6:o.kind==='hill'?-4:h/2-6,(o.cz||0)+Math.sin(a)*r);msh.rotation.y=R()*6;msh.userData.keep=1;root.add(msh)}return m};
E.clouds=(root,n,o)=>{const out=[];for(let i=0;i<n;i++){const m=new T.SpriteMaterial({map:E.tex('cloud','#ffffff'),color:o.c||0xffffff,fog:false,transparent:true,alphaTest:.5,depthWrite:false});const s=new T.Sprite(m);const a=R()*PI*2,r=rr(220,420);s.position.set(Math.cos(a)*r,rr(o.y0||90,o.y1||170),Math.sin(a)*r);const k=rr(50,110);s.scale.set(k,k*.38,1);s.renderOrder=-1;root.add(s);out.push(s)}return out};
/* rising puffs (smoke, steam, mist) */
E.puffs=(root,pos,o,list)=>{const ms2=[];for(let i=0;i<(o.n||6);i++){const m=new T.SpriteMaterial({map:E.tex('puff'),color:o.c||0xbfb8b0,transparent:true,opacity:0,depthWrite:false,fog:true});const s=new T.Sprite(m);root.add(s);ms2.push(s)}list.push({pos,ms:ms2,o,ph:R()*10})};
E.wisps=(root,pts,c,list)=>{pts.forEach(p=>{const m=new T.SpriteMaterial({map:E.tex('puff'),color:c,transparent:true,opacity:.9,depthWrite:false,fog:false});const s=new T.Sprite(m);s.scale.set(.5,.5,1);root.add(s);list.push({p,s,ph:R()*10})})};

/* ---------- pixel renderer ---------- */
E.view=(canvas)=>{const r=new T.WebGLRenderer({canvas,antialias:false});r.setPixelRatio(1);r.shadowMap.enabled=true;r.shadowMap.type=T.BasicShadowMap;r.shadowMap.autoUpdate=false;
 const rt=new T.WebGLRenderTarget(384,216,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
 const post=new T.ShaderMaterial({uniforms:{t:{value:rt.texture},lv:{value:8},dz:{value:.55},lift:{value:new T.Vector3(0,0,0)},sat:{value:1}},depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 u;uniform sampler2D t;uniform float lv,dz,sat;uniform vec3 lift;float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}float b4(vec2 a){return b2(.5*a)*.25+b2(a);}void main(){vec3 c=texture2D(t,u).rgb;float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat)+lift*(1.-c);float d=(b4(gl_FragCoord.xy)-.5)*dz;c=floor(c*lv+d+.5)/lv;vec2 v=u-.5;c*=1.-dot(v,v)*.55;gl_FragColor=vec4(c,1.);}'});
 const q=new T.Mesh(new T.PlaneGeometry(2,2),post);q.frustumCulled=false;const ps=new T.Scene();ps.add(q);const pc=new T.OrthographicCamera(-1,1,1,-1,0,1);
 return{r,rt,post,size(w){const h=Math.round(w*9/16);r.setSize(w,h,false);rt.setSize(w,h)},draw(scene,cam){r.setRenderTarget(rt);r.render(scene,cam);r.setRenderTarget(null);r.render(ps,pc)}}};

/* ---------- plan relief ---------- */
E.relief=(H,C,o)=>{const N=o.res,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),img=g.createImageData(N,N),st=o.size/N,ci=o.ci||2,L=[-.55,.7,-.45],ll=Math.hypot(...L);const hs=new Float32Array((N+2)*(N+2));for(let j=-1;j<=N;j++)for(let i=-1;i<=N;i++)hs[(j+1)*(N+2)+i+1]=H(o.x0+(i+.5)*st,o.z0+(j+.5)*st);const at=(i,j)=>hs[(j+1)*(N+2)+i+1];
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const h=at(i,j),x=o.x0+(i+.5)*st,z=o.z0+(j+.5)*st,dx=(at(i+1,j)-at(i-1,j))/(2*st),dz=(at(i,j+1)-at(i,j-1))/(2*st),n=[-dx,1,-dz],nl=Math.hypot(...n);const sh2=.42+.75*Math.max(0,(n[0]*L[0]+n[1]*L[1]+n[2]*L[2])/(nl*ll));let col=C(x,h,z,1/nl);let r=col[0]*sh2,gg=col[1]*sh2,b=col[2]*sh2;if(o.wl!==undefined&&o.W(x,z)>h){const k=clamp((o.W(x,z)-h)/1.5,.35,.85);r=lerp(r,o.wc[0],k);gg=lerp(gg,o.wc[1],k);b=lerp(b,o.wc[2],k)}if(Math.floor(h/ci)!==Math.floor(at(i+1,j)/ci)||Math.floor(h/ci)!==Math.floor(at(i,j+1)/ci)){r*=.62;gg*=.62;b*=.62}const k=(j*N+i)*4;img.data[k]=clamp(r*255,0,255);img.data[k+1]=clamp(gg*255,0,255);img.data[k+2]=clamp(b*255,0,255);img.data[k+3]=255}g.putImageData(img,0,0);return c.toDataURL()};
})();
