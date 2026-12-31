(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const canvas = $('#network'), ctx = canvas.getContext('2d');
  const info = $('#node-info'), query = $('#find-node'), results = $('#matches');
  const directory = $('#directory'), browse = $('#browse'), hint = $('#hint');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const past = JSON.parse($('#past-interests').textContent), data = window.mobilityMap;
  const mobile = () => canvas.clientWidth < 740;
  const button = (title, action, parent) => {
    const el = document.createElement('button');
    el.textContent = title;
    el.onclick = action;
    parent.append(el);
    return el;
  };
  let nodes, links, themes, W, H, dpr, sim, focus, hover, dragging, themeIndex = -1;
  let zoom = d3.zoomIdentity, paused = motion.matches, clock = 0, last = 0, dirty = true;
  let overview = null;
  let dark = false, visible = true, labels = [], fitZoom, anchor;
  const map = d3.select(canvas);
  const TAU = Math.PI * 2;
  const clamp = (v,min,max) => Math.min(max, Math.max(min,v));
  const isDark = () => document.documentElement.dataset.theme === 'dark';

  const msc = data.themes.length;
  const stage = d => d.group===msc ? '硕士 · MSc' : d.group<0 ? '硕士与博士' : '博士 · PhD';
  const projects = new Map([['ReMoE','remoe'],['FLAIR','flair']]);
  let angle = 0, radius, tilt, orbit, touching = false, holdUntil = 0;
  function dataset() {
    const index = new Map(), pairs = new Set(), all = [], edges = [];
    function concept(name,level,group,chapter,desc='',question='') {
      if (!index.has(name)) {
        const node = {name,level,group,chapter,desc,question,id:all.length,near:new Set(),groups:new Set()};
        all.push(node); index.set(name,node);
      }
      const node = index.get(name);
      if(group>=0) node.groups.add(group);
      return node;
    }
    function link(a,b,bridge=false) {
      if (a===b || !a || !b) return;
      const key = Math.min(a.id,b.id)+'/'+Math.max(a.id,b.id);
      if (pairs.has(key)) return;
      pairs.add(key);
      a.near.add(b); b.near.add(a);
      edges.push({source:a,target:b,bridge,curve:Math.sin(3.67*edges.length)*.19});
    }
    themes = [...data.themes,'硕士工作与兴趣'];
    const root = concept('Yilin Lyu',0,-1,-1,'硕士阶段的工作与兴趣，以及博士阶段的时空数据挖掘、城市计算和可解释人工智能研究。');
    const core = concept(data.title,1,0,7,data.question);
    link(root,core);
    data.chapters.forEach(([g,name,q,desc,topics],i) => {
      const hub = concept(name,1,g,i,desc,q);
      link(core,hub);
      topics.forEach(([title,body,words])=>{
        const topic = concept(title,2,g,i,body);
        link(hub,topic);
        for(const word of words.split(' ')) link(topic,concept(word,3,g,i));
      });
    });
    const visit = (d,chapter,parent,level) => {
      const n = concept(d.id,Math.min(3,level),msc,chapter);
      link(parent,n);
      d.children?.forEach(c=>visit(c,chapter,n,level+1));
    };
    past.forEach((n,g)=>visit(n,8+g,root,1));
    for (const [title,parent,desc] of [
      ['Hierarchical sampling','Conformance Checking','用层次聚类选择代表性轨迹，近似估计事件日志与流程模型的一致性。'],
      ['Mamba for process mining','Mamba','用序列模型估计流程一致性，减少逐条轨迹比对的开销。'],
      ['Learning with chatbots','AI in Education','分析学生与聊天机器人的互动，研究写作中如何规划、执行和反思。']
    ]) link(index.get(parent),concept(title,2,msc,8,desc));
    for(const [title,chapter,group,desc,related] of [
      ['时空数据挖掘',3,1,'Spatiotemporal Data Mining · 从跨地区、跨时间的出行记录中学习变化规律。',['分布偏移','ReMoE','偏移感知预测']],
      ['城市计算',5,2,'Urban Computing · 结合地理环境与移动轨迹，理解居民的活动和出行目的。',['FLAIR','轨迹语义','灾前疏散']],
      ['可解释人工智能',4,1,'Explainable AI (XAI) · 研究哪些输入影响了预测，以及如何解释模型在不同灾害下的行为。',['内生归因','ReMoE','归因方法']]
    ]){
      const topic=concept(title,2,group,chapter,desc);
      link(root,topic);
      for(const name of related) link(topic,index.get(name),true);
    }
    const bridges = [
      ...data.bridges, ['Time Series Analysis','偏移感知预测'],['Machine Learning','FLAIR'],
      ['Clustering','响应谱系'],['PyTorch','混合专家'],['Transformer','移动基础模型'],
      ['Process Mining','轨迹语义'],['Mamba for process mining','Conformance Checking'],
      ['Learning with chatbots','Self-Regulated Learning (SRL)']
    ];
    for(const [a,b] of bridges) link(index.get(a),index.get(b),true);
    return {all,edges};
  }

  function layout() {
    sim?.stop();
    // Anchor clusters on successive rings. D3 relaxes x/y within each cluster,
    // while its depth is preserved when the camera moves around the vertical axis.
    const ratio=clamp(W/H,.42,3.25);
    const width=1260*Math.sqrt(ratio), height=1160/Math.sqrt(ratio);
    const rand=d3.randomLcg(.741);
    // Angular position (radians), relative elevation, radial distance.
    const rings=[
      [-1.00,-.32,.36],[.24,-.38,.36], [1.52,-.22,.35],
      [-2.03,.04,.37],[2.93,-.18,.37],[1.01,.21,.39],
      [-.28,.30,.37],[.16,-.06,.18],[-.93,.34,.39],
      [2.42,.39,.40],[.04,.41,.40],[-2.78,.18,.39]
    ];
    for(const d of nodes) {
      const [phi,elevation,r]=rings[d.chapter]||[0,0,0];
      const spread=[0,0,.083,.136][d.level];
      const a=rand()*TAU, distance=Math.sqrt(rand())*spread;
      d.ax=width*(Math.sin(phi)*r+Math.cos(a)*distance);
      d.ay=height*(elevation+Math.sin(a)*distance);
      d.z=width*(Math.cos(phi)*r+spread*(rand()-.5)*1.65);
      d.x = d.ax+22*(rand()-.5); d.y = d.ay+22*(rand()-.5);
      d.vx = d.vy = 0;
      d.phase = rand()*TAU;
      d.r = projects.has(d.name)?17:[24,17+rand()*3,10+rand()*4,4+rand()**1.5*6.7][d.level];
      d.red = d.group===msc?'msc':d.level<=1 || projects.has(d.name) || d.groups.size>1 || rand()>.91;
    }
    sim=d3.forceSimulation(nodes)
      .force('topics', d3.forceLink(links).distance(l=>l.bridge?126:[0,225,81,47][l.target.level])
        .strength(l=>l.bridge ? .015:l.source.level===0 ? .024:l.target.level===2 ? .14:.28))
      .force('charge',d3.forceManyBody().strength(d=>d.level<2?-178:-46).distanceMax(255))
      .force('collide',d3.forceCollide(d=>d.r+(d.level<2?19:5)).iterations(2))
      .force('x',d3.forceX(d=>d.ax).strength(d=>[.9,.46,.085,.024][d.level]))
      .force('y',d3.forceY(d=>d.ay).strength(d=>[.9,.46,.085,.024][d.level]))
      .velocityDecay(.42).stop();
    sim.tick(105);
    radius=Math.max(...nodes.map(d=>Math.hypot(d.x,d.z)+d.r));
    // Bound an entire revolution, so fitting the view never clips the far side.
    tilt=Math.min(.15,.12*height/radius);
    const spanY=Math.max(...nodes.map(d=>Math.abs(d.y)+d.r))*2;
    const k=Math.min((W-28)/(radius*2.08),(H-28)/(spanY*1.16+tilt*radius*1.4),1.72);
    project();
    fitZoom = d3.zoomIdentity.translate(W/2,H/2-3).scale(k);
    zoomControl.scaleExtent([k*.53,k*6]);
    map.interrupt().call(zoomControl.transform,fitZoom);
    sim.alpha(0);
    dirty=true;
  }
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||(W===w&&H===h&&dpr===Math.min(devicePixelRatio,2))) return;
    W=w; H=h; dpr=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(W*dpr); canvas.height=Math.round(H*dpr);
    layout();
    if(focus) { overview=fitZoom; center(focus,false); }
  }

  // Each medallion is drawn once at high resolution. Rotation is projected
  // onto the short axis. A separate rim stays visible when the face turns away.
  const stamps = new Map();
  const icons = [
    'M-26 0H26M0-26V26M-20-17Q0-8 20-17M-20 17Q0 8 20 17M0-26C-19-14-19 14 0 26C19 14 19-14 0-26M-26 0A26 26 0 1 0 26 0A26 26 0 1 0-26 0',
    'M-25 19V-16L-9-23L8-16L25-23V12L8 21L-9 14Z M-9-23V14M8-16V21',
    'M-24 20L-8-10L4 4L13-7L25 17H-24M-23-15A5 5 0 1 0-13-15A5 5 0 1 0-23-15',
    'M-28 0H-16L-8-20L2 23L11-9L16 0H28',
    'M-25 19V-20M-25 19H25M-17 5L-6-6L4 1L22-18M10-18H22V-6',
    'M0-24L23-15V-3Q22 14 0 25Q-22 14-23-3V-15ZM-10-2L-3 6L12-10',
    'M-19 19C-20-6 18 2 16-16M-25 20A6 6 0 1 0-13 20A6 6 0 1 0-25 20M9-18A7 7 0 1 0 23-18A7 7 0 1 0 9-18',
    'M0-26L26-12L0 2L-26-12ZM-26 0L0 14L26 0M-26 12L0 26L26 12'
  ].map(s=>new Path2D(s));
  function stamp(red,i) {
    const key = [red,i,dark].join('-');
    if(stamps.has(key)) return stamps.get(key);
    const c=document.createElement('canvas'); c.width=c.height=128;
    const b=c.getContext('2d');b.translate(64,64);
    const color = red==='msc'?'#315d85':red?'#a6233b':'#303338', light=red==='msc'?'#9fc4e4':red?'#ffb5ba':'#d0d1d2';
    function ring(x,y,r,fill,stroke,lw) {
      b.beginPath();b.arc(x,y,r,0,TAU);
      if(fill){b.fillStyle=fill;b.fill()}
      if(stroke){b.strokeStyle=stroke;b.lineWidth=lw;b.stroke()}
    }
    const glow=b.createRadialGradient(-24,-29,0,0,0,57);
    glow.addColorStop(0,'#fff');glow.addColorStop(.4,red==='msc'?'#ebf6ff':red?'#fff1f1':'#f7f7f6');
    glow.addColorStop(.84,light);glow.addColorStop(1,'#fff');
    ring(0,0,56,glow,color,3.6);ring(-1,-1,49,null,'#fff',3);
    ring(1,1,45,null,red==='msc'?'#628aae':red?'#cc6579':'#828586',1.7);
    b.strokeStyle=color;b.lineWidth=5;b.lineCap='round';b.lineJoin='round';b.stroke(icons[i]);
    stamps.set(key,c);return c;
  }
  function coin(d) {
    const {sx:x,sy:y,sr:r} = d;
    const active=d===hover || d===focus;
    const red=d.red || active;
    const ink=red==='msc'?(dark?'#9ecaf1':'#385f85'):red?(dark?'#ff8999':'#ad263c'):(dark?'#d6d8df':'#393a40');
    ctx.save();ctx.translate(x,y);
    ctx.rotate(Math.sin(d.phase+clock*.27)*(d.level<2 ? .16:.47));
    const angle=d.phase+clock*(.16+.05*(d.id%7));
    const tilt=active?1:d.level<2 ? .85+.14*Math.cos(angle):.16+.84*Math.abs(Math.cos(angle));
    if(r>2.4){
      ctx.fillStyle=ink;
      ctx.beginPath();ctx.ellipse(r*.15,r*.06,(tilt*.92+.055)*r,r,0,0,TAU);ctx.fill();
      const w=2.24*r*tilt;
      ctx.drawImage(stamp(red,d.level<2?(d.chapter+1)%icons.length:d.id%8),-w*.55,-r*1.14,w,2.28*r);
    }else {
      ctx.fillStyle=ink;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();
    }
    ctx.restore();
    if(active||d.level===0) {
      ctx.strokeStyle=ink;ctx.lineWidth=1;
      const k=r+7;
      for(const a of [-1,1]) for(const b of [-1,1]){
        ctx.beginPath();ctx.moveTo(x+a*k,y+b*(k-6));ctx.lineTo(x+a*k,y+b*k);
        ctx.lineTo(x+a*(k-6),y+b*k);ctx.stroke();
      }
    }
  }
  function project() {
    const cos=Math.cos(angle),sin=Math.sin(angle);
    orbit={cos,sin};
    for (const d of nodes) {
      const z=d.z*cos-d.x*sin;
      d.depth=clamp((1+z/radius)/2,0,1);
      d.perspective=1/(1-.25*clamp(z/radius,-1,1));
      d.px=(d.x*cos+d.z*sin)*d.perspective;
      d.py=(d.y+z*tilt)*d.perspective;
    }
  }
  function draw() {
    project();
    dark=isDark();
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,W,H);
    const scale=zoom.k, level=scale/fitZoom.k, selected=hover||focus;
    ctx.imageSmoothingQuality='high';
    const paper=dark?'#131a24':'#fdfdfc', red=dark?'#ff94a1':'#aa1d37';
    const gray=dark?'#c4cbd4':'#616166';
    for(const d of nodes){
      d.sx=zoom.applyX(d.px);
      d.sy=zoom.applyY(d.py);
      d.sr=Math.max(d.level<=1?9:2.6,d.r*scale*(d.level>=2?1.30:1.16)*d.perspective**1.65);
      d.visible=themeIndex<0||d.level===0||d.groups.has(themeIndex);
      d.lit=selected && (d===selected || selected.near.has(d));
    }
    // Extend faint tangent lines from actual cross-topic relationships.
    if(!selected && themeIndex<0 && level<1.7) {
      ctx.strokeStyle=gray;
      ctx.globalAlpha=.105*(1.7-level);
      ctx.lineWidth=.8;
      ctx.beginPath();
      for(const l of links.filter(l=>l.bridge)){
        const a=l.source,b=l.target;
        const dx=b.sx-a.sx,dy=b.sy-a.sy;
        ctx.moveTo(a.sx,a.sy);
        ctx.quadraticCurveTo(a.sx-dx*.45+dy*l.curve,a.sy-dy*.45-dx*l.curve,
          a.sx-dx*2.6+dy*l.curve*2,a.sy-dy*2.6-dx*l.curve*2);
      }
      ctx.stroke();
    }
    for(const l of links) {
      const a=l.source,b=l.target;
      const near=selected&&(selected===a||selected===b), main=a.level<2;
      ctx.globalAlpha=near ? .75:!(a.visible&&b.visible) ? .035:selected ? .072:main ? .4:l.bridge ? .23:.28;
      if(!selected) ctx.globalAlpha*=.38+.60*(a.depth+b.depth);
      ctx.lineWidth=near?1.45:main?1:.75;
      ctx.strokeStyle=near?red:main&&a.group===msc?'#688fb4':main&&a.red?(dark?'#e797a3':'#9c6971'):gray;
      const dx=b.sx-a.sx,dy=b.sy-a.sy;
      ctx.beginPath();ctx.moveTo(a.sx,a.sy);
      ctx.quadraticCurveTo(a.sx+dx*.5-l.curve*dy,a.sy+dy*.5+l.curve*dx,b.sx,b.sy);
      ctx.stroke();
    }
    for(const d of [...nodes].sort((a,b)=>a.depth-b.depth)){
      if(d.sx<-d.sr||d.sx>W+d.sr||d.sy<-d.sr||d.sy>H+d.sr) continue;
      ctx.globalAlpha=d.lit?1:!d.visible ? .09:selected ? .25:Math.min(1,(d.level<=1 ? .69 : .24)+.84*d.depth);
      coin(d);
    }
    // Reticles pick out a handful of outer subjects on the overview.
    if(!selected&&themeIndex<0&&level<1.45&&!mobile()){
      ctx.globalAlpha=.35;ctx.strokeStyle=gray;ctx.lineWidth=.75;
      for(const d of nodes.filter(n=>n.level===2&&n.id%5===0)){
        const s=d.sr+6;
        for(const i of [-1,1])for(const j of [-1,1]){
          ctx.beginPath();ctx.moveTo(d.sx+i*s,d.sy+j*(s-5));
          ctx.lineTo(d.sx+i*s,d.sy+j*s);ctx.lineTo(d.sx+i*(s-5),d.sy+j*s);ctx.stroke();
        }
      }
    }
    ctx.globalAlpha=1;
    // Measure labels in CSS pixels, try both sides, and keep the winning hit boxes.
    labels=[];
    const reserved=[{x:W-155-W*.03,y:H-57,w:175,h:57}];
    const candidates=nodes.filter(d=>d.visible && d.sx>=0&&d.sx<=W&&d.sy>=0&&d.sy<=H &&
      (selected?d.lit||d.level<2:d.level<3||level>1.6||d.near.size>=2||d.id%8===0));
    const rank=d=>d===selected?-4:d.lit?-2+d.level*.1:projects.has(d.name) ? .6 : d.level-d.near.size*.005-d.depth*.22;
    candidates.sort((a,b)=>rank(a)-rank(b));
    const small=mobile();
    for(const d of candidates){
      const active=d===selected, hub=d.level<=1||projects.has(d.name);
      const main=hub||active||d.lit;
      if(!main && level<1.35 && labels.length>(small?15:43)) continue;
      const font=(d.level===0?17:hub?15:main?13:12)-(small?1:0);
      const q=hub&&!small&&!selected&&level>=.91 && d.group>=0 ? stage(d):'';
      const accent=d.group===msc?(dark?'#9cc9f2':'#365d83'):red;
      const face='"Segoe UI","Microsoft YaHei",sans-serif';
      const style=(main?'600 ':'500 ')+font+'px '+face;
      ctx.font=style;
      const tw=ctx.measureText(d.name).width;
      ctx.font='12px '+face;
      const w=Math.ceil(Math.max(tw,ctx.measureText(q).width))+12,h=q?41:font+9;
      const x=d.sx,y=d.sy,r=d.sr+5;
      const positions=[[x+r,y-h/2],[x-r-w,y-h/2],[x-w/2,y+r],[x-w/2,y-r-h]];
      if (d.preferred>0) positions.unshift(positions.splice(d.preferred,1)[0]);
      const pos=positions.find(([left,top])=>{
        if(left<2||left+w>W-2||top<2||top+h>H-2)return false;
        if(reserved.some(b=>left+w>b.x && left<b.x+b.w && top+h>b.y && top<b.y+b.h))return false;
        return !nodes.some(o=>o!==d&&o.level<=(main?1:2)&&Math.abs(o.sx-left-w/2)<o.sr+w/2&&Math.abs(o.sy-top-h/2)<o.sr+h/2);
      });
      if(!pos)continue;
      if(!d.preferred && !selected) d.preferred=positions.indexOf(pos);
      const [lx,ly]=pos;
      labels.push({x:lx,y:ly,w,h,d});
      reserved.push({x:lx-3,y:ly-2,w:w+6,h:h+4});
      ctx.globalAlpha=selected&&!d.lit ? .5:1;
      ctx.fillStyle=active?accent:paper;
      ctx.save();ctx.globalAlpha*=main ? .94:.77;
      ctx.beginPath();ctx.roundRect(lx,ly,w,h,3);ctx.fill();ctx.restore();
      ctx.fillStyle=active?paper:main?accent:gray;
      ctx.font=style;ctx.textBaseline='middle';
      ctx.fillText(d.name,lx+6,ly+(q?12:h/2)+.6);
      if(q){ctx.font='12px '+face;ctx.fillStyle=gray;ctx.fillText(q,lx+6,ly+30)}
    }
    ctx.globalAlpha=1;
  }
  function spinning(){
    return !paused && !focus && !dragging && !hover && !touching && themeIndex<0;
  }
  function frame(now){
    if(visible && !document.hidden && (dirty || (spinning() && now>holdUntil && now-last>32))){
      if(spinning() && now>holdUntil) {
        const dt=Math.min((now-last)/1000,.09);
        clock+=dt;
        angle=(angle+dt*TAU/125)%TAU;
        if(sim.alpha()>.001)sim.tick();
      }
      last=now;dirty=false;draw();
    }
    requestAnimationFrame(frame);
  }
  function pick(x,y){
    const box=labels.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);
    if(box)return box.d;
    let result=null,dist=mobile()?9:5;
    for(const d of nodes) {
      if(!d.visible)continue;
      const z=Math.hypot(d.sx-x,d.sy-y)-d.sr;
      if(z<dist){result=d;dist=z}
    }
    return result;
  }
  // At overview scale drag the globe. Zooming in switches back to panning.
  const rotateGesture=e=>!focus && themeIndex<0 && !e.shiftKey && !e.touches && !e.button && zoom.k<=fitZoom.k*1.05;
  const zoomControl=d3.zoom().clickDistance(4)
    .filter(e=>e.type==='wheel'||e.touches?.length>1||(!rotateGesture(e)&&!e.button&&!pick(...d3.pointer(e.touches?.[0]||e,canvas))))
    .on('start',()=>{touching=true})
    .on('zoom',e=>{zoom=e.transform;dirty=true})
    .on('end',()=>{touching=false;holdUntil=performance.now()+900});
  map.call(d3.drag().clickDistance(4).subject(e=>{
    const d=pick(e.x,e.y);
    return d ? {d,x:d.sx,y:d.sy} : rotateGesture(e.sourceEvent) ? {x:e.x,y:e.y} : null;
  }).on('start',e=>{
    dragging=e.subject.d || 'orbit';
    hideHint();map.interrupt();canvas.style.cursor='grabbing';
  }).on('drag',e=>{
    const d=e.subject.d;
    if(!d){
      angle+=e.dx*4/W;
      tilt=clamp(tilt+e.dy*1.3/H,-.48,.48);
      dirty=true;
      return;
    }
    // Move on the camera plane, then rotate the displacement back to world space.
    const dx=(zoom.invertX(e.x)-d.px)/d.perspective;
    d.x+=dx*orbit.cos;
    d.z+=dx*orbit.sin;
    d.y+=(zoom.invertY(e.y)-d.py)/d.perspective;
    project();
    sim.alpha(.18);dirty=true;
  }).on('end',e=>{
    holdUntil=performance.now()+950;
    dragging=null;canvas.style.cursor='grab';dirty=true;
  })).call(zoomControl).on('dblclick.zoom',null);
  function moveTo(t,animate=true) {
    map.interrupt();
    const subject=paused||!animate?map:map.transition().duration(500);
    subject.call(zoomControl.transform,t);
  }
  function center(d,animate=true){
    const k=Math.max(fitZoom.k*(mobile()?2.3:1.6),zoom.k);
    moveTo(d3.zoomIdentity.translate(W*(mobile() ? .5:.61),H*(mobile() ? .31:.5)).scale(k).translate(-d.px,-d.py),animate);
  }
  function hideHint(){
    hover=null;hint.hidden=true;dirty=true;
  }
  canvas.onpointermove=e=>{
    if(dragging||e.buttons||e.pointerType==='touch')return;
    if(hover && Math.hypot(hover.sx-e.offsetX,hover.sy-e.offsetY)<hover.sr+4)return;
    const d=pick(e.offsetX,e.offsetY);
    canvas.style.cursor=d?'pointer':'grab';
    if(d===hover)return;
    hideHint();hover=d;
    if(!d||labels.some(l=>l.d===d))return;
    hint.textContent=d.name+' · '+stage(d);hint.hidden=false;
    hint.style.left=clamp(e.offsetX+16,4,W-hint.offsetWidth-6)+'px';
    hint.style.top=clamp(e.offsetY-37,4,H-hint.offsetHeight-6)+'px';
  };
  canvas.onpointerleave=hideHint;
  canvas.onpointerdown=e=>{anchor=[e.offsetX,e.offsetY];hideHint()};
  canvas.onclick=e=>{
    if(!anchor||Math.hypot(e.offsetX-anchor[0],e.offsetY-anchor[1])>5)return;
    const d=pick(e.offsetX,e.offsetY);
    if(d && d!==focus) select(d);else dismiss();
  };
  function remember() {
    const state = new URLSearchParams();
    if(focus) state.set('node',focus.name);
    const hash=state.toString();
    history.replaceState(null,'',location.pathname+location.search+(hash?'#'+hash:''));
  }
  function dismiss() {
    if(focus && overview) moveTo(overview);
    overview=null;
    clear();
    remember();
  }
  function clear(){
    focus=null;info.hidden=true;hideHint();results.hidden=true;query.value='';
  }
  function select(d){
    if(themeIndex>=0 && !d.groups.has(themeIndex)) {
      filter(-1);
      overview=fitZoom;
    } else if(!focus) overview=zoom;
    clear();focus=d;info.hidden=false;
    remember();
    const related=Array.from(d.near).sort((a,b)=>a.level-b.level);
    info.dataset.stage=d.group===msc?'msc':'phd';
    info.querySelector('.label-id').textContent=stage(d)+(d.group>=0&&d.group!==msc?'  /  '+themes[d.group]:'');
    info.querySelector('.project-link')?.remove();
    if(projects.has(d.name)){
      const a=document.createElement('a');
      a.className='project-link';a.href='/#'+projects.get(d.name);a.textContent='查看论文与框架图 ↗';
      info.querySelector('p').after(a);
    }
    info.querySelector('h2').textContent=d.name;
    info.querySelector('p').textContent=d.desc||related.find(n=>n.level===2&&n.desc&&n.group===d.group)?.desc||'';
    const list=info.querySelector('.neighbors');list.replaceChildren();
    const label=document.createElement('span');label.textContent='关联节点 · '+related.length;list.append(label);
    related.forEach(n=>button(n.name,()=>select(n),list));
    info.scrollTop=0;center(d);
  }
  function filter(i) {
    clear();themeIndex=i;overview=null;remember();
    Array.from($('#themes').children).forEach((b,k)=>b.setAttribute('aria-pressed',k===i+1));
    directory.querySelectorAll('section').forEach(el=>el.hidden=i>=0&&Number(el.dataset.theme)!==i);
    if(i<0) {moveTo(fitZoom);return}
    const ns=nodes.filter(n=>n.groups.has(i));
    const [x,x2]=d3.extent(ns,d=>d.px),[y,y2]=d3.extent(ns,d=>d.py);
    const k=Math.min((W-60)/(x2-x+110),(H-45)/(y2-y+90),fitZoom.k*2.7);
    moveTo(d3.zoomIdentity.translate(W/2,H/2).scale(k).translate(-(x+x2)/2,-(y+y2)/2));
  }
  function load(){
    clear();themeIndex=-1;overview=null;
    const db=dataset();nodes=db.all;links=db.edges;
    $('#counts').textContent=nodes.length+' NODES · '+links.length+' LINKS';
    $('#themes').replaceChildren();directory.replaceChildren();
    ['全部',...themes].forEach((name,i)=>{
      const b=button(name,()=>filter(themeIndex===i-1?-1:i-1),$('#themes'));
      b.setAttribute('aria-pressed',i===0);
    });
    let section;
    for(const d of nodes){
      if(d.level<2 || (d.level===2&&(d.group!==msc || d.desc))){
        section=document.createElement('section');section.dataset.theme=d.group;
        section.dataset.stage=d.group===msc?'msc':'phd';
        section.dataset.era=stage(d);directory.append(section);
      }
      button(d.name,()=>{
        select(d);canvas.scrollIntoView({block:'center',behavior:paused?'instant':'smooth'});
      },section);
    }
    if(W)layout();else resize();
  }
  function suggest(){
    const q=query.value.trim().toLowerCase();
    results.replaceChildren();results.hidden=!q;
    if(!q)return;
    const rank=d=>d.name.toLowerCase()===q?0:d.name.toLowerCase().startsWith(q)?1:
      d.name.toLowerCase().includes(q)?2:d.desc.toLowerCase().includes(q)?3:4;
    const hits=nodes.filter(d=>rank(d)<4).sort((a,b)=>rank(a)-rank(b));
    if(!hits.length)results.textContent='未找到相关节点';
    hits.slice(0,12).forEach(d=>{
      const item=button(d.name,()=>select(d),results);
      const era=document.createElement('small');era.textContent=stage(d);item.prepend(era);
    });
  }
  query.oninput=suggest;query.onfocus=suggest;
  query.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Enter'&&!results.hidden)results.querySelector('button')?.click();
    if(e.key==='ArrowDown'&&!results.hidden){e.preventDefault();results.querySelector('button')?.focus()}
  };
  results.onkeydown=e=>{
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    (e.key==='ArrowUp'?e.target.previousElementSibling||query:e.target.nextElementSibling)?.focus();
  };
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.lookup'))results.hidden=true});
  document.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'){
      if(!results.hidden){ results.hidden=true; query.value=''; }
      else dismiss();
    }
    if(e.key==='/'&&e.target!==query){e.preventDefault();query.focus()}
  });
  $('#fit').onclick=()=>{angle=0;layout();filter(-1)};
  info.querySelector('.dismiss').onclick=dismiss;
  function play(){
    $('#play').title=paused?'自动旋转':'暂停旋转';
    $('#play').setAttribute('aria-label',$('#play').title);
    $('#play path').setAttribute('d',paused?'M6 4L20 12L6 20Z':'M8 5v14M16 5v14');
  }
  $('#play').onclick=()=>{paused=!paused;play()};
  motion.onchange=e=>{paused=e.matches;play()};
  for(const [id,k] of [['plus',1.35],['minus',1/1.35]]){
    $('#'+id).onclick=()=>{map.interrupt();(paused?map:map.transition().duration(230)).call(zoomControl.scaleBy,k)};
  }
  browse.onclick=()=>{
    directory.hidden=!directory.hidden;browse.setAttribute('aria-expanded',!directory.hidden);
    if(!directory.hidden)directory.scrollIntoView({block:'start',behavior:paused?'instant':'smooth'});
  };
  for(let i=0;i<8;i++){
    const tick=document.createElement('span');tick.textContent=String(800-100*i).padStart(4,'0');
    $('.atlas-scale').append(tick);
  }
  new MutationObserver(()=>dirty=true).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;dirty=true}).observe(canvas);
  function restore() {
    const state=new URLSearchParams(location.hash.slice(1));
    if(!nodes) load(); else filter(-1);
    const d=nodes.find(n=>n.name===state.get('node'));
    if(d)select(d);
  }
  window.addEventListener('hashchange',restore);
  restore(); play(); requestAnimationFrame(frame);
})();
