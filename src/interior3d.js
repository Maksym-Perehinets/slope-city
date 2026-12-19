/* Furnished 3D interiors for WWE houses. A room list comes from interiors.js:
   floors -> rows (front row first) -> rooms [name, width share, contents text, beds].
   Every piece is built from small boxes and cylinders, then baked with the town. */
(function(){
const T=THREE,E=WWE,PI=Math.PI,R=E.R,rr=E.rr,ad=E.add,bx=E.bx,cy=E.cyl,pl=E.pl,grp=E.grp;
const TW=.25,PT=.12;let CUR=null;
const W1='plank:#7a5636',W2='plank:#4a3222',W3='plank:#9a7448',IR='col:#2a2a2e',BR='col:#8a6a2a',GL='glow:#ffb347',FIRE='glow:#ff7a28';
const Q=['flat:#8a3a30','flat:#3a5a7a','flat:#6a7a3a','flat:#a87a3a','flat:#5a3a6a','flat:#b8a888','flat:#7a2a2a','flat:#2e4a5a'];
const GOODS=['flat:#a8603a','flat:#c8b07a','flat:#5a7a8a','flat:#8a3a2a','flat:#d8d0b8','flat:#6a8a4a','flat:#3a3a5a','flat:#b88a3a'];
const BOT=['flat:#2a5a3a','flat:#6a3a1a','flat:#3a2a1a','flat:#8a7a3a','flat:#c8c0a8'];
const pick=a=>a[Math.floor(R()*a.length)];
const G=()=>new T.Group();
const legs=(g,w,d,h,m,t=.07)=>[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>ad(g,bx(t,h,t,m),a*(w/2-t/2),h/2,b*(d/2-t/2)));
/* ---------- furniture: built at origin, back against z=0, facing +z, centred on x ---------- */
const F={};
F.bed=(dbl)=>{const g=G(),w=dbl?1.5:.95,L=2;ad(g,bx(w+.1,1,.08,W2),0,.5,.04);ad(g,bx(w+.1,.12,.06,W1),0,1.02,.05);legs(g,w,L,.32,W2,.09);ad(g,bx(w,.12,L-.1,W2),0,.36,L/2);ad(g,bx(w-.06,.16,L-.18,'col:#e6ddc8'),0,.5,L/2);ad(g,bx(w+.02,.1,L*.64,pick(Q)),0,.6,L-.32*L-.08);ad(g,bx(w+.04,.34,.06,pick(Q)),0,.42,L-.07);ad(g,bx(dbl?.55:.6,.12,.36,'col:#f2ecdc'),dbl?-.36:0,.64,.3);if(dbl)ad(g,bx(.55,.12,.36,'col:#f2ecdc'),.36,.64,.3);ad(g,bx(w+.1,.62,.06,W2),0,.31,L);g.userData.w=w+.1;g.userData.dep=L;return g};
F.bunk=()=>{const g=G(),w=.95,L=2;[[-1,0],[1,0],[-1,1],[1,1]].forEach(([a,b])=>ad(g,bx(.09,1.9,.09,W2),a*(w/2),.95,b*L+(b?-.05:.05)));[.35,1.35].forEach(y=>{ad(g,bx(w,.1,L,W2),0,y,L/2);ad(g,bx(w-.06,.14,L-.14,'col:#e0d6c0'),0,y+.12,L/2);ad(g,bx(w,.08,L*.6,pick(Q)),0,y+.22,L*.66);ad(g,bx(.55,.1,.32,'col:#f2ecdc'),0,y+.24,.3)});for(let y=.55;y<1.5;y+=.3)ad(g,bx(.06,.05,.4,W1),w/2+.02,y,L-.3);g.userData.w=w+.1;g.userData.dep=L;return g};
F.chest=()=>{const g=G();ad(g,bx(.9,.5,.5,W2),0,.25,.25);ad(g,bx(.92,.06,.52,W1),0,.52,.25);ad(g,bx(.12,.12,.03,BR),0,.38,.51);[-.3,.3].forEach(x=>ad(g,bx(.05,.5,.52,IR),x,.25,.25));g.userData.w=.9;g.userData.dep=.5;return g};
F.wash=()=>{const g=G();legs(g,.7,.45,.8,W1);ad(g,bx(.72,.05,.47,W1),0,.8,.23);ad(g,cy(.2,.14,.12,10,'col:#e8e4dc'),0,.88,.25);ad(g,cy(.07,.09,.3,8,'col:#c8d0d8'),.22,.98,.15);ad(g,pl(.5,.6,'col:#8a9aa6'),0,1.45,.01);ad(g,bx(.56,.66,.02,W2),0,1.45,0);ad(g,bx(.06,.06,.3,W1),.32,1.1,.02);g.userData.w=.72;g.userData.dep=.47;return g};
F.stove=(ch=2.6)=>{const g=G();legs(g,.7,.6,.25,IR,.06);ad(g,bx(.7,.55,.6,IR),0,.52,.4);ad(g,bx(.76,.05,.66,'col:#1a1a1c'),0,.82,.4);ad(g,pl(.26,.18,FIRE),0,.5,.71);ad(g,cy(.08,.08,ch-.85,8,IR),0,.85+(ch-.85)/2,.25);ad(g,cy(.12,.14,.18,8,'col:#5a5a60'),.18,.93,.48);ad(g,bx(.9,.02,.8,'col:#3a3a3e'),0,.01,.5);g.userData.w=.8;g.userData.dep=.8;return g};
F.hearth=(ch=2.6)=>{const g=G();ad(g,bx(1.7,1.3,.7,'rubble:#7a7268'),0,.65,.35);ad(g,pl(.9,.7,'black'),0,.4,.705);ad(g,pl(.6,.25,FIRE),0,.18,.71);ad(g,E.mesh(new T.ConeGeometry(.18,.35,5),FIRE),0,.25,.55);ad(g,bx(1.9,.1,.35,W2),0,1.35,.45);ad(g,bx(1.1,ch-1.3,.55,'rubble:#7a7268'),0,1.3+(ch-1.3)/2,.28);ad(g,bx(1.7,.08,.5,'rubble:#5a544c'),0,.04,.8);ad(g,cy(.15,.12,.22,8,IR),.45,.35,.5);[[-.5,'col:#c8b07a'],[0,'col:#5a7a8a'],[.5,'col:#a8603a']].forEach(([x,c])=>ad(g,cy(.06,.06,.18,6,c),x,1.49,.45));ad(g,bx(.2,.5,.2,'flat:#5a4a3a'),-.95,.25,.6);g.userData.w=1.9;g.userData.dep=.9;return g};
F.shelf=(len=1.6,h=1.9,goods=1)=>{const g=G();[-1,1].forEach(v=>ad(g,bx(.05,h,.35,W2),v*len/2,h/2,.18));ad(g,bx(len,h,.03,W2),0,h/2,.015);for(let y=.1;y<h;y+=h/4.2){ad(g,bx(len,.04,.35,W1),0,y,.18);if(goods)for(let x=-len/2+.12;x<len/2-.1;x+=.16+R()*.12){if(R()<.18)continue;const t=R();if(t<.45)ad(g,bx(.12,.14+R()*.16,.18,pick(GOODS)),x,y+.12,.18);else if(t<.8)ad(g,cy(.05,.05,.18+R()*.1,6,pick(GOODS)),x,y+.12,.18);else ad(g,cy(.07,.07,.12,8,'col:#d8d0b8'),x,y+.08,.18)}}g.userData.w=len;g.userData.dep=.35;return g};
F.bottles=(len=2.4)=>{const g=G();ad(g,bx(len,2.2,.03,W2),0,1.1,.015);ad(g,pl(len*.6,.9,'col:#7a8a96'),0,1.55,.04);ad(g,bx(len*.6+.12,1.02,.03,W1),0,1.55,.025);[.95,1.15].forEach((y,i)=>{});[.9,2.15].forEach(y=>{ad(g,bx(len,.05,.32,W1),0,y,.16);for(let x=-len/2+.1;x<len/2-.05;x+=.13)ad(g,cy(.04,.045,.26,6,pick(BOT)),x,y+.15,.16)});ad(g,bx(len,.9,.45,W2),0,.45,.23);g.userData.w=len;g.userData.dep=.45;return g};
F.counter=(len=2.6,bar)=>{const g=G();ad(g,bx(len,1,.62,W2),0,.5,.31);ad(g,bx(len+.1,.06,.72,bar?'plank:#5a2a1a':W3),0,1.03,.33);for(let x=-len/2+.4;x<len/2;x+=.7)ad(g,bx(.06,.8,.02,W1),x,.5,.63);if(bar){ad(g,cy(.03,.03,len,6,BR),0,.18,.75,0,0,PI/2);for(let x=-len/2+.5;x<len/2;x+=1.1){ad(g,cy(.05,.05,.14,8,pick(BOT)),x,1.13,.4);}ad(g,cy(.14,.1,.2,8,BR),len/2-.3,.1,.85)}g.userData.w=len;g.userData.dep=.72;return g};
F.desk=(lamp=1)=>{const g=G();ad(g,bx(1.4,.06,.7,W1),0,.78,.38);[-1,1].forEach(v=>ad(g,bx(.4,.75,.66,W2),v*.48,.38,.38));ad(g,bx(.6,.06,.04,W1),-.48,.55,.71);ad(g,pl(.3,.22,'col:#e8e0c8'),-.1,.815,.4,-PI/2,0,.2);ad(g,pl(.22,.3,'col:#d8ccb0'),.2,.816,.45,-PI/2,0,-.1);if(lamp){ad(g,cy(.07,.1,.25,8,BR),.5,.94,.25);ad(g,bx(.12,.16,.12,GL),.5,1.12,.25)}ad(g,cy(.04,.04,.12,6,'col:#1a1a2a'),.3,.87,.2);const c=F.chair();c.position.set(0,0,1.25);c.rotation.y=PI;g.add(c);g.userData.w=1.4;g.userData.dep=1.4;return g};
F.chair=()=>{const g=G();legs(g,.42,.42,.45,W2,.05);ad(g,bx(.44,.05,.44,W1),0,.47,0);ad(g,bx(.44,.5,.05,W1),0,.75,-.2);ad(g,bx(.38,.06,.03,W2),0,.9,-.2);return g};
F.table=(w=1.2,d=.8,chairs=4,round)=>{const g=G();if(round){ad(g,cy(w/2,w/2,.05,12,W1),0,.76,0);ad(g,cy(.08,.12,.74,8,W2),0,.37,0);ad(g,cy(.3,.3,.04,8,W2),0,.02,0)}else{ad(g,bx(w,.06,d,W1),0,.76,0);legs(g,w-.06,d-.06,.73,W2,.07)}const r=round?w/2+.38:0;for(let i=0;i<chairs;i++){const c=F.chair();if(round){const a=i/chairs*PI*2;c.position.set(Math.sin(a)*r,0,Math.cos(a)*r);c.rotation.y=a+PI}else{const side=i%2?1:-1,k=Math.floor(i/2),n=Math.ceil(chairs/2);c.position.set(-w/2+(k+.5)*w/n,0,side*(d/2+.32));c.rotation.y=side>0?PI:0}g.add(c)}return g};
F.benchT=(L=3)=>{const g=G();ad(g,bx(L,.07,.9,W1),0,.76,0);[-L/2+.25,L/2-.25].forEach(x=>{ad(g,bx(.08,.72,.7,W2),x,.37,0)});[-.72,.72].forEach(z=>{ad(g,bx(L-.2,.06,.3,W2),0,.45,z);[-L/2+.35,L/2-.35].forEach(x=>ad(g,bx(.06,.44,.24,W2),x,.22,z))});for(let x=-L/2+.4;x<L/2;x+=.8){ad(g,cy(.13,.11,.03,10,'col:#c8c0a8'),x,.8,-.25);ad(g,cy(.05,.04,.12,6,'col:#8a7a5a'),x+.2,.85,.25)}return g};
F.rug=(w,d,c)=>{const g=G();ad(g,bx(w,.02,d,c||pick(Q)),0,.01,0);ad(g,bx(w-.3,.022,d-.3,pick(Q)),0,.012,0);ad(g,bx(w-.6,.024,d-.6,c||pick(Q)),0,.013,0);return g};
F.picture=(w=.6,h=.45)=>{const g=G();ad(g,bx(w+.08,h+.08,.04,W2),0,0,.02);ad(g,pl(w,h,pick(['flat:#5a6a7a','flat:#7a6a4a','flat:#4a5a3a','flat:#8a7a6a'])),0,0,.045);ad(g,pl(w*.6,h*.4,pick(['flat:#c8b88a','flat:#3a4a2a','flat:#e8dcc0'])),0,-h*.1,.047);return g};
F.antlers=()=>{const g=G();ad(g,bx(.3,.4,.04,W2),0,0,.02);ad(g,bx(.18,.22,.3,'flat:#6a5440'),0,-.02,.18);[-1,1].forEach(v=>{ad(g,cy(.03,.04,.6,4,'flat:#e0d6c0'),v*.22,.25,.12,0,0,-v*.7);ad(g,cy(.02,.03,.3,4,'flat:#e0d6c0'),v*.38,.45,.12,0,0,v*.3);ad(g,cy(.02,.03,.28,4,'flat:#e0d6c0'),v*.15,.5,.12,0,0,-v*.2)});return g};
F.rifles=()=>{const g=G();ad(g,bx(1.2,.12,.08,W2),0,1.2,.04);ad(g,bx(1.2,.12,.08,W2),0,.45,.04);for(let i=0;i<3;i++){ad(g,bx(.06,1.1,.05,'col:#3a2a1e'),-.4+i*.4,.9,.1);ad(g,bx(.04,.7,.04,'col:#2a2a2e'),-.4+i*.4,1.35,.1)}return g};
F.hooks=(n=4)=>{const g=G();ad(g,bx(n*.4+.2,.1,.04,W2),0,1.75,.02);for(let i=0;i<n;i++){const x=-n*.2+.3+i*.4;if(R()<.75){ad(g,bx(.34,.9,.12,pick(Q)),x,1.25,.1);ad(g,bx(.36,.12,.14,pick(Q)),x,1.7,.1)}else ad(g,cy(.17,.17,.05,10,'col:#2a2420'),x,1.68,.12,PI/2,0,0)}ad(g,bx(.3,.2,.4,'col:#2a1e14'),-n*.2+.4,.1,.25);ad(g,bx(.3,.2,.4,'col:#2a1e14'),-n*.2+.75,.1,.25);return g};
F.snowshoes=()=>{const g=G();[-.25,.25].forEach(x=>{const m=cy(.22,.22,.03,10,W3);m.scale.set(1,1,2.1);ad(g,m,x,0,.04,PI/2,0,0)});ad(g,bx(.08,1.8,.05,W3),.6,-.1,.04,0,0,.08);ad(g,bx(.08,1.8,.05,W3),.72,-.1,.04,0,0,.08);return g};
F.clock=()=>{const g=G();ad(g,bx(.4,1.9,.28,W2),0,.95,.14);ad(g,cy(.15,.15,.02,12,'col:#efe8d8'),0,1.6,.29,PI/2,0,0);ad(g,pl(.2,.5,'col:#a88a3a'),0,.9,.285);return g};
F.piano=()=>{const g=G();ad(g,bx(1.5,1.25,.6,'plank:#2a1a12'),0,.62,.3);ad(g,bx(1.3,.05,.25,'col:#efe8d8'),0,.78,.72);ad(g,bx(1.3,.12,.3,'plank:#2a1a12'),0,.72,.7);for(let i=0;i<9;i++)ad(g,bx(.04,.03,.12,'col:#1a1a1a'),-.6+i*.15,.815,.68);ad(g,bx(.6,.05,.32,W2),0,.48,1.2);[[-.25,1.08],[.25,1.08],[-.25,1.32],[.25,1.32]].forEach(([x,z])=>ad(g,bx(.05,.46,.05,W2),x,.23,z));ad(g,cy(.05,.06,.22,8,GL),.6,1.36,.3);return g};
F.cardTable=()=>{const g=F.table(1.1,0,5,true);ad(g,cy(.5,.5,.01,12,'flat:#2a5a3a'),0,.79,0);for(let i=0;i<6;i++)ad(g,cy(.03,.03,.02+R()*.06,8,pick(['flat:#c83a2a','flat:#e8e0d0','flat:#2a4a8a'])),rr(-.3,.3),.82,rr(-.3,.3));ad(g,bx(.25,.01,.35,'col:#e8e0d0'),.1,.8,.1);return g};
F.barrel=()=>{const g=G();ad(g,cy(.34,.34,.88,10,'plank:#6a4a30'),0,.44,0);[.16,.72].forEach(y=>ad(g,cy(.36,.36,.05,10,IR),0,y,0));return g};
F.crate=(s=.7)=>{const g=G();ad(g,bx(s,s,s,'plank:#8a6a42'),0,s/2,0);ad(g,bx(s+.03,.1,s+.03,W2),0,s-.06,0);return g};
F.sack=()=>{const g=G();const m=E.mesh(new T.IcosahedronGeometry(.3,0),'flat:#c8b48a');m.scale.set(1,1.2,.8);ad(g,m,0,.32,0);return g};
F.pile=(g,x,z,n=4)=>{for(let i=0;i<n;i++){const t=R(),p=t<.4?F.crate(rr(.5,.8)):t<.7?F.barrel():F.sack();p.position.set(x+rr(-.5,.5),0,z+rr(-.5,.5));p.rotation.y=R()*6;g.add(p)}};
F.pew=(L=2.4)=>{const g=G();ad(g,bx(L,.06,.42,W1),0,.45,.25);ad(g,bx(L,.55,.05,W1),0,.75,.03);[-L/2+.05,L/2-.05].forEach(x=>ad(g,bx(.06,.95,.5,W2),x,.47,.22));return g};
F.altar=()=>{const g=G();ad(g,bx(.6,.25,2.4,W2),0,.12,.6);ad(g,bx(1.8,1,.7,W1),0,.5,.35);ad(g,bx(1.9,.02,.74,'col:#efe8d8'),0,1.01,.36);ad(g,bx(1.92,.5,.02,'col:#efe8d8'),0,.76,.73);ad(g,bx(.5,.3,.02,'flat:#8a2a2a'),0,.7,.745);[-.6,.6].forEach(x=>{ad(g,cy(.05,.06,.3,6,BR),x,1.16,.3);ad(g,cy(.03,.03,.14,6,'col:#f2ecdc'),x,1.38,.3);ad(g,bx(.04,.07,.04,GL),x,1.48,.3)});ad(g,bx(.08,.9,.06,BR),0,2,.04);ad(g,bx(.5,.08,.06,BR),0,2.2,.04);return g};
F.organ=()=>{const g=G();ad(g,bx(1.3,1.1,.6,'plank:#3a2418'),0,.55,.3);ad(g,bx(1.1,.05,.25,'col:#efe8d8'),0,.92,.66);for(let i=0;i<9;i++){const h=.6+Math.sin(i/8*PI)*.6;ad(g,cy(.04,.04,h,6,BR),-.5+i*.125,1.1+h/2,.15)}return g};
F.anvil=()=>{const g=G();ad(g,cy(.3,.35,.55,8,'bark:#5a4a3a'),0,.27,0);ad(g,bx(.6,.18,.22,'col:#3a3a40'),0,.64,0);ad(g,bx(.3,.14,.16,'col:#3a3a40'),0,.5,0);const h=E.mesh(new T.ConeGeometry(.1,.3,4),'col:#3a3a40');ad(g,h,.42,.64,0,0,0,-PI/2);return g};
F.forge=(ch=3)=>{const g=G();ad(g,bx(1.6,.9,1.1,'rubble:#6a6258'),0,.45,.55);ad(g,bx(.9,.04,.6,FIRE),0,.92,.6);for(let i=0;i<6;i++)ad(g,bx(.12,.06,.12,'glow:#ffb040'),rr(-.35,.35),.95,.6+rr(-.2,.2));const hd=E.mesh(new T.ConeGeometry(1,1,4),'col:#2a2a2e');hd.rotation.y=PI/4;hd.scale.set(1.6,.8,1.3);ad(g,hd,0,1.9,.55);ad(g,cy(.15,.15,ch-2.2,8,IR),0,2.2+(ch-2.2)/2,.5);const b=E.prism([[0,0],[.8,.12],[.8,.32],[0,.18]],.5,'flat:#5a3a24');ad(g,b,.9,.95,.6,0,0,0);ad(g,bx(1,.45,.45,'plank:#5a4a3a'),-1.3,.22,.8);ad(g,bx(.9,.02,.36,'col:#2a3a44'),-1.3,.44,.8);ad(g,bx(1.4,.06,.05,W2),0,1.5,.02);for(let i=0;i<5;i++)ad(g,bx(.04,.5,.03,'col:#3a3a40'),-.5+i*.25,1.2,.05);return g};
F.saw=(L=8)=>{const g=G();[-.45,.45].forEach(x=>ad(g,bx(.12,.12,L,IR),x,.06,0));ad(g,bx(1.1,.2,2.2,W2),0,.25,-1);ad(g,cy(.35,.35,3.6,8,'bark:#6a5440'),0,.7,-1,PI/2,0,0);ad(g,cy(.6,.6,.03,16,'col:#9a9aa0'),.75,.85,1.2,0,0,PI/2);ad(g,bx(.4,.8,.8,IR),.95,.4,1.2);ad(g,bx(.06,.06,4,'flat:#3a2a1a'),1.1,1.6,2.8,.35,0,0);[-1.3,1.3].forEach(z=>ad(g,bx(.2,.9,.2,W2),-.9,.45,z));return g};
F.cell=(w,d)=>{const g=G();for(let x=-w/2+.1;x<w/2;x+=.16)ad(g,cy(.02,.02,2.2,5,IR),x,1.1,0);ad(g,bx(w,.08,.08,IR),0,2.2,0);ad(g,bx(w,.08,.08,IR),0,1.1,0);return g};
F.cot=()=>{const g=G();legs(g,.8,1.9,.4,IR,.04);ad(g,bx(.8,.05,1.9,IR),0,.42,.95);ad(g,bx(.74,.08,1.8,'col:#8a8270'),0,.48,.95);ad(g,bx(.76,.06,.9,'flat:#5a5a4a'),0,.54,1.3);g.userData.w=.8;g.userData.dep=1.9;return g};
F.bucket=()=>{const g=G();ad(g,cy(.15,.12,.3,8,'col:#5a5a5a'),0,.15,0);return g};
F.pigeon=()=>{const g=G();ad(g,bx(1.8,1.4,.35,W2),0,1.2,.18);for(let i=0;i<6;i++)for(let j=0;j<4;j++){ad(g,pl(.24,.26,'col:#1e140c'),-.75+i*.3,.75+j*.32,.36);if(R()<.6)ad(g,pl(.18,.1,'col:#e8e0c8'),-.75+i*.3,.68+j*.32,.365)}return g};
F.scale=()=>{const g=G();ad(g,bx(.06,.5,.06,BR),0,.25,0);ad(g,bx(.6,.03,.03,BR),0,.5,0);[-.28,.28].forEach(x=>ad(g,cy(.12,.12,.02,10,BR),x,.32,0));ad(g,bx(.3,.04,.2,BR),0,.02,0);return g};
F.blackboard=(w=2.6)=>{const g=G();ad(g,bx(w+.12,1.12,.04,W2),0,1.55,.02);ad(g,pl(w,1,'col:#1e2a22'),0,1.55,.045);for(let i=0;i<4;i++)ad(g,pl(rr(.4,1.2),.04,'col:#d8d8d0'),rr(-.7,.7),1.75-i*.18,.047);ad(g,bx(w,.05,.1,W2),0,.98,.07);return g};
F.schoolDesk=()=>{const g=G();ad(g,bx(1,.05,.45,W1),0,.68,0,-.08,0,0);[-.45,.45].forEach(x=>ad(g,bx(.05,.66,.4,IR),x,.33,0));ad(g,bx(1,.05,.3,W1),0,.4,.45);ad(g,bx(1,.3,.04,W1),0,.6,.62);ad(g,pl(.2,.14,'col:#2a2a2a'),-.2,.71,0,-PI/2-.08,0,0);return g};
F.barber=()=>{const g=G();ad(g,cy(.2,.28,.4,8,IR),0,.2,0);ad(g,bx(.6,.12,.6,'flat:#7a2a22'),0,.5,0);ad(g,bx(.6,.7,.12,'flat:#7a2a22'),0,.9,-.28,-.15,0,0);[-1,1].forEach(v=>ad(g,bx(.08,.08,.5,'col:#c8c0a8'),v*.3,.7,0));ad(g,bx(.4,.06,.2,IR),0,.25,.4,-.4,0,0);return g};
F.cabinet=()=>{const g=F.shelf(1.2,1.9,0);ad(g,pl(1.1,1.7,'col:#8aa0aa'),0,.95,.36);for(let y=.3;y<1.8;y+=.42)for(let x=-.45;x<.5;x+=.15)ad(g,cy(.04,.04,.16,6,pick(['flat:#e8e0d0','flat:#5a3a1a','flat:#3a6a5a','flat:#8a3a2a'])),x,y+.1,.18);return g};
F.exam=()=>{const g=G();legs(g,.8,1.9,.75,W1);ad(g,bx(.8,.1,1.9,'col:#c8c0b0'),0,.8,0);ad(g,bx(.82,.08,.6,'col:#e8e0d0'),0,.87,-.6);return g};
F.safe=()=>{const g=G();ad(g,bx(.8,1.1,.7,'col:#2a2a30'),0,.55,.35);ad(g,cy(.08,.08,.02,10,BR),0,.7,.71,PI/2,0,0);ad(g,bx(.6,.02,.02,BR),0,.95,.71);return g};
F.furnace=()=>{const g=G();ad(g,bx(.9,1,.8,'brick:#8a4130'),0,.5,.4);ad(g,pl(.3,.22,FIRE),0,.45,.81);ad(g,cy(.1,.1,1.6,8,IR),0,1.8,.3);return g};
F.stall=(L=3,horse=1)=>{const g=G();ad(g,bx(.1,1.5,L,W2),-.9,.75,L/2);ad(g,bx(.1,1.5,L,W2),.9,.75,L/2);ad(g,bx(1.7,.4,.3,W2),0,.6,.2);ad(g,bx(1.4,.25,.25,'flat:#c8b060'),0,.85,.2);const hay=E.mesh(new T.IcosahedronGeometry(.35,0),'flat:#d8c070');hay.scale.set(1.6,.6,1);ad(g,hay,0,.15,L-.4);if(horse){const h=E.horse(g,0,0,1.6,PI,{s:.85,saddle:false});h.rotation.y=PI}return g};
F.hay=()=>{const g=G();for(let i=0;i<3;i++)ad(g,bx(1,.45,.5,'flat:#c8b060'),0,.23+i*.45,.25+(i%2)*.05);return g};
F.saddles=()=>{const g=G();ad(g,bx(2,.1,.1,W2),0,1,.1);for(let i=0;i<3;i++){const x=-.7+i*.7;ad(g,bx(.5,.3,.35,'flat:#6a3a1a'),x,1.15,.2);ad(g,bx(.3,.4,.05,'flat:#4a2a14'),x,.8,.36)}ad(g,cy(.25,.25,.05,10,'flat:#5a3a1a'),.95,1.5,.05,PI/2,0,0);return g};
F.cupboard=()=>{const g=F.shelf(1.4,1.9,0);ad(g,bx(1.4,.9,.45,W2),0,.45,.25);ad(g,bx(1.42,.04,.47,W3),0,.91,.25);for(let y=1.25;y<1.9;y+=.4)for(let x=-.55;x<.6;x+=.22)ad(g,cy(.1,.1,.03,10,'col:#e8e4dc'),x,y+.12,.06,PI/2,0,0);return g};
F.range=(ch=2.8)=>{const g=F.stove(ch);ad(g,bx(.4,.4,.6,IR),.55,.47,.4);ad(g,cy(.15,.17,.2,8,'col:#5a5a60'),-.15,.95,.4);return g};
F.pots=()=>{const g=G();ad(g,bx(1.4,.05,.05,IR),0,2.1,.25);for(let i=0;i<4;i++){ad(g,cy(.01,.01,.25,4,IR),-.5+i*.33,1.95,.25);ad(g,cy(.13-i*.015,.11,.16,8,i%2?BR:'col:#3a3a40'),-.5+i*.33,1.78,.25)}return g};
F.rack=()=>{const g=G();[-1,1].forEach(v=>ad(g,bx(.08,1.8,.08,W2),v*.9,.9,.4));ad(g,bx(1.9,.08,.08,W2),0,1.75,.4);for(let i=0;i<5;i++)ad(g,bx(.3,.85,.1,pick(Q)),-.7+i*.35,1.3,.4);for(let i=0;i<4;i++)ad(g,bx(.14,.3,.32,'col:#2a1e14'),-.6+i*.4,.15,.6);return g};
F.lampT=()=>{const g=G();legs(g,.5,.5,.7,W1);ad(g,bx(.52,.04,.52,W1),0,.7,0);ad(g,cy(.06,.09,.2,8,BR),0,.82,0);ad(g,bx(.12,.16,.12,GL),0,.99,0);return g};
F.rocker=()=>{const g=F.chair();[-.2,.2].forEach(x=>{const r=E.mesh(new T.TorusGeometry(.55,.03,3,10,PI*.5),W2);ad(g,r,x,.55,0,0,PI/2,PI*.75)});return g};
F.loom=()=>{const g=G();[-1,1].forEach(v=>ad(g,bx(.08,1.5,.08,W2),v*.6,.75,.3));ad(g,bx(1.3,.08,.08,W2),0,1.5,.3);ad(g,pl(1.1,.9,pick(Q)),0,1,.3);ad(g,bx(1.3,.06,.6,W1),0,.7,.5);return g};
F.wood=()=>{const g=G();ad(g,bx(.9,.5,.5,W2),0,.25,.25);for(let i=0;i<6;i++)ad(g,cy(.07,.07,.5,6,'bark:#6a5440'),-.3+(i%3)*.3,.55+Math.floor(i/3)*.14,.25,0,0,PI/2);return g};
F.notice=()=>{const g=G();ad(g,bx(1,.8,.04,W1),0,1.5,.02);for(let i=0;i<4;i++)ad(g,pl(.3,.36,pick(['col:#e8dcc0','col:#d8ccb0','col:#f2ecdc'])),-.25+(i%2)*.5,1.65-Math.floor(i/2)*.4,.045,0,0,rr(-.1,.1));return g};
F.globe=()=>{const g=G();ad(g,cy(.04,.12,.3,6,W2),0,.15,0);ad(g,E.mesh(new T.SphereGeometry(.2,8,6),'flat:#4a7a8a'),0,.5,0);return g};
F.cradle=()=>{const g=G();ad(g,bx(.6,.35,1,W1),0,.4,.5);ad(g,bx(.5,.06,.9,pick(Q)),0,.58,.5);[-1,1].forEach(z=>{const r=E.mesh(new T.TorusGeometry(.35,.03,3,8,PI*.6),W2);ad(r.parent||g,r,0,.25,.5+z*.4,0,PI/2,PI*.7)});return g};
F.ladder=(h)=>{const g=G();[-.25,.25].forEach(x=>ad(g,bx(.06,h+.6,.06,W1),x,(h+.6)/2,0));for(let y=.3;y<h+.4;y+=.3)ad(g,bx(.5,.04,.05,W1),0,y,0);g.rotation.x=-.2;return g};
E.F=F;

/* ---------- room layout ---------- */
E.rooms=(o,D)=>{const W=o.w-2*TW,DD=o.d-2*TW,out=[];D.fl.forEach((f,fi)=>{let z1=o.d/2-TW;f.rows.forEach((row,ri)=>{const rh=row.h*DD,z0=z1-rh;let x0=-o.w/2+TW;row.r.forEach((r,ci)=>{const rw=r[1]*W;out.push({fi,ri,ci,n:r[0],t:r[2],beds:r[3]||0,x0,x1:x0+rw,z0,z1,y:fi*o.h,frontRow:ri===0,lastRow:ri===f.rows.length-1,nr:row.r.length,nrows:f.rows.length});x0+=rw});z1=z0})});return out};

/* place an item against a wall of a room: B back, L left, R right, F front; s = 0..1 along the wall */
function wallPut(c,rm,it,wall,s,y=0,lift=0){const iw=it.userData.w||1,m=.08,yy=rm.y+y+lift;let x,z,ry;
 if(wall==='B'){x=E.lerp(rm.x0+iw/2+m,rm.x1-iw/2-m,s);z=rm.z0+m*.5;ry=0}
 else if(wall==='F'){x=E.lerp(rm.x0+iw/2+m,rm.x1-iw/2-m,s);z=rm.z1-m*.5;ry=PI}
 else if(wall==='L'){z=E.lerp(rm.z0+iw/2+m,rm.z1-iw/2-m,s);x=rm.x0+m*.5;ry=PI/2}
 else{z=E.lerp(rm.z0+iw/2+m,rm.z1-iw/2-m,s);x=rm.x1-m*.5;ry=-PI/2}
 it.position.set(x,yy,z);it.rotation.y=ry;c.add(it);const dp=it.userData.dep;if(CUR&&dp>.3&&!lift){const hw=iw/2,cs=Math.cos(ry),sn=Math.sin(ry),P=[[-hw,0],[hw,0],[hw,dp],[-hw,dp]].map(([a,b])=>[x+a*cs+b*sn,z-a*sn+b*cs]);for(let i=0;i<4;i++){const p=P[i],q=P[(i+1)%4];CUR.col.push([p[0],p[1],q[0],q[1],rm.y,rm.y+1.1])}}return it}
function midPut(c,rm,it,u,v,ry=0){it.position.set(E.lerp(rm.x0,rm.x1,u),rm.y,E.lerp(rm.z0,rm.z1,v));it.rotation.y=ry;c.add(it);return it}
const W_=rm=>rm.x1-rm.x0,D_=rm=>rm.z1-rm.z0;
const has=(rm,re)=>re.test((rm.n+' '+rm.t).toLowerCase());

/* ---------- fill one room ---------- */
function fill(c,rm,o){const n=rm.n.toLowerCase(),t=rm.t.toLowerCase(),rw=W_(rm),rd=D_(rm),ch=o.h,frontFree=!rm.frontRow;
 const deco=()=>{if(rw>2.4&&R()<.8)wallPut(c,rm,F.picture(),'B',R()<.5?.3:.7,0,1.75);};
 if(rm.beds>0){
  const bunk=/bunk/.test(n+t),dbl=/wide/.test(t);let left=rm.beds,items=[];
  if(bunk){while(left>0){items.push(F.bunk());left-=2}}else{if(dbl&&left>=2){items.push(F.bed(true));left-=2}while(left-->0)items.push(F.bed(false))}
  const walls=['B','L','R'],per={B:Math.max(1,Math.floor((rw-.3)/1.25)),L:Math.max(0,Math.floor((rd-2.2)/1.25)),R:Math.max(0,Math.floor((rd-2.2)/1.25))};
  let wi=0,cnt=0;items.forEach(it=>{while(wi<3&&cnt>=per[walls[wi]]){wi++;cnt=0}const wl=walls[Math.min(wi,2)],N=per[wl]||1;wallPut(c,rm,it,wl,N>1?cnt/(N-1):.5);cnt++});
  if(!bunk&&rd>3)wallPut(c,rm,F.chest(),'R',.12);
  if(rw>2.6&&rd>2.8){const r=F.rug(Math.min(1.8,rw-1.4),Math.min(1.2,rd-2.6));midPut(c,rm,r,.5,.72)}
  if(rw>2.2)wallPut(c,rm,F.wash(),rm.frontRow?'R':'F',.8);
  if(/stove|warm/.test(t)&&rw>2)wallPut(c,rm,F.stove(ch),'L',.85);
  if(/rifle/.test(t))wallPut(c,rm,F.rifles(),'R',.3,0,.2);
  if(/cradle|baby/.test(t))midPut(c,rm,F.cradle(),.75,.75,.4);
  if(rw>2.8)wallPut(c,rm,F.lampT(),'L',.15);
  wallPut(c,rm,F.hooks(3),rm.frontRow?'L':'F',.4);deco();return}
 if(/bar room|saloon/.test(n)){const L=Math.min(rw*.55,5);wallPut(c,rm,F.bottles(L),'B',.3);const ct=F.counter(L,1);ct.position.set(E.lerp(rm.x0+L/2+.1,rm.x1-L/2-.1,.3),rm.y,rm.z0+1.6);ct.rotation.y=PI;c.add(ct);
  for(let i=0;i<3;i++)midPut(c,rm,F.table(.9,.9,4,true),.25+i*.25,.72,R());wallPut(c,rm,F.piano(),'R',.35);midPut(c,rm,F.cardTable(),.82,.45);wallPut(c,rm,F.stove(ch),'L',.5);wallPut(c,rm,F.antlers(),'L',.2,0,2.2);wallPut(c,rm,F.picture(1.2,.7),'R',.75,0,1.8);[.3,.7].forEach(u=>midPut(c,rm,F.bucket(),u,.92));return}
 if(/dining/.test(n)){const L=Math.min(rw-1.6,5.5);midPut(c,rm,F.benchT(L),.5,.5);wallPut(c,rm,F.stove(ch),'L',.5);wallPut(c,rm,F.antlers(),'B',.5,0,2);wallPut(c,rm,F.shelf(1.6,1.1),'R',.3);wallPut(c,rm,F.clock(),'R',.8);wallPut(c,rm,F.picture(),'B',.15,0,1.7);return}
 if(/shop|store floor/.test(n)){wallPut(c,rm,F.shelf(Math.min(rw-.6,4),2.1),'B',.5);if(rd>3.5)wallPut(c,rm,F.shelf(Math.min(rd-1.2,3),2),'L',.4);const ct=F.counter(Math.min(rw*.5,3));ct.position.set(E.lerp(rm.x0,rm.x1,.62),rm.y,rm.z0+1.4);ct.rotation.y=PI;c.add(ct);const sc=F.scale();sc.position.set(E.lerp(rm.x0,rm.x1,.55),rm.y+1.06,rm.z0+1.75);c.add(sc);F.pile(c,E.lerp(rm.x0,rm.x1,.2),E.lerp(rm.z0,rm.z1,.8),4);wallPut(c,rm,F.stove(ch),'R',.75);midPut(c,rm,F.barrel(),.45,.75);midPut(c,rm,F.chair(),.4,.86,.5);midPut(c,rm,F.chair(),.52,.88,-.6);return}
 if(/post office/.test(n)){wallPut(c,rm,F.pigeon(),'B',.5);const ct=F.counter(Math.max(1.2,rw-.8));ct.position.set((rm.x0+rm.x1)/2,rm.y,rm.z0+1.3);ct.rotation.y=PI;c.add(ct);for(let i=0;i<2;i++)midPut(c,rm,F.sack(),.3+i*.4,.85);wallPut(c,rm,F.notice(),'L',.6);return}
 if(/front desk/.test(n)){const ct=F.counter(Math.min(rw-.6,2.4));ct.position.set((rm.x0+rm.x1)/2-.3,rm.y,rm.z0+1.3);ct.rotation.y=PI;c.add(ct);wallPut(c,rm,F.pigeon(),'B',.3);wallPut(c,rm,F.clock(),'L',.7);wallPut(c,rm,F.hooks(4),'L',.25);return}
 if(/cell/.test(n)){wallPut(c,rm,F.cot(),'B',.5);midPut(c,rm,F.bucket(),.8,.6);return}
 if(/office|assay|mine/.test(n)&&!/post/.test(n)){wallPut(c,rm,F.desk(),'B',/assay/.test(n)?.75:.35);if(/assay/.test(n)){wallPut(c,rm,F.furnace(),'L',.4);const tb=F.table(1.2,.6,0);midPut(c,rm,tb,.4,.6);const sc=F.scale();sc.position.set(tb.position.x,rm.y+.79,tb.position.z);c.add(sc);wallPut(c,rm,F.shelf(1.4,1.6),'R',.3)}else{wallPut(c,rm,F.rifles(),'R',.35,0,.1);wallPut(c,rm,F.notice(),'L',.5);wallPut(c,rm,F.stove(ch),'L',.85);if(/safe|claim/.test(t))wallPut(c,rm,F.safe(),'R',.85);else wallPut(c,rm,F.shelf(1.2,1.8),'R',.85)}return}
 if(/kitchen|cook/.test(n)){wallPut(c,rm,F.range(ch),'B',.25);if(rw>2.4)wallPut(c,rm,F.cupboard(),'B',.8);wallPut(c,rm,F.pots(),'B',.25,0,0);midPut(c,rm,F.table(1.2,.7,2),.55,.62);wallPut(c,rm,F.barrel(),rm.frontRow?'R':'F',.9);F.pile(c,rm.x0+.6,(rm.z0+rm.z1)/2,2);if(/stair/.test(t))return;return}
 if(/forge/.test(n)){wallPut(c,rm,F.forge(ch),'B',.4);midPut(c,rm,F.anvil(),.45,.7);return}
 if(/saw floor/.test(n)){midPut(c,rm,F.saw(Math.min(rd-.5,9)),.5,.5,0);F.pile(c,rm.x0+.8,rm.z1-1,3);return}
 if(/class/.test(n)){wallPut(c,rm,F.blackboard(Math.min(rw-2,3)),'B',.5);wallPut(c,rm,F.desk(0),'B',.2).position.z+=.9;midPut(c,rm,F.globe(),.85,.2);const cols=Math.max(1,Math.floor((rw-1.2)/1.4)),rows=Math.max(1,Math.floor((rd-3.2)/1.15));for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const dk=F.schoolDesk();dk.position.set(rm.x0+(i+.5)*rw/cols,rm.y,rm.z0+2.6+j*1.15);c.add(dk)}wallPut(c,rm,F.stove(ch),'R',.5);wallPut(c,rm,F.picture(.7,.5),'L',.4,0,1.8);return}
 if(/nave/.test(n)){wallPut(c,rm,F.altar(),'B',.5);for(let z=rm.z0+3;z<rm.z1-1;z+=1.05){[-1,1].forEach(v=>{const p=F.pew(rw/2-1);p.position.set((rm.x0+rm.x1)/2+v*(rw/4+.3),rm.y,z);c.add(p)})}wallPut(c,rm,F.organ(),'L',.12);wallPut(c,rm,F.stove(ch),'R',.6);return}
 if(/stall/.test(n)){const k=Math.max(1,Math.floor((rw-.4)/2));for(let i=0;i<k;i++){const st=F.stall(Math.min(3.2,rd-2.2),i%3!==2);st.position.set(rm.x0+1.1+i*2,rm.y,rm.z0+.1);c.add(st)}F.pile(c,rm.x1-1,rm.z1-1.2,2);midPut(c,rm,F.hay(),.15,.85);return}
 if(/tack/.test(n)){wallPut(c,rm,F.saddles(),'B',.5);wallPut(c,rm,F.shelf(1.2,1.5),'L',.6);midPut(c,rm,F.barrel(),.8,.7);return}
 if(/barber/.test(n)){midPut(c,rm,F.barber(),.5,.5,PI);wallPut(c,rm,F.wash(),'B',.5);wallPut(c,rm,F.shelf(1,1.2),'L',.4);midPut(c,rm,F.chair(),.2,.8,.3);wallPut(c,rm,F.stove(ch),'R',.3);return}
 if(/surgery|treatment|doctor/.test(n)){wallPut(c,rm,F.exam(),'B',.35).rotation.y+=0;wallPut(c,rm,F.cabinet(),'R',.4);midPut(c,rm,F.chair(),.7,.7);wallPut(c,rm,F.desk(1),'L',.75);return}
 if(/drying/.test(n)){wallPut(c,rm,F.rack(),'B',.5);if(rd>2.5)wallPut(c,rm,F.rack(),'L',.6);wallPut(c,rm,F.stove(ch),'R',.5);return}
 if(/card room/.test(n)){midPut(c,rm,F.cardTable(),.5,.5);wallPut(c,rm,F.lampT(),'B',.15);wallPut(c,rm,F.picture(.9,.6),'B',.6,0,1.7);return}
 if(/cloak/.test(n)){wallPut(c,rm,F.hooks(Math.max(2,Math.floor(rw/.45))),'B',.5);F.pile(c,(rm.x0+rm.x1)/2,rm.z1-.7,2);wallPut(c,rm,F.wood(),'L',.7);return}
 if(/store|storage|lumber|coal|tool|linen|box room|filing|stores|iron/.test(n)){if(rw>1.8)wallPut(c,rm,F.shelf(Math.min(rw-.6,2.4),1.9),'B',.5);F.pile(c,E.lerp(rm.x0,rm.x1,.35),E.lerp(rm.z0,rm.z1,.65),Math.min(6,Math.round(rw*rd/3)));if(/lumber/.test(n))for(let i=0;i<5;i++)ad(c,bx(rd*.8,.08,.25,W3),(rm.x0+rm.x1)/2,rm.y+.1+i*.1,(rm.z0+rm.z1)/2,0,PI/2,0);return}
 /* living / main / one room / common / stove room */
 const hearth=/hearth/.test(t);wallPut(c,rm,hearth?F.hearth(ch):F.stove(ch),'B',hearth?.5:.2);
 if(rw>2.6&&rd>2.6)midPut(c,rm,F.table(1.1,.75,/bunk|cards|card table/.test(t)?4:3),.55,.62,R()*.2);
 if(rw>3.2)midPut(c,rm,F.rocker(),.2,.35,.6);
 if(/loom/.test(t))wallPut(c,rm,F.loom(),'R',.4);else if(rw>3)wallPut(c,rm,F.shelf(1.2,1.8),'R',.35);
 if(/ski|snowshoe/.test(t)||R()<.6)wallPut(c,rm,F.snowshoes(),'L',.5,0,1.3);
 if(rw>3)midPut(c,rm,F.rug(Math.min(2.2,rw-1.4),Math.min(1.5,rd-1.6)),.55,.62);
 wallPut(c,rm,F.wood(),'L',.15);if(/ore|sample/.test(t))wallPut(c,rm,F.shelf(1,1.2),'R',.8);if(/bunk/.test(t)){const b=F.bunk();wallPut(c,rm,b,'R',.7)}deco()}

/* ---------- partitions, stairs, upper floor ---------- */
E.fitout=(g,gu,o,D)=>{const rooms=E.rooms(o,D),h=o.h,IM=o.inner||'plank:#9a7a58';CUR={col:g.userData.col||(g.userData.col=[]),surf:g.userData.surf||(g.userData.surf=[])};
 let stair=null;if(o.fl>1){stair=rooms.find(r=>r.fi===0&&/stair|ladder/i.test(r.t))||rooms.find(r=>r.fi===0&&!r.frontRow)||rooms[0]}
 /* partitions per floor */
 for(let fi=0;fi<o.fl;fi++){const c=fi?gu:g,R0=rooms.filter(r=>r.fi===fi),y=fi*h;
  R0.forEach(r=>{if(r.ci<r.nr-1){const x=r.x1,a=r.z0,b=r.z1,gap=Math.min(1,(b-a)-.6),gc=(a+b)/2;seg(c,'z',x,a,gc-gap/2,y,h,IM);seg(c,'z',x,gc+gap/2,b,y,h,IM);ad(c,bx(PT,h-2.1,gap,IM),x,y+2.1+(h-2.1)/2,gc);door(c,'z',x,gc,gap,y)}
   if(!r.lastRow){const z=r.z0;}});
  const rowsZ=[...new Set(R0.filter(r=>!r.lastRow).map(r=>r.z0))];
  rowsZ.forEach(z=>{const back=R0.filter(r=>Math.abs(r.z1-z)<.01);const x0=-o.w/2+TW,x1=o.w/2-TW;let cur=x0;back.forEach(r=>{const cell=/cell/i.test(r.n),gap=Math.min(1,(r.x1-r.x0)-.6),gc=(r.x0+r.x1)/2;if(cell){const bars=E.F.cell(r.x1-r.x0,0);bars.position.set(gc,y,z);c.add(bars);CUR.col.push([r.x0,z,r.x1,z,y,y+h]);cur=r.x1;return}seg(c,'x',z,cur,gc-gap/2,y,h,IM);ad(c,bx(gap,h-2.1,PT,IM),gc,y+2.1+(h-2.1)/2,z);door(c,'x',z,gc,gap,y);cur=gc+gap/2});seg(c,'x',z,cur,x1,y,h,IM)})}
 /* stairs and upper floor slab */
 if(o.fl>1){const s=stair,isL=/ladder/i.test(s.t),run=Math.max(2.4,Math.min(D_(s)-1.3,3.8)),sx=s.x1-.6,sz1=s.z1-.25,sz0=sz1-run;
  if(isL){const L=E.F.ladder(h);L.position.set(sx,0,s.z0+.6);g.add(L);g.userData.stair={x0:sx-.55,x1:sx+.55,z0:s.z0+.2,z1:s.z0+1.6,h}}else{g.userData.stair={x0:sx-.5,x1:sx+.5,z0:sz0,z1:sz1,h};const n=Math.ceil(h/.21);for(let i=0;i<n;i++){const y=(i+1)*h/n;ad(g,bx(1,.06,run/n+.04,W1),sx,y-.03,sz1-(i+.5)*run/n);ad(g,bx(.96,h/n,.03,W2),sx,y-h/n/2,sz1-i*run/n)}const sl=Math.hypot(run,h);ad(g,bx(.08,.25,sl,W2),sx-.52,h/2,(sz0+sz1)/2,Math.atan2(h,run),0,0);ad(g,bx(.06,.06,sl,W1),sx-.52,h/2+.9,(sz0+sz1)/2,Math.atan2(h,run),0,0);ad(g,bx(.08,1,.08,W2),sx-.52,.5,sz1)}
  const hx0=sx-.55,hx1=sx+.55,hz0=isL?s.z0+.2:sz0,hz1=isL?s.z0+1.3:sz1,X0=-o.w/2+TW,X1=o.w/2-TW,Z0=-o.d/2+TW,Z1=o.d/2-TW,FM=o.floorM||'plank:#6a4a30',y=h-.08;
  const slab=(a,b,c2,d2)=>{if(b-a>.02&&d2-c2>.02){ad(gu,bx(b-a,.2,d2-c2,FM),(a+b)/2,y,(c2+d2)/2);CUR.surf.push([a,b,c2,d2,h+.02,1])}};slab(X0,hx0,Z0,Z1);slab(hx1,X1,Z0,Z1);slab(hx0,hx1,Z0,hz0);slab(hx0,hx1,hz1,Z1);
  ad(gu,bx(.06,.9,hz1-hz0,W1),hx0,h+.45,(hz0+hz1)/2);ad(gu,bx(.06,.06,hz1-hz0,W2),hx0,h+.9,(hz0+hz1)/2);ad(gu,bx(hx1-hx0,.9,.06,W1),(hx0+hx1)/2,h+.45,hz0)}
 /* furniture */
 rooms.forEach(rm=>{const c=rm.fi?gu:g;const clear=stair&&rm===stair?{x:stair.x1-1.2}:null;if(clear){const r2=Object.assign({},rm,{x1:rm.x1-1.2});fill(c,r2,o)}else fill(c,rm,o)});
 /* interior lamps: one hanging lamp per big room */
 rooms.forEach(rm=>{if(W_(rm)*D_(rm)>9){const c=rm.fi?gu:g;ad(c,bx(.05,.35,.05,'col:#2a2a2e'),(rm.x0+rm.x1)/2,rm.y+h-.18,(rm.z0+rm.z1)/2);ad(c,bx(.18,.22,.18,'glow:#ffc060'),(rm.x0+rm.x1)/2,rm.y+h-.46,(rm.z0+rm.z1)/2)}});
 g.userData.rooms=rooms;CUR=null};
function seg(c,axis,k,a,b,y,h,IM){if(b-a<.05)return;if(CUR)CUR.col.push(axis==='z'?[k,a,k,b,y,y+h]:[a,k,b,k,y,y+h]);if(axis==='z')ad(c,bx(PT,h,b-a,IM),k,y+h/2,(a+b)/2);else ad(c,bx(b-a,h,PT,IM),(a+b)/2,y+h/2,k)}
function door(c,axis,k,gc,gap,y){const T2='plank:#4a3222';if(axis==='z'){ad(c,bx(.16,2.1,.08,T2),k,y+1.05,gc-gap/2);ad(c,bx(.16,2.1,.08,T2),k,y+1.05,gc+gap/2);ad(c,bx(.16,.1,gap+.16,T2),k,y+2.12,gc)}else{ad(c,bx(.08,2.1,.16,T2),gc-gap/2,y+1.05,k);ad(c,bx(.08,2.1,.16,T2),gc+gap/2,y+1.05,k);ad(c,bx(gap+.16,.1,.16,T2),gc,y+2.12,k)}}
})();
