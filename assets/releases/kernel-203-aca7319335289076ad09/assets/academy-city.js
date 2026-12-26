'use strict';
// 星见学园 · 钟楼本馆。建筑以样楼为准，正门朝局部 +Z，原点在门洞中心地坪。
export function buildCity(T,city){
  const pi=Math.PI, tau=pi*2, sin=Math.sin, cos=Math.cos, V=T.Vector3, M=T.Matrix4;
  const building=new T.Group(), clockworks=[], lights=[];
  building.name='星见学园钟楼本馆';
  let parent=building,frame=new M(),seed=77108;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  function at(x,y,z,angle,fn){
    const old=frame;
    frame=old.clone().multiply(new M().makeRotationY(angle).setPosition(x,y,z));
    fn();frame=old;
  }
  const frontBack=fn=>{for(const a of [0,pi]) at(0,0,0,a,fn)};
  const eachSide=fn=>{for(let i=0;i<4;i++)at(0,0,0,i*pi/2,()=>fn(i))};
  const ivory=0xffecc6, limestone=0xd8bd95, milk=0xfff6dc, grey=0x94816d, slate=0x283645,
        iron=0x152832, trim=0x422f2c, brass=0xe3ac4c, gold=0xffda7b, rose=0xb7543b,
        patina=0x307b7a, copper=0x599a8a, dark=0x19505a, green=0x3b7152;
  function paint(w,h,draw,wrap=false){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    draw(canvas.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    if(wrap)tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=8; return tex;
  }
  const brickMap=paint(768,768,(p,w)=>{
    p.fillStyle='#ce9872';p.fillRect(0,0,w,w);
    for(let j=0;j<24;j++)for(let i=-1;i<12;i++){
      const x=i*64+(j%2)*32,y=j*32;
      p.fillStyle=['#ae4f37','#b55943','#ab4d38','#c16546','#994631','#ad503f','#b65a41'][Math.floor(rnd()*7)];
      p.fillRect(x+1.3,y+1.45,61.5,29.5);
      p.fillStyle='#ffb38e55';p.fillRect(x+2,y+1.5,60,2);
      p.fillStyle='#401c2655';p.fillRect(x+2,y+27,60,3);
      for(let k=0;k<8;k++){p.fillStyle=rnd()<.5?'#511e1d18':'#f8b48220';p.fillRect(x+rnd()*43,y+rnd()*25,18,3)}
    }
  },true);
  const paving=paint(512,512,(p,w)=>{
    p.fillStyle='#897f72';p.fillRect(0,0,w,w);
    for(let j=0;j<8;j++)for(let i=-1;i<6;i++){
      const x=(i+.5*(j%2))*w/6,y=j*64;
      p.fillStyle=['#c7b89e','#cfbfa7','#d9cab4','#ccbdab','#d6c6b1'][Math.floor(rnd()*5)];
      p.fillRect(x+1,y+1,w/6-2,62);
      p.fillStyle='#fff5da99';p.fillRect(x+1,y+1,w/6-2,1.7);
    }
  },true);
  const dial=paint(1024,1024,p=>{
    p.translate(512,512);
    const disc=(r,c)=>{p.fillStyle=c;p.beginPath();p.arc(0,0,r,0,tau);p.fill()};
    disc(512,'#322113');disc(498,'#efc071');disc(484,'#163543');disc(462,'#fbefcd');
    disc(446,'#412e29');disc(438,'#fff0c5');disc(316,'#b78842');disc(306,'#fff1d2');
    for(let i=0;i<60;i++){
      p.save();p.rotate(tau*i/60);p.fillStyle=i%5?'#dfb66b':'#fffce3';
      p.fillRect(i%5?-2:-6,-484,i%5?4:12,19);p.restore();
    }
    p.fillStyle='#182637';p.textAlign='center';p.textBaseline='middle';p.font='bold 92px Georgia,serif';
    'XII I II III IV V VI VII VIII IX X XI'.split(' ').forEach((s,i)=>{
      p.save();p.rotate(i*pi/6);p.fillText(s,0,-373,161);p.restore();
    });
    for(let i=0;i<16;i++){
      p.rotate(pi/8);p.beginPath();p.moveTo(-34,-44);p.lineTo(0,i%2?-223:-294);p.lineTo(35,-44);
      p.fillStyle=i%2?'#eac486':'#d2a449';p.fill();
      p.fillStyle='#fae2a2';p.lineTo(0,-36);p.fill();
    }
    disc(124,'#cca255');disc(112,'#1d4261');
    for(let i=0;i<12;i++){p.rotate(pi/6);p.fillStyle='#efd798';p.fillRect(-3,-104,6,18)}
  });
  const glassMap=paint(128,256,(p,w,h)=>{
    let grad=p.createLinearGradient(0,0,0,h);
    ['#2d5479','#7aa7b9','#405f77','#1e3547'].forEach((c,i)=>grad.addColorStop(i/3,c));
    p.fillStyle=grad;p.fillRect(0,0,w,h);
    for(let i=0;i<6;i++){p.fillStyle='#e3fcff28';p.beginPath();p.moveTo(0,i*61);p.lineTo(128,i*61-85);p.lineTo(128,i*61-72);p.lineTo(0,i*61+13);p.fill()}
  });
  const banner=paint(256,512,p=>{
    p.fillStyle='#152d53';p.fillRect(0,0,256,512);
    p.lineWidth=5;p.strokeStyle='#f8d385';p.strokeRect(11,10,234,490);p.lineWidth=2;p.strokeRect(19,18,218,474);
    p.translate(128,191);p.strokeStyle='#ffe9b3';p.lineWidth=4;
    for(const r of [72,79]){p.beginPath();p.arc(0,0,r,0,tau);p.stroke()}
    for(let i=0;i<8;i++){p.fillStyle=i%2?'#f6ba59':'#ffefbc';p.rotate(pi/4);p.beginPath();p.moveTo(0,-95);p.lineTo(-17,0);p.lineTo(17,0);p.fill()}
    p.fillStyle='#ffdc8b';p.textAlign='center';p.font='bold 47px "Microsoft YaHei"';p.fillText('星 見',0,173);
    p.fillRect(-51,203,102,4);
    for(const i of [-1,0,1]){p.save();p.translate(i*32,236);p.rotate(pi/4);p.fillRect(-5,-5,10,10);p.restore()}
  });
  const phong=(params={})=>new T.MeshPhongMaterial({shininess:14,specular:0x191714,...params});
  const stone=phong(),brick=phong({map:brickMap}),floor=phong({map:paving}),metal=phong({shininess:46,specular:0x927956}),
    roof=phong({shininess:24,specular:0x3e6259}), clock=phong({map:dial,emissiveMap:dial}),
    bannerMat=phong({map:banner}), luminous=phong({emissive:0xffad50}),
    panes=[0xffb452,0xffdc96,0x4c6987,0xd68242].map(emissive=>phong({map:glassMap,emissive,shininess:62,specular:0xb3d1df}));
  const unit=new T.BoxGeometry(),plane=new T.PlaneGeometry(),circle=new T.CircleGeometry(1,80);
  const cylinders=new Map(),rings=new Map(),cache=new Map(),batches=new Map();
  // 只对完全同构的零件合批。独立钟针、钟面和镂空拱券保留真实深度。
  const tmp=new T.Object3D();
  function part(geometry,material,c,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();
    const transform=new M().multiplyMatrices(frame,tmp.matrix);
    // 远景只保留轮廓、窗框与主要材质。近距离再显示细小五金、檐齿和接缝。
    const fine=Math.max(w*h,h*d,w*d)<.069 && Math.min(w,h,d)<.097;
    const key=[parent.id,geometry.id,material.id,fine].join('/');
    if(!batches.has(key))batches.set(key,{parent,geometry,material,fine,list:[]});
    batches.get(key).list.push([transform,new T.Color(c)]);
  }
  const box=(c,x,y,z,w,h,d,m=stone,rx=0,ry=0,rz=0)=>part(unit,m,c,x,y,z,w,h,d,rx,ry,rz);
  function tube(c,x,y,z,r,h,m=stone,n=16,rx=0,rz=0){
    if(!cylinders.has(n))cylinders.set(n,new T.CylinderGeometry(1,1,1,n));
    part(cylinders.get(n),m,c,x,y,z,r,h,r,rx,0,rz);
  }
  function ring(c,x,y,z,r,q,m=metal,flat=false){
    const key=Math.round(q/r*1000);
    if(!rings.has(key))rings.set(key,new T.TorusGeometry(1,key/1000,4,24));
    part(rings.get(key),m,c,x,y,z,r,r,r,flat?pi/2:0);
  }
  const beadGeo=new T.SphereGeometry(1,6,4);
  function bead(c,x,y,z,r,m=metal,h=r){part(beadGeo,m,c,x,y,z,r,h,r)}
  function rod(c,a,b,r,m=metal,n=8){
    const u=new V(...a),v=new V(...b),dir=v.clone().sub(u),mid=u.add(v).multiplyScalar(.5);
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.clone().normalize()));
    if(!cylinders.has(n))cylinders.set(n,new T.CylinderGeometry(1,1,1,n));
    if(!cache.has('rod'+n))cache.set('rod'+n,cylinders.get(n));
    const rotYXZ=rot.reorder('YXZ');
    part(cache.get('rod'+n),m,c,mid.x,mid.y,mid.z,r,dir.length(),r,rotYXZ.x,rotYXZ.y,rotYXZ.z);
  }
  function wall(c,x,y,z,w,h,d,m=brick){
    const key=['墙面',w,h,d,m.id].join();
    if(!cache.has(key)){
      const g=new T.BoxGeometry(w,h,d),p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;
      const size=m===floor?4.6:3.32;
      for(let i=0;i<uv.count;i++){
        const u=Math.abs(n.getX(i))>.5?p.getZ(i):p.getX(i),v=Math.abs(n.getY(i))>.5?p.getZ(i):p.getY(i);
        uv.setXY(i,(u+9)/size,(v+9)/size);
      }
      cache.set(key,g);
    }
    part(cache.get(key),m,c,x,y,z);
  }
  function relief(coords,depth,b=.012){
    const key=JSON.stringify([coords,depth,b]);
    if(cache.has(key))return cache.get(key);
    const shape=new T.Shape(coords.map(a=>new T.Vector2(...a)));
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:b>.023,bevelSegments:1,bevelThickness:b,bevelSize:b,curveSegments:14});
    geo.translate(0,0,-depth/2);cache.set(key,geo);return geo;
  }
  function profile(c,x,y,z,coords,d,m=stone,b=.012){part(relief(coords,d,b),m,c,x,y,z)}
  function arc(r,a=0,b=pi,n=10){
    return Array.from({length:n+1},(_,i)=>[r*cos(a+(b-a)*i/n),r*sin(a+(b-a)*i/n)]);
  }
  function arch(x,y,z,r,t,depth,c,m=stone,angle=pi){
    profile(c,x,y,z,[...arc(r+t,0,angle),...arc(r,angle,0)],depth,m,0);
  }
  function ledges(x,z,w,d,y,rows){
    for(const [dy,h,e,c,m] of rows)box(c,x,y+dy,z,w+2*e,h,d+2*e,m);
  }
  function cornice(x,z,w,d,y){
    ledges(x,z,w,d,y,[[-.12,.07,.064,grey],[-.048,.096,.108,limestone],[.025,.064,.17,ivory],[.089,.068,.198,milk],[.142,.04,.196,slate]]);
  }
  function quadGeo(points,uv=[0,0,1,0,1,1,0,1]){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return g;
  }
  const filigree=[],coatings=new Map();
  function flush(){
    // 重复零件用实例，异形构件按材质并为一张网格。车体与钟针保持独立坐标。
    const singles=new Map();
    function install(o,owner,m,fine){
      o.castShadow=!fine&&m!==luminous&&m!==floor&&m!==clock&&!panes.includes(m);
      o.receiveShadow=true;owner.add(o);
      if(fine)filigree.push(o);
    }
    for(const {geometry:g,material:m,list,parent:owner,fine} of batches.values()){
      if(list.length>=32){
        const mesh=new T.InstancedMesh(g,m,list.length);
        list.forEach(([a,c],i)=>{mesh.setMatrixAt(i,a);mesh.setColorAt(i,c)});
        install(mesh,owner,m,fine);continue;
      }
      const k=[owner.id,m.id,fine].join('/');
      if(!singles.has(k))singles.set(k,{owner,m,fine,p:[],n:[],uv:[],rgb:[],ix:[]});
      const {p,n,uv,rgb,ix}=singles.get(k),v=new V(),nm=new T.Matrix3(),a=g.attributes;
      for(const [matrix,c] of list){
        const start=p.length/3;
        nm.getNormalMatrix(matrix);
        for(let i=0;i<a.position.count;i++){
          v.fromBufferAttribute(a.position,i).applyMatrix4(matrix);p.push(v.x,v.y,v.z);
          v.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm);n.push(v.x,v.y,v.z);
          uv.push(a.uv.getX(i),a.uv.getY(i));rgb.push(c.r,c.g,c.b);
        }
        if(g.index)for(const i of g.index.array)ix.push(start+i);
        else for(let i=0;i<a.position.count;i++)ix.push(start+i);
      }
    }
    for(const {owner,m,fine,p,n,uv,rgb,ix} of singles.values()){
      const g=new T.BufferGeometry();
      for(const [name,data,size] of [['position',p,3],['normal',n,3],['uv',uv,2],['color',rgb,3]])
        g.setAttribute(name,new T.Float32BufferAttribute(data,size));
      g.setIndex(ix);
      if(!coatings.has(m)){
        const tint=m.clone();tint.vertexColors=true;coatings.set(m,tint);
      }
      install(new T.Mesh(g,coatings.get(m)),owner,m,fine);
    }
    batches.clear();
  }
  const fan=new T.CircleGeometry(1,24,0,pi);
  function windowBay(x,y,z,r,h,arched=true,balcony=false){
    const m=panes[Math.floor(rnd()*panes.length)],a=y+h;
    box(trim,x,y+h/2,z,r*2+.08,h+.075,.096);
    part(plane,m,0xffffff,x,y+h/2,z+.054,r*2,h,1);
    if(arched){
      part(fan,m,0xffffff,x,a,z+.054,r,r,1);
      arch(x,a,z+.078,r,.079,.17,ivory);
      arch(x,a,z+.117,r-.04,.044,.035,trim);
      for(let i=1;i<=5;i++){
        const b=i*pi/6;
        rod(brass,[x,a,z+.083],[x+r*cos(b),a+r*sin(b),z+.083],.015,metal,5);
      }
      arch(x,a,z+.085,r*.39,.021,.019,brass,metal);
      profile(milk,x,a+r+.03,z+.163,[[-.058,-.094],[.058,-.094],[.093,.109],[-.093,.109]],.074);
    }else box(ivory,x,a+.07,z+.068,2*r+.28,.14,.193);
    for(const s of [-1,1]){
      box(ivory,x+s*(r+.042),y+h/2,z+.074,.087,h+.062,.171);
      box(trim,x+s*(r-.028),y+h/2,z+.09,.051,h+.042,.073);
      box(limestone,x+s*(r+.04),a-.006,z+.119,.164,.091,.195);
    }
    for(const k of [-.48,0,.48])box(trim,x+k*r,y+h/2,z+.081,k?.026:.052,h,.045);
    for(const f of [.36,.72,1])box(trim,x,y+f*h,z+.084,r*2,f===1?.07:.035,.06);
    box(whiteStone,x,y-.048,z+.09,r*2+.334,.094,.27);
    box(grey,x,y-.134,z+.073,r*2+.092,.072,.17);
    if(balcony){
      box(iron,x,y-.015,z+.198,r*2+.231,.083,.402);
      for(let i=-5;i<=5;i++)box(iron,x+i*(r+.055)/5,y+.195,z+.381,.025,.404,.025);
      for(const t of [.12,.38])box(t>.3?brass:iron,x,y+t,z+.38,r*2+.19,.039,.043,metal);
      for(const k of [-1,1])box(brass,x+k*(r+.055),y+.38,z+.262,.04,.038,.25,metal);
    }
  }
  const whiteStone=0xffedcf;
  function column(x,y,z,h,r){
    tube(whiteStone,x,y+h*.51,z,r,h*.84,stone,16);
    for(const [u,v,a,c] of [[.035,.07,1.59,limestone],[.102,.06,1.34,milk],[.144,.028,1.19,grey],
      [.848,.03,1.09,limestone],[.886,.047,1.22,ivory],[.93,.041,1.46,milk]]){
      tube(c,x,y+h*u,z,r*a,h*v,stone,16);
    }
    box(whiteStone,x,y+h*.976,z,r*3.4,h*.053,r*3.41);
  }
  function arcade(x,z,pitch,n,base,rise,radius,depth){
    const a=base+rise;
    for(let j=0;j<=n;j++){
      const u=x+(j-n/2)*pitch,w=pitch-2*radius;
      box(limestone,u,base+rise/2,z,w,rise,depth);
      box(ivory,u,base+.223,z,w+.16,.446,depth+.123);
      box(milk,u,a-.022,z,w+.194,.136,depth+.19);
      column(u,base+.12,z+depth/2,rise-.16,w*.303);
    }
    for(let j=0;j<n;j++){
      const u=x+(j-n/2+.5)*pitch,b=pitch/2,f=z+depth/2,t=radius+.258;
      profile(0xcda879,u,a,z,[[-b,0],...arc(radius,pi,0),[b,0],[b,t],[-b,t]],depth,stone,0);
      arch(u,a,f+.051,radius,.154,.106,milk);
      arch(u,a,f+.097,radius+.153,.048,.06,limestone);
      for(let q=0;q<13;q++){
        const lo=q*pi/13+.008,hi=(q+1)*pi/13-.008;
        profile(q===6?milk:q%2?0xf7dfb3:ivory,u,a,f+.12,
          [...arc(radius+(q===6?.273:.19),lo,hi,3),...arc(radius-.012,hi,lo,3)],q===6?.156:.063,stone,0);
      }
      profile(gold,u,a+radius+.132,f+.201,[[0,.085],[.054,0],[0,-.085],[-.054,0]],.018,metal,.004);
    }
  }
  // 屋面截面沿高度收进。每坡有单独的金属咬边，转角以斜脊连接。
  roof.side=T.DoubleSide;
  function hipped(x,z,levels,c,seams=.38){
    for(let q=1;q<levels.length;q++){
      const [y0,w0,d0]=levels[q-1],[y1,w1,d1]=levels[q];
      for(let i=0;i<4;i++)at(x,0,z,i*pi/2,()=>{
        const a=(i%2?d0:w0)/2,b=(i%2?w0:d0)/2,e=(i%2?d1:w1)/2,f=(i%2?w1:d1)/2;
        const k='坡'+[y0,a,b,y1,e,f].join();
        if(!cache.has(k))cache.set(k,quadGeo([[-a,y0,b],[a,y0,b],[e,y1,f],[-e,y1,f]]));
        part(cache.get(k),roof,c,0,0,0);
        const count=Math.floor(a/seams);
        for(let j=-count;j<=count;j++){
          const u=j*seams;
          if(Math.abs(u)>a-.04)continue;
          const t=Math.abs(u)>e?(a-Math.abs(u))/(a-e):1;
          rod(copper,[u,y0,b],[u,y0+(y1-y0)*t,b+(f-b)*t],.021,roof,5);
        }
        rod(copper,[a,y0,b],[e,y1,f],.055,roof);
        box(dark,0,y0,b,a*2,.066,.09,roof);
      });
    }
    const [y,w,d]=levels.at(-1);
    box(c,x,y,z,w,.085,d,roof);
  }
  function dentils(x,y,z,w,n){
    box(grey,x,y,z,w,.12,.091);
    for(let i=0;i<n;i++)box(ivory,x+w*((i+.5)/n-.5),y,z+.057,w/n*.57,.137,.159);
  }
  function dormer(x,y,z,r){
    box(ivory,x,y+.276,z-.22,2*r+.188,.566,.516);
    profile(limestone,x,y+.548,z-.22,[[-r-.086,0],[r+.086,0],[0,.327]],.513);
    windowBay(x,y+.072,z+.047,r,.382,true);
    for(const s of [-1,1]){
      box(dark,x+s*r*.778,y+.743,z-.167,r*2.184,.085,.857,roof,0,0,-s*.699);
      rod(copper,[x,y+.94,z+.28],[x+s*(r+.174),y+.525,z+.28],.049,roof);
    }
    box(copper,x,y+.962,z-.167,.064,.051,.899,roof);
    bead(brass,x,y+1.017,z+.102,.06);
  }
  function wing(s){
    const x=s*7.65,w=9.5,d=6.18;
    wall(0xffffff,x,6.508,0,w,5.832,d);
    wall(0x9a8e88,x,1.944,0,w,3.372,3.668);
    ledges(x,0,w,d,0,[[.15,.29,.213,grey],[.351,.118,.177,ivory],[3.6,.175,.083,limestone],[6.55,.085,.071,ivory],[9.42,.183,.14,limestone]]);
    for(let j=0;j<2;j++)cornice(x,0,w,d,3.775+j*2.942);
    cornice(x,0,w,d,9.594);
    for(const k of [-1,1])at(x,0,0,k===1?0:pi,()=>{
      arcade(0,2.887,2.36,4,.41,1.996,.924,.403);
      box(0x705244,0,3.398,2.452,9.442,.101,1.273);
      for(let i=-2;i<=2;i++){
        const u=i*2.36;
        box(0xac603e,u,6.584,3.135,.286,5.614,.132);
        box(ivory,u,6.544,3.216,.136,5.44,.073);
        for(let k=0;k<2;k++){
          box(ivory,u,4.08+2.914*k,3.204,.328,.345,.193);
          box(whiteStone,u,6.356+2.91*k,3.203,.391,.183,.236);
        }
        if(i<2){
          const v=u+1.18;
          windowBay(v,.505,1.84,.695,1.821);
          windowBay(v,4.398,3.097,.686,1.756,false,i===0||i===-1);
          windowBay(v,7.243,3.097,.668,1.318);
          box(limestone,v,6.27,3.181,1.7,.135,.307);
          for(const s of [-1,1])box(ivory,v+s*.626,6.138,3.155,.125,.248,.187);
          if(i===-2||i===1)dormer(v,9.893,3.037,.301);
          lantern(v,3.101,2.505,.51);
        }
      }
      dentils(0,9.347,3.146,w,37);
      for(let i=0;i<3;i++)box(0xdacbb3,0,.34-i*.113,3.352+i*.157,9.402,.141,.337);
    });
    hipped(x,0,[[9.76,w+.58,6.79],[10.05,w+.37,6.27],[11.58,w-.154,.59]],0x276468);
    box(copper,x,11.65,0,w+.09,.142,.418,roof);
    for(const sign of [-1,1]){
      const u=x+sign*2.091;
      wall(0xfbe3ce,u,11.401,-.669,.691,1.64,.592);
      box(ivory,u,12.173,-.669,.852,.19,.78);
      for(const j of [-1,1])tube(rose,u+j*.17,12.415,-.669,.126,.301,stone,10);
    }
  }
  function lantern(x,y,z,s){
    tube(brass,x,y+.38*s,z,.032*s,.41*s,metal,6);
    tube(0xffdd85,x,y,z,.174*s,.47*s,luminous,6);
    tube(iron,x,y+.263*s,z,.221*s,.065*s,metal,6);
    tube(iron,x,y-.262*s,z,.19*s,.072*s,metal,6);
    for(let j=0;j<6;j++)tube(iron,x+.171*s*cos(j*pi/3),y,z+.171*s*sin(j*pi/3),s*.014,s*.471,metal,4);
    lights.push([parent,new V(x,y,z).applyMatrix4(frame),s*1.363]);
  }
  // 翼端山墙与花窗。
  function roseWindow(x,y,z,r){
    part(circle,panes[2],0xd2d9ef,x,y,z,r,r,1);
    for(const [q,t,c] of [[1,.106,ivory],[.837,.039,brass],[.722,.037,ivory],[.295,.039,gold]])
      ring(c,x,y,z+.055,q*r,t*r,stone);
    for(let k=0;k<8;k++){
      const a=k*pi/4;
      ring(k%2?brass:milk,x+cos(a)*r*.499,y+sin(a)*r*.499,z+.058,.192*r,.025*r,stone);
      rod(whiteStone,[x,y,z+.05],[x+cos(a+pi/8)*r*.85,y+sin(a+pi/8)*r*.85,z+.05],.023,stone,6);
    }
    bead(gold,x,y,z+.072,.117*r);
  }
  function pavilion(side){
    const x=side*14.482;
    at(x,0,0,0,()=>{
      wall(0xfff7ec,0,5.284,0,4.592,9.908,8.032);
      ledges(0,0,4.592,8.032,0,[[.328,.657,.05,grey],[.71,.112,.135,ivory],[1.049,.131,.077,limestone],[7.11,.12,.074,limestone]]);
      for(const y of [3.84,10.238])cornice(0,0,4.592,8.032,y);
      hipped(0,0,[[10.4,5.131,8.584],[10.698,4.805,8.164],[12.344,2.388,5.597],[12.582,1.891,5.092]],0x285660,.341);
      for(const s of [-1,1]){
        box(dark,s*.916,12.677,0,.074,.128,5.118,roof);
        for(const k of [-1,1])bead(brass,s*.916,12.8,k*2.503,.087);
        at(0,0,0,s===1?0:pi,()=>{
          const f=4.025;
          for(const sign of [-1,1]){
            const u=sign*2.043;
            box(limestone,u,5.463,f+.028,.353,9.402,.209);
            for(let k=0;k<21;k++)box(k%2?ivory:whiteStone,u,1.042+k*.433,f+.119,k%2?.362:.46,.388,.161);
            windowBay(sign*.794,1.342,f,.526,1.369);
            column(sign*1.522,4.05,f+.135,5.856,.143);
          }
          for(let i=-1;i<=1;i++)windowBay(i*.848,4.59,f,.337,2.687);
          arch(0,7.268,f+.153,1.176,.207,.133,ivory);
          box(ivory,0,7.263,f+.121,2.696,.111,.217);
          part(fan,panes[2],0xffffff,0,7.268,f+.137,1.173,1.173,1);
          for(let j=1;j<10;j++)rod(brass,[0,7.268,f+.181],[1.171*cos(j*pi/10),7.268+1.171*sin(j*pi/10),f+.181],.023,metal);
          arch(0,7.268,f+.19,.617,.041,.033,brass,metal);
          roseWindow(0,9.338,f+.122,.625);
          profile(0x963d2d,0,10.359,3.517,[[-2.29,0],[2.29,0],[0,2.369]],1.052);
          for(const s of [-1,1]){
            rod(milk,[s*2.536,10.242,4.263],[0,12.88,4.263],.139,stone,8);
            rod(limestone,[s*2.45,10.099,4.265],[0,12.597,4.265],.056,stone,6);
            box(dark,s*1.228,11.495,3.574,3.665,.166,1.47,roof,0,0,-s*.8);
          }
          roseWindow(0,11.185,4.148,.407);
          tube(brass,0,12.976,4.111,.036,.76,metal,10);
          bead(gold,0,13.351,4.111,.096);
          dentils(0,10.028,f+.059,4.54,17);
        });
      }
      at(0,0,0,side*pi/2,()=>{
        const f=2.307;
        for(let i=-1;i<=1;i++){
          const u=i*2.344;
          windowBay(u,1.345,f,.633,1.378);
          windowBay(u,4.428,f,.644,1.653,false,true);
          windowBay(u,7.647,f,.618,1.29);
          dormer(u,10.542,f-.169,.298);
        }
        for(const k of [-1,1])box(ivory,k*3.794,5.509,f,.241,9.108,.171);
        dentils(0,10.066,f+.057,7.817,32);
      });
    });
  }
  function makeClock(y,z){
    tube(slate,0,y,z,2.063,.18,stone,64,pi/2);
    part(circle,clock,0xffffff,0,y,z+.114,1.886,1.886,1);
    for(const [r,t,c] of [[2.128,.094,limestone],[2.036,.091,ivory],[1.93,.066,brass],[1.862,.038,slate]])
      ring(c,0,y,z+.131,r,t,c===brass?metal:stone);
    for(let i=0;i<48;i++){
      const a=i*pi/24;
      bead(i%4===0?gold:limestone,2.119*sin(a),y+2.119*cos(a),z+.178,i%4===0?.058:.036);
    }
    const pivot=new T.Group();pivot.applyMatrix4(frame.clone().multiply(new M().makeTranslation(0,y,z+.21)));
    pivot.name='指针';building.add(pivot);
    for(const [i,length] of [1.114,1.639,1.709].entries()){
      const r=i===2?.024:i?.079:.112;
      const pts=[[0,-.349],[r,-.214],[r*.56,.301],[r*1.32,length*.71],[0,length],[-r*1.32,length*.71],[-r*.56,.301],[-r,-.214]];
      const hand=new T.Mesh(relief(pts,.028,.007),phong({color:i===2?0xb34927:0x121d33}));
      hand.position.z=i*.043;pivot.add(hand);
    }
    bead(brass,0,y,z+.32,.124);
    clockworks.push(pivot);
  }
  function crown(){
    // 八角钟亭的檐口、铜皮和肋条由同一条旋转截面生成。
    function lathe(color,points,m,n=8){
      const geo=new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),n);
      geo.rotateY(pi/n);part(geo,m,color,0,0,0);
    }
    hipped(0,0,[[14.883,6.118,6.118],[15.058,5.719,5.719],[15.356,4.655,4.655],[16.541,3.372,3.372]],patina,.328);
    tube(iron,0,16.555,0,2.168,.13,metal,8);
    tube(whiteStone,0,16.694,0,2.109,.167,stone,8);
    for(let i=0;i<8;i++)at(0,0,0,i*pi/4,()=>{
      column(0,16.793,1.742,1.932,.131);
      box(copper,0,16.828,1.745,.536,.144,.52,roof);
      box(gold,0,18.655,1.747,.536,.048,.494,metal);
    });
    lathe(brass,[[.804,17.087],[.877,17.155],[.682,17.363],[.512,18.052],[.4,18.176],[.152,18.244],[.12,18.554]],metal,32);
    ring(gold,0,17.192,0,.815,.04,metal,true);
    tube(iron,0,18.542,0,.097,.447,metal);
    tube(brass,0,17.174,0,.033,.396,metal);
    bead(brass,0,17.029,0,.114);
    for(let i=0;i<8;i++)at(0,0,0,(i+.5)*pi/4,()=>{
      box(dark,0,17.194,1.674,1.362,.051,.067,metal);
      for(let j=-2;j<=2;j++)tube(brass,j*.246,16.982,1.674,.023,.404,metal,6);
    });
    for(const [y,r,h,c] of [[18.727,2.044,.15,ivory],[18.894,2.166,.163,limestone],[19,2.246,.084,brass]])tube(c,0,y,0,r,h,stone,8);
    const curve=[[2.31,19.017],[2.303,19.133],[1.953,19.237],[1.649,19.565],[1.295,20.272],[.765,20.981],[.475,21.255],[.25,21.85],[.066,22.28]];
    lathe(dark,curve,roof);
    for(let i=0;i<8;i++)at(0,0,0,(i+.5)*pi/4,()=>{
      for(let j=1;j<curve.length;j++)rod(copper,[0,curve[j-1][1],curve[j-1][0]],[0,curve[j][1],curve[j][0]],.042,roof);
    });
    bead(brass,0,22.172,0,.184);tube(brass,0,22.678,0,.044,1.321,metal);
    ring(brass,0,22.867,0,.391,.037);
    at(0,0,0,pi/2,()=>ring(brass,0,22.867,0,.391,.035));
    bead(gold,0,22.867,0,.129);
    const star=Array.from({length:16},(_,i)=>[sin(i*pi/8)*(i%2?.083:.279),cos(i*pi/8)*(i%2?.083:.279)]);
    profile(gold,0,23.515,0,star,.093,metal,.006);
  }
  function tower(){
    const w=5.502;
    for(const s of [-1,1]){
      box(grey,s*2.298,2.782,0,.897,5.554,7.174);
      box(limestone,s*2.242,2.666,0,.793,5.324,6.604);
      for(let j=-2;j<=2;j++){
        box(ivory,s*1.833,1.842,j*1.247,.153,3.442,.18);
        if(s===1)arch(0,3.564,j*1.247,1.753,.16,.202,ivory);
      }
    }
    box(0x6b5141,0,5.566,0,5.404,.267,7.109);
    wall(0xffeff3,0,7.464,0,5.581,3.785,7.261);
    wall(0xfff1ed,0,12.018,0,w,5.391,w);
    cornice(0,0,5.684,7.512,5.584);cornice(0,0,5.757,7.45,9.37);
    frontBack(()=>{
      arcade(0,3.558,4.548,1,0,3.432,1.831,.48);
      for(const s of [-1,1]){
        for(const z of [3.743,4.227])column(s*2.424,.122,z,3.333,.237);
        box(ivory,s*2.395,3.598,3.896,.989,.349,1.272);
        box(limestone,s*2.395,.22,3.896,.989,.44,1.265);
        box(ivory,s*2.521,7.602,3.662,.359,3.505,.253);
        lantern(s*2.113,4.605,4.025,.908);
        part(plane,bannerMat,0xffffff,s*2.103,7.574,3.881,.799,1.799,1);
        box(brass,s*2.103,8.546,3.879,1.032,.063,.063,metal);
        for(let j=-1;j<=1;j++)bead(gold,s*2.103+j*.274,6.658,3.877,.049);
      }
      for(let j=-1;j<=1;j++)windowBay(j*1.027,6.272,3.639,.406,j?1.64:2.072);
      box(ivory,0,6.068,3.917,3.247,.184,.732);
      for(let j=-8;j<=8;j++)tube(milk,j*.188,6.481,4.21,.046,.676,stone,8);
      box(limestone,0,6.842,4.207,3.238,.093,.161);
      dentils(0,9.103,3.686,5.521,21);
      box(dark,0,9.55,3.486,5.748,.184,1.034,roof,.134);
    });
    eachSide(()=>{
      makeClock(12.018,2.804);
      for(const s of [-1,1]){
        box(ivory,s*2.484,12.063,2.795,.313,5.099,.262);
        for(let i=0;i<10;i++)box(i%2?limestone:milk,s*2.484,9.818+i*.502,2.919,i%2?.351:.472,.458,.143);
        for(const k of [-1,1]){
          const u=s*1.882,v=12.04+k*1.861;
          ring(ivory,u,v,2.811,.269,.047,stone);
          profile(gold,u,v,2.898,[[0,-.255],[.074,-.065],[.241,0],[.07,.073],[0,.264],[-.076,.074],[-.243,0],[-.08,-.066]],.046,metal,.005);
        }
      }
      dentils(0,14.49,2.833,5.511,22);
    });
    cornice(0,0,w,w,9.676);cornice(0,0,w,w,14.705);
    for(const s of [-1,1])for(const k of [-1,1]){
      const x=s*2.633,z=k*2.633;
      box(limestone,x,15.125,z,.476,.923,.476);
      box(ivory,x,15.563,z,.581,.145,.577);
      part(new T.ConeGeometry(.396,1.214,4),roof,dark,x,16.192,z,1,1,1,0,pi/4);
      bead(gold,x,16.858,z,.089);
    }
    crown();
  }
  const world=new T.Group(),avenue=new T.Group(),train=new T.Group();
  world.name='星见学园都市';avenue.name='星川街区';train.name='星川环线电车';
  world.add(building,avenue,train);
  const anchor=city.getObjectByName('星见学园钟楼');
  building.position.copy(anchor.position);building.position.y=.075;
  building.scale.set(.0945,.092,.1);
  tower();
  for(const s of [-1,1]){wing(s);pavilion(s)}
  parent=avenue;avenue.scale.setScalar(.1);
  const vermilion=0xa64039,indigo=0x224568,clay=0x994b38;
  const enamel=phong({emissive:0x56c5ff}),opal=phong({emissive:0xff5971});
  const dome=new T.SphereGeometry(1,24,12,0,tau,0,pi/2);
  function cap(x,y,z,r,h,c,m=metal){
    part(dome,m,c,x,y,z,r,h,r);
    tube(brass,x,y,z,r+.053,.122,metal,24);
    for(let j=0;j<8;j++)at(x,y,z,j*pi/4,()=>{
      for(let i=0;i<7;i++){
        const pt=k=>[0,h*sin(k*pi/14),r*cos(k*pi/14)];
        rod(milk,pt(i),pt(i+1),.036,metal,5);
      }
    });
  }
  function gable(w,d,h,r,c){
    const a=w*.5+.28,b=d*.5+.29,slant=Math.hypot(a,r),angle=Math.atan2(r,a);
    for(const s of [-1,1]){
      const z=s*(b-.299);
      profile(ivory,0,h,z,[[-a+.19,0],[a-.19,0],[0,r-.093]],.12);
      ring(brass,0,h+r*.35,z+s*.099,.442,.062);
      part(circle,panes[1],milk,0,h+r*.35,z+s*.091,.418,.418,1,0,s>0?0:pi);
      box(trim,0,h+r*.35,z+s*.123,.065,.797,.063);
      box(trim,0,h+r*.35,z+s*.123,.797,.065,.063);
      box(c,s*a/2,h+r*.5,0,slant+.12,.161,b*2,roof,0,0,-angle*s);
      for(let i=-6;i<=6;i++)box(copper,s*a/2,h+r*.5+.079,b*i/6,slant,.07,.046,roof,0,0,-angle*s);
      for(const k of [-1,1])box(milk,s*a/2,h+r*.5,k*b,slant+.22,.21,.18,stone,0,0,-angle*s);
      box(dark,s*a,h,0,.173,.196,b*2,roof);
    }
    box(c,0,h+r+.082,0,.32,.16,d+.945,roof);
    box(clay,-w*.285,h+r*.774,-d*.201,.61,r*.91,.61);
    box(limestone,-w*.285,h+r*1.231,-d*.201,.78,.232,.78);
  }
  function showcase(w,d,c,style){
    const front=d/2;
    for(const s of [-1,1]){
      const x=s*w*.282;
      box(trim,x,2.263,front+.092,w*.318,2.128,.174);
      part(plane,panes[1],milk,x,2.29,front+.187,w*.299,1.894,1);
      for(let i=-1;i<=1;i++)box(brass,x+w*i*.076,2.331,front+.219,.041,1.911,.053,metal);
      for(const y of [1.43,2.02,2.947])box(c,x,y,front+.236,w*.327,.079,.108);
      for(let k=0;k<5;k++){
        const h=style==='书店'?.32+rnd()*.16:.17;
        box([gold,vermilion,ivory,copper,clay][k],x+(k-2)*w*.053,1.485+h/2,front+.248,w*.043,h,.12);
      }
      box(ivory,x,1.072,front+.266,w*.34,.249,.486);
      for(let k=-2;k<=2;k++){
        bead(green,x+k*.057*w,1.294,front+.331,.184,stone,.169);
        bead(k%2?gold:0xe86669,x+k*.057*w,1.439,front+.314,.106,stone);
      }
      box(trim,s*w*.104,2.007,front+.16,.114,2.427,.224);
      lantern(s*w*.392,3.014,front+.594,.86);
    }
    box(trim,0,2.068,front+.023,w*.196,2.48,.17);
    part(plane,panes[0],milk,0,2.322,front+.127,w*.151,1.357,1);
    box(brass,w*.056,1.933,front+.166,.071,.591,.085,metal);
    box(grey,0,.803,front+.318,w*.293,.251,.697);
    // 饰带下沿有独立半圆垂边，灯箱字面由棋盘统一绘制。
    const a=w*.918/11;
    for(let i=-5;i<=5;i++){
      const tint=i%2?c:milk;
      box(tint,i*a,3.242,front+.597,a+.003,.111,1.137,stone,.345);
      part(fan,stone,tint,i*a,3.084,front+1.124,a*.493,.183,1,0,0,pi);
    }
    box(brass,0,4.06,front+.267,w*.824,1.48,.491,metal);
  }
  function shop([name,x,z,width,depth,levels,c]){
    const w=width*10,d=depth*10,h=4.99+3.1*(levels-1);
    const halfTimber=['和果子铺','书店','咖啡店','面包房','可丽饼屋'].includes(name);
    const studio=name==='科学部';
    const neon=name==='游戏中心'||name==='电器街';
    const isBrick=['书店','咖啡店','放映厅','轻音社'].includes(name);
    at(x*10,0,z*10,0,()=>{
      wall(isBrick?0xffe7dc:halfTimber?0xffeccf:0xdce1de,0,(h+.86)/2,0,w,h-.86,d,isBrick?brick:stone);
      ledges(0,0,w,d,1,[[0,.244,.143,slate],[.243,.202,.107,limestone]]);
      for(let i=1;i<levels;i++){
        const y=5.229+3.1*(i-1);
        ledges(0,0,w,d,y-.384,[[0,.22,.116,c],[.122,.132,.16,ivory]]);
      }
      for(let f=0;f<4;f++)at(0,0,0,f*pi/2,()=>{
        const span=f%2?d:w,b=(f%2?w:d)/2;
        for(const s of [-1,1]){
          box(halfTimber?trim:c,s*(span/2-.141),h/2+.46,b+.06,.289,h-.81,.142);
          box(ivory,s*(span/2-.143),1.385,b+.12,.376,.767,.211);
        }
        for(let l=f===0?1:0;l<levels;l++){
          const y=l?5.381+3.1*(l-1):1.774;
          if(halfTimber&&f%2===0&&l>0){
            for(const k of [-1,1])windowBay(k*span*.216,y,b+.045,span*.144,1.363,true,f===0);
          }else{
            const n=Math.ceil(span/2.371),step=(span-.817)/n;
            for(let j=0;j<n;j++){
              const u=(j-(n-1)/2)*step;
              box(slate,u,y+.94,b+.05,step*.87,1.963,.119);
              part(plane,panes[(j+f+l+levels)%4],milk,u,y+.96,b+.121,step*.797,1.766,1);
              box(brass,u,y+.926,b+.142,.053,1.821,.052,metal);
              box(iron,u,y+1.443,b+.146,step*.796,.076,.048);
              box(ivory,u,y-.084,b+.142,step*.948,.153,.31);
            }
          }
        }
      });
      showcase(w,d,c,name);
      cornice(0,0,w,d,h);
      if(halfTimber){
        if(name==='和果子铺'){
          for(let j=0;j<2;j++)hipped(0,0,[[h+j*.98,w+.99-j*2.21,d+.92-j*1.9],[h+.29+j*.98,w-j*2.21,d-j*1.9],[h+1.03+j*.98,w-2.37-j*2.21,d-1.889-j*1.9]],slate,.376);
          for(const s of [-1,1])bead(0xc53736,s*w*.397,2.668,d/2+.947,.307,opal,.522);
        }else gable(w,d,h+.164,1.922,name==='书店'||name==='咖啡店'?patina:c);
      }else{
        wall(milk,0,h+.19,0,w,.117,d,floor);
        for(const s of [-1,1]){
          box(c,0,h+.437,s*d*.493,w,.54,.19);
          box(c,s*w*.493,h+.437,0,.19,.54,d);
          box(brass,0,h+.721,s*d*.493,w,.066,.22,metal);
        }
        if(studio){
          tube(ivory,0,h+.713,0,2.493,.954,stone,24);
          cap(0,h+1.219,0,2.429,2.287,patina,roof);
          rod(brass,[0,h+2.942,0],[1.794,h+4.149,1.963],.291,metal,12);
          rod(slate,[1.587,h+4.01,1.733],[1.847,h+4.182,2.024],.421,metal,12);
        }else if(name==='社团楼'){
          // 旧社团楼的红瓦阁楼连着屋顶排练室。
          hipped(0,0,[[h+.68,w+.142,d+.114],[h+1.159,w-.491,d-.536],[h+2.292,w-3.571,d-3.719]],clay,.37);
          for(const s of [-1,1])at(0,0,0,s<0?0:pi,()=>{
            box(whiteStone,0,h+1.342,d/2-.694,2.928,1.422,1.329);
            box(slate,0,h+1.487,d/2,2.516,.867,.147);
            for(let j=-2;j<=2;j++)box(milk,j*.46,h+1.476,d/2+.101,.064,.896,.086);
            box(patina,0,h+2.167,d/2-.743,3.294,.166,2.014,roof,.144);
          });
          tube(brass,0,h+3.298,0,.043,2.338,metal,6);
          box(vermilion,.674,h+3.994,0,1.379,.759,.051);
          bead(gold,0,h+4.514,0,.108);
        }else if(name==='广播大楼'){
          for(let j=0;j<3;j++){
            const a=j*tau/3;
            rod(j%2?milk:vermilion,[1.05*cos(a),h+.26,1.05*sin(a)],[0,h+4.158,0],.089);
          }
          for(let j=0;j<4;j++)tube(j%2?milk:vermilion,0,h+.52+j,0,1.083-j*.244,.135,metal,8);
          tube(iron,0,h+4.52,0,.055,2.682,metal,6);bead(0xff4749,0,h+5.86,0,.188,opal);
        }else if(name==='放映厅'){
          // 露天放映台和金色胶片卷盘。
          box(slate,0,h+.527,-.284,w-.357,.551,d-.475);
          for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
            box(clay,i*1.03,h+1.013,-2.66+j*1.1,.894,.463,.735);
            box(vermilion,i*1.03,h+1.33,-3.013+j*1.1,.904,.675,.153);
          }
          box(iron,0,h+1.968,1.523,6.389,2.835,.232);
          box(ivory,0,h+1.961,1.385,6.127,2.591,.079);
          for(const s of [-1,1]){
            const x=s*1.361;
            part(circle,metal,brass,x,h+2.134,1.711,1.308,1.308,1);
            for(let j=0;j<6;j++)part(circle,stone,iron,x+.834*cos(j*pi/3),h+2.134+.834*sin(j*pi/3),1.727,.296,.296,1);
            ring(gold,x,h+2.134,1.749,1.287,.056,luminous);
          }
          for(let i=-2;i<=2;i++){
            const ht=2.13-.491*Math.abs(i);
            box(i%2?brass:c,i*.799,h+ht*.5,d/2-.109,.8,ht,.571);
            box(gold,i*.799,h+ht*.5,d/2+.222,.144,ht,.107,luminous);
          }
          for(let i=-7;i<=7;i++)bead(gold,i*w*.052,4.879,d/2+.274,.082,luminous);
          for(const s of [-1,1])for(const k of [0,1])box(gold,s*(w*.453-k*.278),h-2.731,d/2+.213,.078,5.337,.12,luminous);
        }else{
          for(let j=0;j<2;j++){
            const u=(j-.5)*1.95;
            box(grey,u,h+.70,-.96,1.662,.992,1.76);
            tube(slate,u,h+1.224,-.96,.651,.1,stone,12);
            for(let k=-2;k<=2;k++)box(milk,u+k*.222,h+1.291,-.96,.074,.077,1.242);
          }
          if(neon)for(let i=-2;i<=2;i++){
            box(indigo,i*.683,h+1.36,1.13,.685,2.04,.216);
            box(i%2?0xf9be92:0x7cecff,i*.683,h+1.36,1.276,.404,i%2?1.534:.796,.101,i%2?opal:enamel);
          }
          else if(name==='车站百货')cap(0,h+.59,.86,1.697,1.28,copper);
          else for(let j=-2;j<=2;j++)box(0x314c6c,j*.977,h+.917,1.278,.932,.125,2.329,metal,.329);
        }
      }
    });
  }
  for(const lot of city.userData.shops)shop(lot);
  // 体育馆的拱顶用连续曲面和外露肋架构成，挑檐下留出完整的玻璃幕墙。
  at(-31.79,0,0,0,()=>{
    wall(milk,0,2.913,0,11.922,4.152,10.92);
    frontBack(()=>{
      for(let j=-2;j<=2;j++)windowBay(j*2.227,1.769,5.503,.888,1.853,true);
      for(let j=-4;j<=4;j++){
        const u=j*1.327,v=4.945+Math.sqrt(1-(u/6.24)**2)*3.177;
        box(indigo,u,(4.919+v)/2,5.442,1.349,v-4.919,.089);
        box(milk,u,(4.919+v)/2,5.546,.076,v-4.919,.107);
      }
      box(slate,0,4.966,5.523,12.318,.322,.419);
    });
    for(const s of [-1,1]){
      for(let j=-2;j<=2;j++){
        box(indigo,s*6,3.027,j*2.112,.199,2.399,1.949);
        box(milk,s*6.172,3.146,j*2.112,.319,3.736,.279);
        box(milk,s*6.091,3.615,j*2.112,.083,.123,1.952);
      }
      box(iron,s*6.208,5.008,0,.477,.273,11.643);
    }
    const pt=(j,z)=>[6.416*cos(j*pi/18),4.962+3.336*sin(j*pi/18),z];
    for(let i=0;i<18;i++){
      const geo=quadGeo([pt(i,5.868),pt(i,-5.868),pt(i+1,-5.868),pt(i+1,5.868)]);
      part(geo,i>=8&&i<10?enamel:roof,i>=8&&i<10?0x70c2d0:i%2?indigo:0x365d7c,0,0,0);
      for(let j=-4;j<=4;j++)rod(milk,pt(i,j*1.47),pt(i+1,j*1.47),j%4?.055:.112,stone,5);
    }
    for(const i of [4,8,10,14])rod(copper,pt(i,-5.917),pt(i,5.917),.071,metal);
  });
  at(-39.4,0,-21.06,0,()=>{
    for(const s of [-1,1]){
      for(let j=0;j<3;j++)for(let i=0;i<9;i++){
        const x=s*(1.08+i*1.109),z=-8.69-j*1.08;
        box((i+j)%3?0x29758d:milk,x,1.649+j*.578,z,.891,.211,.709);
        box((i+j)%3?0x347d98:milk,x,1.893+j*.578,z-.31,.898,.633,.113);
      }
      const x=s*10.21;
      tube(slate,x,3.623,-8.87,.103,6.299,metal,8);
      box(slate,x,6.573,-8.822,2.083,1.221,.298);
      for(let i=-1;i<=1;i++)for(const k of [-1,1])
        part(circle,luminous,0xfffbee,x+i*.603,6.562+k*.26,-8.648,.222,.222,1);
      for(let j=-3;j<=3;j++)box(milk,s*9.101,1.418,j*.539,.046,.983,.05);
      for(let j=0;j<4;j++)box(milk,s*9.101,1.09+j*.245,0,.051,.045,3.34);
    }
    for(let i=-7;i<=7;i++)box(milk,5.364,1.034,5.329+i*.117,.039,.014,.072);
  });
  for(let i=-2;i<2;i++)for(let j=-6;j<=6;j++)
    box(j%2?milk:vermilion,-47.3+j*.881,1.242,i*1.92+.96,.417,.109,.165);
  // 林荫庭院的小径与木长椅。
  for(const s of [-1,1]){
    const x=-4.7+s*5.2;
    for(let i=0;i<4;i++){
      const z=-5.5+i*3.7;
      for(const k of [-1,1]){
        box(limestone,x+k*1.448,.989,z,.098,.072,3.386);
        box(limestone,x,.989,z+k*1.629,2.886,.072,.098);
      }
      ring(brass,x,1.008,z,.498,.056,metal,true);
    }
    for(const z of [-3.31,3.27]){
      const u=-4.7+s*13.52;
      for(let i=-2;i<=2;i++)box(0xc67f4a,u+i*.221,1.985,z,.168,.089,3.412);
      for(const k of [-1,1])box(iron,u,2.264,z+k*1.455,1.415,.109,.102);
    }
    at(-12.47,0,20.63+s*3.56,0,()=>{
      for(let i=0;i<12;i++){
        const pt=j=>[3.117*sin(j*pi/6),4.273,3.117*cos(j*pi/6)];
        const [x,y,z]=pt(i),[u,v,w]=pt(i+1);
        const tint=i%2?milk:s<0?vermilion:0xe2a43f;
        part(quadGeo([[x,y,z],[u,v,w],[u*.15,5.388,w*.15],[x*.15,5.388,z*.15]]),stone,tint,0,0,0);
        rod(milk,[x,y,z],[0,5.588,0],.041,stone,5);
        part(quadGeo([[x,y,z],[x,y-.232,z],[u,y-.232,w],[u,v,w]]),stone,tint,0,0,0);
      }
      tube(brass,0,5.418,0,.514,.134,metal);
      bead(brass,0,5.643,0,.155);
      for(const k of [-1,1]){
        tube(milk,k*.927,2.636,0,.294,.631,stone,10);
        tube(clay,k*.927,2.964,0,.229,.044,stone,10);
      }
    });
  }
  // 池沿扶梯与起跳台。
  for(const s of [-1,1]){
    for(let j=0;j<2;j++){
      const x=-47.3+s*(3.55+j*.69);
      rod(milk,[x,.99,-5.13],[x,2.147,-5.13],.078);
      rod(milk,[x,2.147,-5.13],[x,2.147,-6.148],.078);
      rod(milk,[x,2.147,-6.148],[x,.99,-6.148],.078);
    }
  }
  // 星纹喷泉，半透明感的水线沿抛物线落到下层。
  at(2.83,0,20.63,0,()=>{
    for(const [r,y,h,c,m] of [[5.16,1.076,.416,limestone],[4.92,1.413,.321,ivory],[4.587,1.618,.146,0x349bc2,enamel],
      [1.004,2.785,2.334,ivory],[2.268,3.861,.394,limestone],[2.389,4.168,.226,milk],[2.186,4.311,.153,0x4cb2dc,enamel],[.574,4.876,1.207,brass,metal]])
      tube(c,0,y,0,r,h,m,32);
    for(const [r,y] of [[4.728,1.783],[2.336,4.401],[1.196,2.102]])ring(brass,0,y,0,r,.106,metal,true);
    ring(gold,0,6.534,0,1.114,.078,metal);
    for(let j=0;j<4;j++)part(relief([[-.192,0],[0,1.277],[.192,0]],.134),metal,gold,0,6.534,0,1,1,1,0,0,j*pi/2);
    for(let j=0;j<12;j++)at(0,0,0,j*pi/6,()=>{
      const pt=t=>[0,4.42-2.74*t+3.83*t*(1-t),1.877+2.191*t];
      for(let i=0;i<7;i++)rod(0x99ebff,pt(i/7),pt((i+1)/7),.057,enamel,5);
      bead(milk,0,1.789,4.017,.129,enamel);
      box(ivory,0,1.746,4.92,.285,.53,.547);
    });
  });
  // 星川四座小桥，桥下留出水道，灯柱与铁艺桥栏落在行车线以外。
  for(const z of [-32.82,-9.39,9.34,31.12])at(30.34,0,z,0,()=>{
    for(const s of [-1,1]){
      for(let j=-4;j<=4;j++){
        const y=1.937-.032*j*j;
        box(slate,j*1.373,y-.467,s*2.094,.148,1.133,.152);
        bead(brass,j*1.373,y+.19,s*2.094,.156,metal);
        if(j!==4)rod(vermilion,[j*1.373,y,s*2.094],[(j+1)*1.373,1.937-.032*(j+1)**2,s*2.094],.092);
        if(Math.abs(j)===4)lantern(j*1.373,2.327,s*2.094,1.38);
      }
    }
  });
  for(const z of [-25.61,-3.67,15.85,26.773])at(30.34+(z>0?2.17:-1.622),.479,z,.144,()=>{
    // 船底收尖，舷侧和篷顶分开着色。
    const hull=[[-.921,-1.512],[-.811,1.283],[0,2.202],[.811,1.283],[.921,-1.512],[0,-1.871]];
    part(relief(hull,.516,.045),stone,clay,0,.166,0,1,1,1,-pi/2);
    part(relief(hull,.122,0),stone,ivory,0,.457,0,1,1,1,-pi/2);
    box(iron,0,.611,0,1.478,.237,2.417);
    for(const k of [-1,1])for(const s of [-1,1])tube(trim,k*.68,1.053,s*.826,.075,1.139);
    box(patina,0,1.65,0,1.871,.178,2.236,roof);
    lantern(0,1.212,1.03,.948);
  });
  at(30.34,0,-14.94,0,()=>{
    for(const s of [-1,1]){
      for(let i=-6;i<=6;i++){
        box(slate,i*1.849,2.935,0,.264,.121,3.567);
        if(i<6)rod(brass,[i*1.849,1.511,s*1.97],[(i+1)*1.849,2.736,s*1.97],.081);
        if(i%3===0){
          box(iron,i*1.849,5.47,s*1.978,.117,5.517,.124);
          box(iron,i*1.849,8.206,0,.14,.155,4.217);
        }
      }
      box(brass,0,2.797,s*1.962,23.181,.149,.166);
      box(iron,0,7.907,s*.412,22.424,.051,.053);
    }
  });
  parent=train;train.scale.setScalar(.1);train.position.set(3.034,.31,-1.494);
  for(const s of [-1,1])at(s*3.372,0,0,s>0?0:pi,()=>{
    box(iron,0,.447,0,6.327,.666,2.726);
    box(milk,0,1.996,0,6.621,2.514,2.773);
    box(vermilion,0,1.385,0,6.646,.506,2.912);
    box(patina,0,3.314,0,6.572,.28,2.813);
    box(grey,0,3.594,0,2.344,.31,2.137);
    for(let i=-2;i<=2;i++)box(milk,i*.414,3.766,0,.121,.095,1.732);
    for(const k of [-1,1]){
      for(let j=-2;j<=2;j++){
        box(iron,j*1.231,2.379,k*1.403,1.118,1.167,.066);
        box(0xc4eaff,j*1.231,2.386,k*1.445,.977,1.046,.049,panes[j===1?2:1]);
        box(milk,j*1.231,2.557,k*1.473,1.087,.054,.042);
      }
      box(brass,k*1.861,1.954,k*1.457,.046,2.236,.035,metal);
      bead(milk,3.383,1.236,k*.968,.179,luminous);
      for(const u of [-2.364,2.364])tube(iron,u,.285,k*1.121,.319,.284,stone,10,pi/2);
    }
    box(indigo,3.341,2.276,0,.091,1.276,2.408);
    box(whiteStone,3.419,2.276,0,.057,1.269,.097);
  });
  flush();
  function setDay(t){
    for(const m of panes)m.emissiveIntensity=.028+(1-t)*1.342;
    clock.emissive.setRGB(1,.722,.352);clock.emissiveIntensity=.225+.74*(1-t);
    luminous.emissiveIntensity=.74+1.872*(1-t);
    enamel.emissiveIntensity=.119+.436*(1-t);opal.emissiveIntensity=.15+.926*(1-t);
    bannerMat.emissive.setRGB(.013,.02,.043);
    for(const [m,tint] of coatings){
      tint.emissive.copy(m.emissive);tint.emissiveIntensity=m.emissiveIntensity;
    }
  }
  function tick(date){
    const min=date.getMinutes()+date.getSeconds()/60,hour=date.getHours()%12+min/60;
    for(const dial of clockworks){
      dial.children[0].rotation.z=-hour*pi/6;
      dial.children[1].rotation.z=-min*pi/30;
      dial.children[2].rotation.z=-date.getSeconds()*pi/30;
    }
  }
  let lastSecond,day,close;
  function update(t,mix,detail){
    const now=Date.now(),second=Math.floor(now/1000);
    if(second!==lastSecond){lastSecond=second;tick(new Date(now))}
    if(day!==mix){day=mix;setDay(mix)}
    if(close!==detail){close=detail;for(const mesh of filigree)mesh.visible=detail}
    // 两车厢在桥端减速，车头行程不超过轨道边界。
    train.position.x=3.034+.443*sin(t*.509);
  }
  update(0,1,false);
  return {world,update};
}
