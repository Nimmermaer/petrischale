const R=480,C=40,N=Math.ceil(2*R/C)+1,FOOD=10,KIN=.12,MAXC=60,SPEC=.2,MATURE=150,OLD=2600,WIN=400,REST=200;
const GENES={size:[2.5,11],speed:[.3,3.2],sense:[15,130],diet:[0,1],bond:[0,1],sons:[0,1],thr:[.3,2.5]};
const GD=['size','speed','sense','diet','bond'];
const K={gain:5,cd:30,bas:.002,mv:.0012,sat:.6,imm:150,grow:.04,shed:.06};
const P={food:2.5,mut:.08,speed:1,run:true,imm:true,bond:true,drag:.2,sexMode:'gene'};
let agents=[],food=[],tick=0,nextId=1,hist=[],fAcc=0,kills=0,bonds=0,maxGen=0,births=0,missed=0;
const AG=Array.from({length:N*N},()=>[]),FG=Array.from({length:N*N},()=>[]),CG=Array.from({length:N*N},()=>[]);
const rnd=(a,b)=>a+Math.random()*(b-a);
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.15;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const hue=d=>190+d*155;
function randPt(){const r=R*.97*Math.sqrt(Math.random()),t=Math.random()*6.2832;return{x:Math.cos(t)*r,y:Math.sin(t)*r}}
function mass(a){let m=0;for(const k of a.body)m+=k.s*k.s;a.M=m;a.n=a.body.length}
function mk(g,x,y,e,gen,body){if(gen>maxGen)maxGen=gen;
  body=body||[{x:0,y:0,s:g.size,hue:hue(g.diet),d:g.diet,p:-1}];
  const a={id:nextId++,x,y,h:Math.random()*6.2832,g,e,age:0,gen,kids:0,dead:0,cd:0,body,male:Math.random()<.5,ready:0,rest:0};mass(a);place(a);return a}
function mutate(g){const n={};for(const k in GENES){const[a,b]=GENES[k];let v=g[k];if(Math.random()<.7)v+=gauss()*P.mut*(b-a);n[k]=clamp(v,a,b)}return n}
function randGenome(){const g={};for(const k in GENES){const[a,b]=GENES[k];g[k]=rnd(a,b)}g.bond*=.5;return g}
function cross(a,b){const g={};for(const k in GENES)g[k]=Math.random()<.5?a[k]:b[k];return mutate(g)}
function gdist(a,b){let s=0;for(const k of GD){const[x,y]=GENES[k];const d=(a.g[k]-b.g[k])/(y-x);s+=d*d}return Math.sqrt(s/5)}
function ci(v){return clamp(((v+R)/C)|0,0,N-1)}
function near(grid,x,y,r,fn){const x0=ci(x-r),x1=ci(x+r),y0=ci(y-r),y1=ci(y+r);for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){const c=grid[cy*N+cx];for(let i=0;i<c.length;i++)if(fn(c[i])===true)return true}}
function place(a){const c=Math.cos(a.h),s=Math.sin(a.h);let sx=0,sy=0;for(const k of a.body){k.wx=a.x+k.x*c-k.y*s;k.wy=a.y+k.x*s+k.y*c;sx+=k.wx;sy+=k.wy}a.cx=sx/a.n;a.cy=sy/a.n}
const rep=a=>20+1.6*a.M;
// Beute an der Berührungsstelle anbinden: Baum der Beute wird an ihrer berührenden Zelle neu verwurzelt
function bond(a,ai,v,vi){
  const c=Math.cos(-a.h),s=Math.sin(-a.h),off=a.body.length;
  const ka=a.body[ai],kv=v.body[vi];
  let dx=kv.wx-ka.wx,dy=kv.wy-ka.wy,d=Math.hypot(dx,dy)||1;const need=ka.s+kv.s,px=dx/d*(need-d),py=dy/d*(need-d);
  const np=v.body.map(k=>k.p);let cur=vi,prev=-1;
  while(cur!==-1){const nx=v.body[cur].p;np[cur]=prev;prev=cur;cur=nx}
  v.body.forEach((k,i)=>{const wx=k.wx+px-a.x,wy=k.wy+py-a.y;
    a.body.push({x:wx*c-wy*s,y:wx*s+wy*c,s:k.s,hue:k.hue,d:k.d,p:np[i]===-1?ai:np[i]+off})});
  mass(a);bonds++;
}
function mutBody(body,g){
  const f=P.mut/.08,b=body.map(k=>({...k}));
  if(b.length>1&&Math.random()<K.shed*f){
    const has=new Set(b.map(k=>k.p)),leaves=[];for(let i=1;i<b.length;i++)if(!has.has(i))leaves.push(i);
    if(leaves.length){const i=leaves[(Math.random()*leaves.length)|0];b.splice(i,1);for(const k of b)if(k.p>i)k.p--}}
  if(b.length<MAXC&&Math.random()<K.grow*f){const j=(Math.random()*b.length)|0,t=Math.random()*6.2832,d=b[j].s+g.size;
    b.push({x:b[j].x+Math.cos(t)*d,y:b[j].y+Math.sin(t)*d,s:g.size,hue:hue(g.diet),d:g.diet,p:j})}
  b[0].s=g.size;b[0].hue=hue(g.diet);b[0].d=g.diet;return b;
}
function seed(){agents=[];food=[];hist=[];tick=0;kills=0;bonds=0;maxGen=0;births=0;missed=0;
  for(let i=0;i<700;i++)food.push(randPt());
  for(let i=0;i<110;i++){const p=randPt();agents.push(mk({size:rnd(3.2,4.8),speed:rnd(.9,1.5),sense:rnd(35,60),diet:rnd(0,.12),bond:rnd(0,.2),sons:Math.random(),thr:rnd(.6,1.6)},p.x,p.y,35,0))}
  for(let i=0;i<24;i++){const p=randPt();agents.push(mk({size:rnd(5.5,6.5),speed:rnd(1.5,1.9),sense:rnd(60,80),diet:rnd(.85,1),bond:rnd(.3,.7),sons:Math.random(),thr:rnd(.6,1.6)},p.x,p.y,90,0))}
}
function step(){
  tick++;fAcc+=P.food;while(fAcc>=1){fAcc--;if(food.length<2500)food.push(randPt())}
  if(P.imm&&tick%K.imm===0){const p=randPt(),g=randGenome();for(const m of[true,false]){const a=mk({...g},p.x+rnd(-15,15),p.y+rnd(-15,15),60,0);a.male=m;agents.push(a)}}
  for(const c of AG)c.length=0;for(const c of FG)c.length=0;for(const c of CG)c.length=0;
  for(const a of agents){AG[ci(a.cy)*N+ci(a.cx)].push(a);for(const k of a.body)CG[ci(k.wy)*N+ci(k.wx)].push({k,a})}
  for(const f of food)FG[ci(f.y)*N+ci(f.x)].push(f);
  let cells=0;for(const a of agents)cells+=a.n;
  const born=[];
  for(const a of agents){
    if(a.dead)continue;
    const g=a.g,M=a.M,sr=g.sense,sr2=sr*sr,X=rep(a)*g.thr;
    if(a.rest>0)a.rest--;else if(!a.ready&&a.age>=MATURE&&a.age<OLD&&a.e>=X)a.ready=WIN;
    const hungry=!a.ready&&a.e<K.sat*rep(a),canEat=g.diet>.4&&hungry&&!(a.cd>0);let mate=null,md=1e9;
    let th=null,td=1e9,pr=null,pd=1e9,fo=null,fd=1e9;
    near(AG,a.x,a.y,sr,o=>{
      if(o===a||o.dead)return;
      const dx=o.cx-a.x,dy=o.cy-a.y,d=dx*dx+dy*dy;if(d>sr2)return;
      if(o.g.diet>.4&&o.M>1.3*M&&d<td&&gdist(a,o)>KIN){th=o;td=d}
      if(canEat&&M>1.3*o.M&&d<pd&&gdist(a,o)>KIN){pr=o;pd=d}
      if(a.ready&&o.ready&&o.male!==a.male&&d<md&&gdist(a,o)<SPEC){mate=o;md=d}
    });
    if(!a.ready&&g.diet<.85)near(FG,a.x,a.y,sr,f=>{if(f.dead)return;const dx=f.x-a.x,dy=f.y-a.y,d=dx*dx+dy*dy;if(d<fd&&d<sr2){fo=f;fd=d}});
    let tx=0,ty=0,sp=.5;
    if(th){tx=a.x-th.cx;ty=a.y-th.cy;sp=1}
    else if(mate){tx=mate.cx-a.x;ty=mate.cy-a.y;sp=1}
    else if(a.ready){sp=.8}
    else{const t=pr&&fo?(g.diet>=.5?pr:fo):(pr||fo);if(t){tx=(t.cx??t.x)-a.x;ty=(t.cy??t.y)-a.y;sp=1}}
    const turn=.5/Math.sqrt(a.n);
    if(tx||ty){const want=Math.atan2(ty,tx);let d=want-a.h;d=Math.atan2(Math.sin(d),Math.cos(d));a.h+=clamp(d,-turn,turn)}
    else a.h+=gauss()*.25;
    const v=g.speed*sp*(.45+g.size/10)*Math.pow(a.n,-P.drag);
    a.x+=Math.cos(a.h)*v;a.y+=Math.sin(a.h)*v;place(a);
    let ox=0,oy=0;for(const k of a.body){const r=Math.hypot(k.wx,k.wy),lim=R-k.s;if(r>lim){const o=(r-lim)/r;if(Math.abs(k.wx*o)>Math.abs(ox))ox=k.wx*o;if(Math.abs(k.wy*o)>Math.abs(oy))oy=k.wy*o}}
    if(ox||oy){a.x-=ox;a.y-=oy;a.h=Math.atan2(-a.cy,-a.cx)+gauss()*.6;place(a)}
    for(const k of a.body)if(k.d<.95)near(FG,k.wx,k.wy,k.s+1.5,f=>{if(!f.dead&&(f.x-k.wx)**2+(f.y-k.wy)**2<(k.s+1.5)**2){f.dead=1;a.e+=FOOD*(1-k.d)}});
    if(canEat){let hit=null;
      for(let i=0;i<a.body.length&&!hit;i++){const k=a.body[i];
        near(CG,k.wx,k.wy,k.s+11,o=>{const vv=o.a;if(vv===a||vv.dead||!(M>1.3*vv.M))return;
          if((o.k.wx-k.wx)**2+(o.k.wy-k.wy)**2<(k.s+o.k.s)**2&&gdist(a,vv)>KIN){hit=[i,vv,vv.body.indexOf(o.k)];return true}})}
      if(hit){const[i,vv,vi]=hit;vv.dead=1;vv.why='gefressen';kills++;a.cd=K.cd;
        if(P.bond&&Math.random()<g.bond&&a.n+vv.n<=MAXC&&cells<6000){bond(a,i,vv,vi);a.e+=vv.e*.5;vv.why='angebunden'}
        else{a.e+=(vv.e*.6+vv.M*K.gain)*g.diet}}}
    if(a.cd>0)a.cd--;
    a.e-=K.bas*a.M+K.mv*a.M*v*v+.0005*sr+.01*a.n;a.age++;
    const r=rep(a)*Math.max(1.3,g.thr*1.1);
    if(a.ready&&mate&&!mate.dead&&!a.male&&agents.length+born.length<900&&cells<6000){
      let touch=false;for(const k of a.body){for(const q of mate.body)if((q.wx-k.wx)**2+(q.wy-k.wy)**2<(k.s+q.s+3)**2){touch=true;break}if(touch)break}
      if(touch){const pool=(a.e+mate.e)*.5;a.e*=.5;mate.e*=.5;a.ready=mate.ready=0;a.kids++;mate.kids++;births++;
        for(let j=0;j<2;j++){const cg=cross(a.g,mate.g),b=mutBody(a.body,cg),t=Math.random()*6.2832,d=Math.sqrt(a.M)*1.5+4;
          const c=mk(cg,a.x+Math.cos(t)*d,a.y+Math.sin(t)*d,pool*.45,Math.max(a.gen,mate.gen)+1,b);
          c.male=P.sexMode==='gene'?Math.random()<a.g.sons:Math.random()<.5;c.h=a.h;place(c);born.push(c);cells+=c.n}}}
    if(a.ready>0&&--a.ready===0){a.rest=REST;missed++}
    if(a.e>r)a.e=r;
    if(a.e<=0){a.dead=1;a.why='verhungert'}else if(a.age>3200){a.dead=1;a.why='an Altersschwäche gestorben'}
  }
  agents=agents.filter(a=>!a.dead).concat(born);food=food.filter(f=>!f.dead);
  if(tick%10===0){let gr=0,pd=0,ng=0,np=0;for(const a of agents)if(a.g.diet>.4){pd++;np+=a.n}else{gr++;ng+=a.n}
    let ml=0,so=0,tg=0,tp=0;for(const a of agents){if(a.male)ml++;so+=a.g.sons;a.g.diet>.4?tp+=a.g.thr:tg+=a.g.thr}const L=agents.length||1;hist.push({gr,pd,f:food.length,ng:gr?ng/gr:0,np:pd?np/pd:0,ml:ml/L,so:so/L,tg:gr?tg/gr:0,tp:pd?tp/pd:0});if(hist.length>500)hist.shift()}
}
