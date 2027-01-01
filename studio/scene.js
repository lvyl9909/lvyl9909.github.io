import * as T from './three.js';
import { GLTFLoader } from './GLTFLoader.js';

// A sticker is specified in pixels of the approved front-camera render.
// Use the Blender pins for positioning, with a raycast fallback for older models.
const stickers={
  running:[486,324,100,96], papers:[757,731,79,100],
  yuwan:[417,636,107,109], hyj:[736,608,102,113], poker:[422,741,88,87]
};

// Subject, magnification, yaw, pitch, roll, horizontal and vertical framing.
const shots={
  experience:['papers',1.81,46,-7,-5,.35,.641],
  research:['running',1.84,-38,6,2,.68,.292],
  papers:['papers',3.15,73,-2,0,.34,.56],
  running:['running',2.72,-32,14,4,.68,.372],
  poker:['poker',3.06,-70,-3,-2,.668,.566],
  yuwan:['yuwan',2.6,-49,2,-4,.672,.493],
  hyj:['hyj',2.84,56,3,3,.33,.48]
};

// In the orthographic camera, depth changes linearly with distance. The
// anchor is always 12 scene units away, regardless of the camera's orbit.
function lens(gl, camera) {
  const buffer=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    samples:Math.min(gl.capabilities.maxSamples,2)
  });
  const pass=new T.Scene();
  const passCamera=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const uniforms={
    paint:{value:buffer.texture},zmap:{value:buffer.depthTexture},
    range:{value:new T.Vector2(camera.near,camera.far)},strength:{value:0},
    stepUV:{value:new T.Vector2()},lock:{value:new T.Vector2()}
  };
  const mat=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 vUv;
      uniform vec2 stepUV,range,lock;
      uniform float strength;
      uniform sampler2D paint,zmap;
      void main(){
        float depth=mix(range.x,range.y,texture2D(zmap,vUv).x);
        float radial=length((vUv-lock)/stepUV);
        float coc=smoothstep(.067,.92,abs(depth-12.));
        float radius=strength*max(coc*.90,.56*smoothstep(.14,.47,radial));
        vec4 color=texture2D(paint,vUv);
        if(radius>.00045){
          vec2 dir=vec2(1.,0.);
          mat2 spin=mat2(-.73737,.67549,-.67549,-.73737);
          for(int i=0;i<18;i++){
            dir=spin*dir;
            vec2 shift=dir*sqrt((float(i)+.5)/18.)*radius;
            color+=texture2D(paint,vUv+shift*stepUV);
          }
          color/=19.;
        }
        if(color.a>.001)color.rgb/=color.a;
        gl_FragColor=color;
        #include <colorspace_fragment>
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        gl_FragColor.rgb=(gl_FragColor.rgb+.018*(grain-.5))*gl_FragColor.a;
      }`
  });
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);
  quad.frustumCulled=false;
  pass.add(quad);
  return (scene,amount,x,y)=>{
    if(amount<.02){gl.render(scene,camera);return}
    const w=gl.domElement.width,h=gl.domElement.height;
    buffer.setSize(w,h);
    uniforms.lock.value.set(x,1-y);
    uniforms.stepUV.value.set(h/w,1);
    uniforms.strength.value=amount*.0085;
    gl.setRenderTarget(buffer);
    gl.render(scene,camera);
    gl.setRenderTarget(null);
    gl.render(pass,passCamera);
  };
}

export async function studio(canvas,sections,boot) {
  const gl = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
  const loader = new GLTFLoader();
  const bytes = await boot.model;
  const original = () => loader.loadAsync(new URL('Yilin.glb', import.meta.url).href);
  const {scene} = bytes ? await loader.parseAsync(bytes, '').catch(original) : await original();
  const camera = new T.OrthographicCamera(-1,1,1,-1,.01,40);
  camera.position.z = 12;
  const render=lens(gl,camera);
  const eyes = ['Eye_Left','Eye_Right'].map(name=>scene.getObjectByName(name));
  const frontRay=new T.Raycaster();
  scene.updateMatrixWorld(true);
  function point(x,y) {
    const p=new T.Vector3((x-561)/200,(701-y)/200,5);
    frontRay.set(p,new T.Vector3(0,0,-1));
    return frontRay.intersectObject(scene,true)[0]?.point??p.setZ(1);
  }
  const landmark=(id,x,y)=>scene.getObjectByName('pin_'+id)?.position.clone()??point(x,y);
  const nose=landmark('nose',577,612);
  const targets=document.querySelector('.targets');
  const markers=Object.entries(stickers).map(([id,[x,y,w,h]])=>({
    id,anchor:landmark(id,x,y),size:Math.max(w,h)/200,
    link:targets.querySelector('a[href="#'+id+'"]')
  }));
  for(const {link} of markers)link.dataset.label=link.getAttribute("aria-label");
  const anchors=new Map(markers.map(m=>[m.id,m.anchor]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:950px), (max-aspect-ratio:11/10)');
  const frame = document.querySelector('.scene');
  const {damp,lerp,smoothstep} = T.MathUtils;

  // Reuse the projected paint and the iris colors exported by Blender.
  // Socket shading stays attached to the lids as the eye rotates beneath them.
  scene.traverse(mesh=>{
    if (!mesh.isMesh) return;
    const mat = mesh.material;
    // The unpainted caps of the closed volumes should not cover nearby hair and skin.
    if(mat.name.includes('reverse')){mesh.visible=false;return;}
    const index = eyes.indexOf(mesh);
    if(mesh.name==='Face' && mesh.geometry.attributes.color) {
      mesh.material=new T.MeshBasicMaterial({map:mat.emissiveMap,side:T.DoubleSide});
      mesh.material.onBeforeCompile=shader=>{
        shader.vertexShader='attribute vec4 color; varying vec4 pigment;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\n pigment=color;');
        shader.fragmentShader='varying vec4 pigment;\n'+shader.fragmentShader.replace(
          '#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,pigment.rgb,pigment.a);');
      };
    } else if(mesh.name.startsWith('Sweep')) {
      mesh.material=new T.MeshBasicMaterial({map:mat.emissiveMap,vertexColors:true,side:T.DoubleSide});
    } else if(index<0 && mesh.geometry.attributes.color) {
      mesh.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    } else if (index < 0) {
      mesh.material = new T.MeshBasicMaterial({
        map:mat.emissiveMap, color:mat.emissive, side:T.DoubleSide
      });
    } else {
      if (!mesh.geometry.attributes.color) throw Error('Missing iris colors');
      const eye = new T.MeshBasicMaterial({vertexColors:true});
      eye.customProgramCacheKey = ()=> 'socket-'+index;
      eye.onBeforeCompile = shader=>{
        shader.uniforms.center = {value:mesh.position};
        shader.uniforms.falloff = {value:new T.Vector2(3,index?5.2:4.3)};
        shader.vertexShader = 'uniform vec3 center; uniform vec2 falloff; varying vec2 lid;\n'+
          shader.vertexShader.replace('#include <begin_vertex>', `
            #include <begin_vertex>
            vec3 local = (modelMatrix * vec4(position,1.)).xyz - center;
            lid = (local.xy - vec2(.01,.025))*falloff;
          `);
        shader.fragmentShader = 'varying vec2 lid;\n'+shader.fragmentShader.replace(
          '#include <color_fragment>',`
            #include <color_fragment>
            float shade = smoothstep(.04,1.0,length(lid));
            diffuseColor.rgb *= mix(vec3(1.),vec3(.52,.44,.394),shade);
            diffuseColor.rgb *= 1.0 - .25*smoothstep(.68,.96,lid.y);
          `);
      };
      mesh.material=eye;
    }
    if(/^(Cheeks|Pinna|Sideburn|Neck)/.test(mesh.name)||mesh.name==='Face'){
      const skin=mesh.material;
      const original=skin.onBeforeCompile;
      const ears=mesh.name.startsWith('Pinna');
      const face=mesh.name==='Face';
      skin.customProgramCacheKey=()=> 'skin:'+face+':'+ears;
      skin.onBeforeCompile=shader=>{
        original.call(skin,shader);
        shader.vertexShader='varying vec3 surface, nObj;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\n surface=position; nObj=normal;');
        shader.fragmentShader='varying vec3 surface, nObj;\n'+shader.fragmentShader.replace(
          '#include <color_fragment>',`
          #include <color_fragment>
          float grain=fract(sin(dot(floor(surface*193.),vec3(12.9898,78.233,53.472)))*43758.5453);
          float fleck=fract(sin(dot(floor(surface*82.),vec3(73.49,11.243,93.21)))*31811.544);
          float amount=${face?'pigment.a':'1.'};
          diffuseColor.rgb*=1.+(.076*(grain-.5)+.045*(fleck-.5))*amount;
          ${ears?`
          vec3 n=normalize(nObj)*sign(surface.x*nObj.x);
          float key=dot(n,normalize(vec3(.32,.72,.59)));
          diffuseColor.rgb*=.89+.43*key;
          diffuseColor.rgb+=vec3(.071,.042,.031)*pow(max(0.,key),6.);
          `:''}
          `);
      };
    }
    mat.dispose();
  });

  let w,h,small,target=0,previous=0,raf=0,pointer=null,converged=false;
  let pose=null,changing=false;
  const anchor=new T.Vector3(),rotation=new T.Euler(0,0,0,'YXZ');
  const rad=Math.PI/180;
  const gaze=eyes.map(()=>({yaw:.535,pitch:0}));
  function resize() {
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w||!h)return;
    small=mobile.matches&&h>540;
    gl.setPixelRatio(Math.min(2,Math.max(1.2,devicePixelRatio),Math.sqrt(2200000/(w*h))));
    gl.setSize(w,h,false);
    schedule();
  }
  function shot(index) {
    const id=sections[index].id;
    if(!index) {
      const height=small?Math.min(h*.93,w*1.54):h*.945;
      return [0,0,0,0,0,0,.5,(small?.14:.056)+height/(2*h),height/7.01];
    }
    const [key,zoom,yaw,pitch,roll,x,y]=shots[id];
    const center=anchors.get(key);
    const portraitHeight=small?Math.min(h*.78,w*1.22)*zoom:h*.945*zoom;
    const my={experience:.367,research:.235,papers:.309,running:.268,poker:.318,yuwan:.305,hyj:.31};
    const mx={experience:.54,research:.46,papers:.526,running:.48,poker:.46,yuwan:.453,hyj:.54};
    return [center.x,center.y,center.z,yaw,pitch,roll,
      small?mx[id]:x,small?my[id]:y,portraitHeight/7.01];
  }
  function compose(dt) {
    const i=Math.min(sections.length-2,Math.floor(target));
    const s=smoothstep(target-i,0,1),a=shot(i),b=shot(i+1);
    changing=false;
    pose=a.map((v,k)=>{
      const to=lerp(v,b[k],s);
      if(!pose||reduce.matches)return to;
      const value=damp(pose[k],to,7.8,dt);
      if(Math.abs(to-value)<(k===8?.03:.00015))return to;
      changing=true;
      return value;
    });
    const [ax,ay,az,yaw,pitch,roll,x,y,scale]=pose;
    anchor.set(ax,ay,az);
    camera.rotation.copy(rotation.set(-pitch*rad,yaw*rad,roll*rad,'YXZ'));
    camera.position.set(0,0,12).applyQuaternion(camera.quaternion).add(anchor);
    camera.left=-w*x/scale;
    camera.right=w*(1-x)/scale;
    camera.top=h*y/scale;
    camera.bottom=h*(y-1)/scale;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const active=Math.round(target);
    targets.hidden=false;
    for(const marker of markers) {
      const [px,py]=screen(marker.anchor);
      const place=(el,side)=>{
        el.style.width=el.style.height=side+'px';
        el.style.transform='translate3d('+(px-side/2)+'px,'+(py-side/2)+'px,0)';
      };
      const {link,id}=marker;
      const size=marker.size*scale;
      const close=sections[active].id===id;
      const opposite=(yaw>30&&['yuwan','poker'].includes(id))||(yaw< -30&&['hyj','papers'].includes(id));
      link.hidden=opposite||px<8||px>w-8||py<h*.09||py>h*(active&&small?.48:.855);
      if(!link.hidden){
        place(link,Math.max(30,size*1.035));
        link.classList.toggle('zoom-out',close);
        link.href=close?'#overview':'#'+id;
        link.setAttribute('aria-label',close?'Back to portrait':link.dataset.label);
      }
    }
    return scale;
  }
  function screen(p){
    const q=p.clone().project(camera);
    return [(1+q.x)*w*.5,(1-q.y)*h*.5];
  }
  function schedule(){
    if(!raf&&!document.hidden)raf=requestAnimationFrame(draw);
  }
  function draw(now) {
    raf=0;
    if(!w||!h)return;
    const dt=reduce.matches?1:Math.min(.05,(now-previous)/1000);
    previous=now;
    const scale=compose(dt);
    const [nx,ny]=screen(nose);
    const radius=Math.max(20,.37*scale);
    converged=!!pointer&&Math.hypot((pointer.x-nx)/1.04,pointer.y-ny)<radius*(converged?1.26:1);

    eyes.forEach((eye,i)=>{
      const state=gaze[i],side=i===0?1:-1;
      const [ex,ey]=screen(eye.position);
      let yaw=lerp(.535,pose[3]*.008,smoothstep(Math.abs(pose[3]),0,32)),pitch=0;
      if(converged){
        yaw=side*.563;
        pitch=.115;
      }else if(pointer){
        const dx=pointer.x-ex,dy=pointer.y-ey;
        const distance=Math.hypot(dx,dy,scale*1.61);
        const bias=T.MathUtils.clamp(pose[3]*.006,-.34,.34);
        yaw=bias+(.572-Math.abs(bias))*(dx/distance);
        pitch=(dy>0?(i?.144:.283):.337)*dy/distance;
      }
      state.yaw=damp(state.yaw,yaw,19,dt);
      state.pitch=damp(state.pitch,pitch,19,dt);
      if(Math.abs(yaw-state.yaw)+Math.abs(pitch-state.pitch)>.0005)changing=true;
      else {state.yaw=yaw;state.pitch=pitch}
      eye.rotation.set(state.pitch,state.yaw,0,'YXZ');
    });
    render(scene,smoothstep(pose[8]*7.01/(small?Math.min(h*.78,w*1.22):h*.945),1.13,2.68),pose[6],pose[7]);
    if (!canvas.classList.contains('ready')) performance.mark('portrait-ready');
    frame.classList.add('live');
    canvas.classList.add('ready');
    if(changing)schedule();
  }
  function aim(e){
    if(!e.isPrimary)return;
    const box=canvas.getBoundingClientRect();
    pointer={x:e.clientX-box.left,y:e.clientY-box.top};
    schedule();
  }
  function reset(){pointer=null;schedule()}
  window.addEventListener('pointermove',aim,{passive:true});
  window.addEventListener('pointerdown',aim,{passive:true});
  window.addEventListener('pointercancel',reset);
  document.documentElement.addEventListener('pointerleave',reset);
  window.addEventListener('blur',reset);
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',schedule);
  canvas.addEventListener('webglcontextlost',()=>{
    cancelAnimationFrame(raf);raf=0;
    frame.classList.remove('live');canvas.classList.remove('ready');
  });
  canvas.addEventListener('webglcontextrestored',resize);
  resize();
  if (boot.pointer) aim(boot.pointer);
  return index=>{target=index;schedule()};
}
