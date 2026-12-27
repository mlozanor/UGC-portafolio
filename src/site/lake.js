// The opening: a moonlit lotus lake drawn live with three.js. It rests once the page has scrolled past it.
// Throws if the browser has no WebGL; the page then shows the same words without the lake (see .no3d in site.css).
import * as T from "three";

export async function startLake() {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const $ = (s) => [...document.querySelectorAll(s)],
    canvas = document.getElementById("lake");
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  R.autoClear = true;
  R.setClearColor(0x060909, 1);
  let dpr = Math.min(devicePixelRatio || 1, 2),
    portrait = false;
  const cam = new T.PerspectiveCamera(40, 1, 0.1, 120),
    world = new T.Scene(),
    above = new T.Group();
  world.add(above);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    rr = (a, b) => a + (b - a) * rnd();

  /* ---------- shared light ---------- */
  const MOON = new T.Vector3(0.3, 0.5, -0.81).normalize();
  const time = { value: 0 },
    eye = { value: new T.Vector3() };
  const NOISE = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17;}`;
  const FOG = `vec3 haze(vec3 c,float d){return mix(vec3(.022,.034,.035),c,exp(-pow(d*.030,2.)));}`;

  /* ---------- ripples: a small wave simulation that follows the view ---------- */
  const N = 320,
    SPAN = 26,
    simOpt = {
      type: T.HalfFloatType,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      depthBuffer: false,
    };
  let simA = new T.WebGLRenderTarget(N, N, simOpt),
    simB = simA.clone();
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const simC = new T.Vector2(0, 0),
    simNext = new T.Vector2(),
    drops = [];
  const simMat = new T.ShaderMaterial({
    depthTest: false,
    uniforms: {
      t: { value: null },
      shift: { value: new T.Vector2() },
      px: { value: 1 / N },
      a: { value: new T.Vector4() },
      b: { value: new T.Vector4() },
    },
    vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec2 shift;uniform float px;uniform vec4 a,b;
  float s(vec2 p){return texture2D(t,p).r;}
  float seg(vec2 p,vec2 q,vec2 r){vec2 d=r-q;float k=clamp(dot(p-q,d)/max(dot(d,d),1e-6),0.,1.);return length(p-q-d*k);}
  void main(){vec2 p=u+shift;vec2 c=texture2D(t,p).rg;
   float l=(s(p+vec2(px,0))+s(p-vec2(px,0))+s(p+vec2(0,px))+s(p-vec2(0,px)))*.2+(s(p+px)+s(p-px)+s(p+vec2(px,-px))+s(p+vec2(-px,px)))*.05;
   float h=(2.*c.r-c.g+(l-c.r)*.95);h=mix(h,l,.012)*.9905;
   if(b.y>0.)h-=b.x*exp(-pow(seg(u,a.xy,a.zw)/b.y,2.));
   vec2 e=min(p,1.-p);h*=smoothstep(0.,.06,min(e.x,e.y));if(min(e.x,e.y)<0.){h=0.;c.r=0.;}
   gl_FragColor=vec4(clamp(h,-1.5,1.5),c.r,0.,1.);}`,
  });
  function pass(mat, target) {
    quad.material = mat;
    R.setRenderTarget(target);
    R.render(quad, flat);
    R.setRenderTarget(null);
  }
  const toSim = (x, z) => [(x - simC.x) / SPAN + 0.5, 0.5 - (z - simC.y) / SPAN];
  function stepSim() {
    const U = simMat.uniforms,
      d = drops.shift();
    U.shift.value.set((simNext.x - simC.x) / SPAN, -(simNext.y - simC.y) / SPAN);
    simC.copy(simNext);
    if (d) {
      U.a.value.set(...toSim(d[0], d[1]), ...toSim(d[2], d[3]));
      U.b.value.set(d[4], d[5] / SPAN, 0, 0);
    } else U.b.value.set(0, 0, 0, 0);
    U.t.value = simA.texture;
    pass(simMat, simB);
    [simA, simB] = [simB, simA];
  }
  const splashes = [];
  function drop(x, z, power = 0.5, size = 0.32, x2 = x, z2 = z) {
    if (drops.length < 12) drops.push([x, z, x2, z2, power, size]);
    splashes.push({ x: x2, z: z2, t: time.value, p: power });
    if (splashes.length > 14) splashes.shift();
  }

  /* ---------- words made of moonlight on the water ---------- */
  function words(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    draw(g, w, h);
    const s = document.createElement("canvas");
    s.width = w / 4;
    s.height = h / 4;
    const k = s.getContext("2d");
    k.filter = "blur(7px)";
    k.drawImage(c, 0, 0, w / 4, h / 4);
    const o = document.createElement("canvas");
    o.width = w;
    o.height = h;
    const q = o.getContext("2d");
    q.fillStyle = "#000";
    q.fillRect(0, 0, w, h);
    q.globalCompositeOperation = "lighter";
    const tint = (src, col) => {
      const t = document.createElement("canvas");
      t.width = w;
      t.height = h;
      const x = t.getContext("2d");
      x.drawImage(src, 0, 0, w, h);
      x.globalCompositeOperation = "source-in";
      x.fillStyle = col;
      x.fillRect(0, 0, w, h);
      q.drawImage(t, 0, 0);
    };
    tint(c, "#f00");
    tint(s, "#0f0");
    const t = new T.CanvasTexture(o);
    t.colorSpace = T.NoColorSpace;
    t.anisotropy = 8;
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    return t;
  }
  const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;
  const waterU = {
    t: { value: null },
    mirror: { value: null },
    res: { value: new T.Vector2() },
    simC: { value: new T.Vector2() },
    time,
    eye,
    moon: { value: MOON },
    w1: { value: blank },
    w2: { value: blank },
    r1: { value: new T.Vector4() },
    r2: { value: new T.Vector4() },
    lit: { value: 0 },
    lit2: { value: 0 },
  };
  const water = new T.Mesh(
    new T.PlaneGeometry(150, 170),
    new T.ShaderMaterial({
      uniforms: waterU,
      vertexShader: `varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `precision highp float;varying vec3 w;uniform sampler2D t,mirror,w1,w2;uniform vec2 res,simC;uniform float time,lit,lit2;uniform vec3 eye,moon;uniform vec4 r1,r2;${NOISE}${FOG}
  float amb(vec2 p){float a=time*.16;p+=vec2(vn(p*.35+a),vn(p*.35-a+9.))*1.1;
    return vn(p*vec2(.55,1.25)+vec2(a,a*.7))*.60+vn(p*vec2(1.3,3.1)+vec2(-a*1.3,a))*.26+vn(p*vec2(3.,7.5)+vec2(a*1.6,-a*2.))*.085;}
  float sim(vec2 p){vec2 q=vec2((p.x-simC.x)/${SPAN}.+.5,.5-(p.y-simC.y)/${SPAN}.);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;return texture2D(t,q).r;}
  vec2 word(sampler2D s,vec4 r,vec2 p){vec2 q=vec2((p.x-r.x)/r.z+.5,.5-(p.y-r.y)/r.w);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec2(0.);return texture2D(s,q).rg;}
  void main(){vec2 p=w.xz;vec3 V=eye-w;float d=length(V);V/=d;
   float e=.05+d*.002,a0=amb(p);vec2 ga=vec2(amb(p+vec2(e,0))-a0,amb(p+vec2(0,e))-a0)/e;
   float k=.085;vec2 gs=vec2(sim(p+vec2(k,0))-sim(p-vec2(k,0)),sim(p+vec2(0,k))-sim(p-vec2(0,k)))/(2.*k);
   vec2 g=ga*.115+gs*.55;vec3 n=normalize(vec3(-g.x,1.,-g.y));
   float up=max(dot(n,V),0.),F=.04+.96*pow(1.-up,5.);
   vec3 deep=mix(vec3(.012,.020,.021),vec3(.022,.046,.045),fbm(p*.22+a0*.6));
   deep+=vec3(.020,.034,.034)*(ga.x*.35+ga.y*.55);
   vec2 q=gl_FragCoord.xy/res;vec3 m=texture2D(mirror,q+vec2(-n.x*.16,n.z*.34)*clamp(9./d,.35,1.2)).rgb;
   vec3 r=reflect(-V,n);float mo=max(dot(r,moon),0.);
   vec3 sky=vec3(.045,.064,.068)+vec3(.30,.27,.24)*pow(mo,7.);
   vec3 c=deep+sky*(F*1.5+.13)+m*(.42+F*1.2);
   vec2 warp=p+g*vec2(.20,.30),a=word(w1,r1,warp),b=word(w2,r2,warp);float ink=a.r*lit+b.r*lit2,gl=a.g*lit+b.g*lit2;
   // broken moonlight, kept clear of the words
   float fine=vn(p*vec2(7.,17.)+vec2(time*.5,-time*.8))-.5;vec3 n2=normalize(n+vec3(fine*.13,0.,fine*.20));float g2=max(dot(reflect(-V,n2),moon),0.);
   c+=vec3(1.,.87,.76)*(pow(g2,300.)*.95+pow(g2,40.)*.06)*(1.-.9*clamp(gl*2.2,0.,1.));
   // crests catch the light when the water is touched
   float crest=dot(gs,normalize(vec2(-.3,.8)));c+=vec3(.62,.66,.66)*smoothstep(.02,.75,crest)*.42+vec3(.05,.07,.07)*crest;
   float shimmer=.80+.34*smoothstep(-.3,.5,ga.y+ga.x)+.25*smoothstep(.0,.5,crest);
   c+=vec3(.23,.20,.18)*gl;c=mix(c,vec3(.985,.955,.91)*shimmer,clamp(ink,0.,1.)*.93);
   gl_FragColor=vec4(haze(c,max(d-9.,0.)),1.);}`,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.z = -34;
  world.add(water);

  /* ---------- lotus flowers: every petal is one bent sheet ---------- */
  const F = []; // x, z, stem height, size, how open at rest
  const add = (x, z, y, s, open = 1) =>
    F.push({
      x,
      z,
      y,
      s,
      rest: open,
      bloom: 0,
      goal: open,
      off: new T.Vector3(),
      spin: rnd() * 6.3,
    });
  const HERO = [];
  const layout = [
    [-4.75, 2.6, 0.35, 1.2, 1],
    [4.9, 2.9, 0.3, 1.25, 1],
    [-8.4, -1.6, 0.55, 1.2, 1],
    [8.8, -1.3, 0.6, 1.25, 1],
    [-8.9, -7.2, 0.5, 1.0, 1],
    [9.3, -7.0, 0.5, 0.95, 1],
    [-10.5, -6.5, 0.8, 1.2, 0.9],
    [10.8, -6.2, 0.8, 1.2, 1],
    [-3.4, -1.6, 0.2, 0.55, 0.3],
    [3.6, -2.4, 0.25, 0.6, 0.35],
    [-11.4, -10.6, 0.6, 1.1, 1],
    [11.6, -11, 0.6, 1.1, 1],
    [-11.5, -14, 0.7, 1.2, 1],
    [12, -15, 0.7, 1.2, 1],
  ];
  layout.forEach((a) => add(...a));
  [
    [-3.35, -3.0, 0.2, 0.74, 1],
    [3.5, -3.4, 0.22, 0.78, 1],
    [-4.4, -8.5, 0.5, 0.95, 1],
    [4.5, -9, 0.5, 0.95, 1],
    [2.05, -0.1, 0.1, 0.42, 0.5],
  ].forEach((a) => {
    add(...a);
    F[F.length - 1].phone = true;
  }); // closer to the middle, for tall screens
  const TOP = -54,
    END = -156; // two places where the lake is seen from straight above
  [
    [-8.3, 4.4, 1.1],
    [8.0, 4, 1.2],
    [-6.6, -4.6, 1.05],
    [7.2, -5, 1.15],
    [9.2, 0, 0.9],
    [-9.4, 0, 0.95],
  ].forEach(([x, z, s]) => add(x, TOP + z, 0.35, s, 1));
  for (let z = -20.5; z > -84; z -= 3.1)
    for (const k of [-1, 1]) {
      const x = k * rr(3.4, 9.5),
        Z = z + rr(-1.3, 1.3);
      if (Math.abs(Z - TOP) > 7 && F.every((f) => Math.hypot(f.x - x, f.z - Z) > 2.7))
        add(x, Z, rr(0.25, 0.9), rr(0.6, 1.2), rnd() < 0.15 ? 0.35 : 1);
    }
  const MAXF = 26,
    slots = Array(MAXF).fill(-1),
    LAY = [
      [8, 2, 26, 1.16, 0.43],
      [8, 16, 44, 1.14, 0.43],
      [8, 32, 60, 1.06, 0.4],
      [7, 47, 74, 0.92, 0.35],
      [6, 60, 86, 0.72, 0.27],
    ]; // count, angle at base, angle at tip, length, width
  const inst = [];
  slots.forEach((_, i) =>
    LAY.forEach(([n, a, b, l, w], k) => {
      for (let j = 0; j < n; j++)
        inst.push([
          i,
          i * 2.4 + ((j + (k % 2) * 0.5) / n) * 6.2832 + rr(-0.09, 0.09),
          a + rr(-4, 4),
          b + rr(-7, 7),
          l * rr(0.94, 1.06),
          w * rr(0.92, 1.08),
          k / 4,
          rnd(),
        ]);
    }),
  );
  const petal = new T.InstancedBufferGeometry();
  {
    const g = new T.PlaneGeometry(2, 1, 6, 10);
    petal.index = g.index;
    petal.setAttribute("position", g.attributes.position);
  }
  petal.setAttribute(
    "A",
    new T.InstancedBufferAttribute(new Float32Array(inst.flatMap((v) => v.slice(0, 4))), 4),
  );
  petal.setAttribute(
    "B",
    new T.InstancedBufferAttribute(new Float32Array(inst.flatMap((v) => v.slice(4))), 4),
  );
  petal.instanceCount = inst.length;
  const fPos = { value: slots.map(() => new T.Vector4(0, -50, 0, 0.001)) },
    fDyn = { value: slots.map(() => new T.Vector4()) };
  const TILT = `vec3 lean(vec3 p,vec4 d){float a=d.x,b=d.z;p.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.yz;p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;return p;}`;
  const petals = new T.Mesh(
    petal,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { fPos, fDyn, time, eye, moon: { value: MOON } },
      vertexShader: `attribute vec4 A,B;uniform vec4 fPos[${MAXF}],fDyn[${MAXF}];uniform float time;varying vec3 w,nn;varying vec2 q;varying vec3 k;${TILT}
  vec3 P(float u,float v,float a0,float a1,float len,float wid){float da=a1-a0;if(abs(da)<.02)da=.02;float a=a0+da*v;
    float r=len*(sin(a)-sin(a0))/da,y=len*(cos(a0)-cos(a))/da;
    float s=wid*2.45*pow(v+.015,.70)*pow(max(1.-v,0.),.74);
    float cup=.42*s*u*u+.05*wid*(1.-u*u)*sin(v*3.14);vec3 p=vec3(r,y,u*s*(1.-.10*u*u));p.xy+=vec2(-sin(a),cos(a))*cup;return p;}
  void main(){int i=int(A.x+.5);vec4 f=fPos[i],d=fDyn[i];float o=clamp(d.w*1.25-(B.z)*.25,0.,1.);o=o*o*(3.-2.*o);
    float a0=mix(radians(58.+B.z*16.),radians(A.z),o),a1=mix(radians(112.),radians(A.w),o),br=sin(time*.7+B.w*6.)*.015;a0+=br;a1+=br*2.;
    float u=position.x,v=position.y+.5,e=.03,len=B.x*mix(.86,1.,o),wid=B.y;
    vec3 p=P(u,v,a0,a1,len,wid),pu=P(u+e,v,a0,a1,len,wid)-P(u-e,v,a0,a1,len,wid),pv=P(u,min(v+e,1.),a0,a1,len,wid)-P(u,max(v-e,0.),a0,a1,len,wid);
    vec3 n=normalize(cross(pv,pu)+vec3(0.,1e-5,0.));p.x+=.075;float c=cos(A.y),s=sin(A.y);mat3 m=mat3(c,0,s,0,1,0,-s,0,c);p=lean(m*p,d);n=lean(m*n,d);
    vec4 W=modelMatrix*vec4(p*f.w+f.xyz+vec3(0.,d.y,0.),1.);w=W.xyz;nn=mat3(modelMatrix)*n;q=vec2(u,v);k=vec3(B.z,B.w,o);gl_Position=projectionMatrix*viewMatrix*W;}`,
      fragmentShader: `varying vec3 w,nn;varying vec2 q;varying vec3 k;uniform vec3 eye,moon;${NOISE}${FOG}
  void main(){vec3 V=normalize(eye-w),n=normalize(nn);float dn=dot(n,V);bool inside=dn>0.;if(!inside)n=-n;
   float v=q.y,u=q.x;vec3 c=mix(vec3(1.,.95,.86),vec3(.985,.875,.875),smoothstep(.0,.42,v));c=mix(c,vec3(.93,.63,.69),smoothstep(.48,1.08,v+.10*fbm(vec2(u*3.+k.y*9.,v*4.))));
   c=mix(c,c*vec3(1.,.95,.95),k.x*.4);
   float vein=abs(fract(u*(5.5-2.*v)+.5+.12*vn(vec2(v*7.,k.y*20.)))-.5);c*=1.-.13*smoothstep(.17,.02,vein)*smoothstep(.02,.3,v)*(1.-v*.55);
   c*=.90+.20*fbm(vec2(u*5.+k.y*31.,v*2.2+k.y*7.))+.05*vn(vec2(u*26.,v*5.+k.y*9.));
   float lam=max(dot(n,moon),0.),wrap=max((dot(n,moon)+.55)/1.55,0.),back=pow(max(dot(-n,moon),0.),1.2),fill=max(dot(n,normalize(vec3(-.35,.75,.6))),0.);
   float ao=mix(.42,1.,smoothstep(.0,.5,v+.12*(1.-k.x)))*mix(.72,1.,smoothstep(0.,.9,u*u+v));
   vec3 L=vec3(.94,.97,1.02)*(wrap*.60+lam*.24)+vec3(1.06,.82,.81)*back*.58+vec3(1.,.93,.96)*fill*.62+.17;
   vec3 h=normalize(V+moon);float sp=pow(max(dot(n,h),0.),26.)*.17,rim=pow(1.-abs(dn),3.)*.20;
   c=c*L*ao+vec3(1.,.93,.9)*(sp+rim*wrap);c*=smoothstep(-.12,.42,w.y+(eye.y>0.?0.:0.))*.45+.55;
   gl_FragColor=vec4(haze(c,max(length(eye-w)-9.,0.)),1.);}`,
    }),
  );
  petals.frustumCulled = false;
  above.add(petals);
  // golden heart of each flower, and its stem
  function perFlower(geo, list, frag) {
    const g = new T.InstancedBufferGeometry();
    g.index = geo.index;
    g.setAttribute("position", geo.attributes.position);
    g.setAttribute("normal", geo.attributes.normal);
    g.setAttribute("A", new T.InstancedBufferAttribute(new Float32Array(list.flat()), 4));
    g.instanceCount = list.length;
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { fPos, fDyn, time, eye, moon: { value: MOON } },
        vertexShader: `attribute vec4 A;uniform vec4 fPos[${MAXF}],fDyn[${MAXF}];varying vec3 w,nn,l;varying float o;${TILT}
    void main(){int i=int(A.x+.5);vec4 f=fPos[i],d=fDyn[i];o=d.w;vec3 p=position,n=normal;l=p;
     if(A.w>.5){float a=A.z,c=cos(a),s=sin(a);p.x+=.14+A.y*.05;p.x+=p.y*p.y*mix(.05,1.1,o)*(.6+A.y);mat3 m=mat3(c,0,s,0,1,0,-s,0,c);p=m*p;n=m*n;p=lean(p,d);}
     else if(A.w<-.5){float h=f.y/f.w+.5;p.y=(p.y-.5)*h;p.xz+=vec2(d.x*-.0,0.);}else p=lean(p,d);
     vec4 W=modelMatrix*vec4(p*f.w+f.xyz+vec3(0.,d.y,0.),1.);w=W.xyz;nn=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*W;}`,
        fragmentShader: `varying vec3 w,nn,l;varying float o;uniform vec3 eye,moon;${NOISE}${FOG}void main(){vec3 n=normalize(nn);float k=max((dot(n,moon)+.6)/1.6,0.);vec3 c;${frag}
     gl_FragColor=vec4(haze(c*(k*.9+.25),max(length(eye-w)-9.,0.)),1.);}`,
      }),
    );
    m.frustumCulled = false;
    above.add(m);
  }
  const ids = slots.map((_, i) => i);
  perFlower(
    new T.CylinderGeometry(0.2, 0.1, 0.24, 18, 1).translate(0, 0.15, 0),
    ids.map((i) => [i, 0, 0, 0]),
    `float top=step(.262,l.y);vec2 q=l.xz*13.;vec2 g=fract(q)-.5;c=mix(vec3(.62,.60,.28),vec3(.93,.82,.42),top)*(1.-.45*top*smoothstep(.30,.18,length(g)));`,
  );
  perFlower(
    new T.CylinderGeometry(0.007, 0.006, 0.34, 4, 3).translate(0, 0.22, 0),
    ids.flatMap((i) =>
      Array.from({ length: 34 }, (_, j) => [i, rnd(), (j / 34) * 6.28 + rnd() * 0.2, 1]),
    ),
    `c=mix(vec3(.93,.70,.34),vec3(1.05,.93,.62),smoothstep(.2,.38,l.y));`,
  );
  perFlower(
    new T.CylinderGeometry(0.035, 0.04, 1, 6, 1),
    ids.map((i) => [i, 0, 0, -1]),
    `c=vec3(.16,.21,.13);`,
  );

  /* ---------- lily pads ---------- */
  const pads = [],
    free = (x, z, r) => pads.every((p) => Math.hypot(p[0] - x, p[1] - z) > (p[2] + r) * 0.86);
  const clear = (x, z, r) => z < 4.5 || Math.abs(x) > 2; // keep the name readable
  F.forEach((f) => {
    for (let j = 0; j < 7; j++) {
      const a = rnd() * 6.28,
        r = rr(0.6, 1.35) * (f.s * 0.5 + 0.6),
        d = r * rr(0.5, 1.5),
        x = f.x + Math.cos(a) * d,
        z = f.z + Math.sin(a) * d;
      if (
        free(x, z, r) &&
        clear(x, z, r) &&
        !(z < TOP + 5.2 + r && z > TOP - 5.4 - r && Math.abs(x) < 6.6 + r)
      )
        pads.push([x, z, r, a]);
    }
  });
  for (let i = 0; i < 2600 && pads.length < 560; i++) {
    const x = rr(-20, 20),
      z = rr(-178, 5),
      r = rr(0.35, 1.5);
    if (Math.abs(x) < 4.5 + rnd() * 5 && rnd() < 0.8) continue;
    if (
      free(x, z, r) &&
      clear(x, z, r) &&
      !(z < TOP + 5.2 + r && z > TOP - 5.4 - r && Math.abs(x) < 6.6 + r)
    )
      pads.push([x, z, r, rnd() * 6.28]);
  }
  const leafMat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...{ time, eye, moon: { value: MOON }, simC: waterU.simC }, t: waterU.t },
    vertexShader: `attribute vec4 A;uniform float time;uniform vec2 simC;uniform sampler2D t;varying vec3 w,nn;varying vec2 l;varying float s;
  void main(){float r=length(position.xy),a=atan(position.y,position.x)+A.w;s=fract(A.w*7.31+A.x);vec2 p=vec2(cos(a),sin(a))*r*(1.+.025*sin(a*7.+s*9.))*A.z;
   vec3 P=vec3(p.x+A.x,0.,p.y+A.y);vec2 q=vec2((P.x-simC.x)/${SPAN}.+.5,.5-(P.z-simC.y)/${SPAN}.);float h=(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)?texture2D(t,q).r:0.;
   float curl=pow(r,7.)*(.045+.13*s*(.5+.5*sin(a*2.+s*20.)));P.y=.035+s*.02+curl*A.z+sin(time*.6+A.x+A.y)*.012+p.x*.012*sin(time*.5+s*6.)+h*.16;
   nn=normalize(vec3(-cos(a)*pow(r,6.)*.55*(.3+s),1.,-sin(a)*pow(r,6.)*.55*(.3+s)));l=vec2(cos(atan(position.y,position.x)),sin(atan(position.y,position.x)))*r;vec4 W=modelMatrix*vec4(P,1.);nn=mat3(modelMatrix)*nn;w=W.xyz;gl_Position=projectionMatrix*viewMatrix*W;}`,
    fragmentShader: `varying vec3 w,nn;varying vec2 l;varying float s;uniform vec3 eye,moon;uniform float time;${NOISE}${FOG}
  void main(){float r=length(l),a=atan(l.y,l.x);vec3 V=normalize(eye-w),n=normalize(nn);
   float m=fbm(l*3.2+s*40.),fib=vn(vec2(a*22.,r*2.5+s*9.));vec3 c=mix(vec3(.105,.150,.125),vec3(.300,.345,.270),m*.75+.22*fib);c=mix(c,vec3(.34,.24,.215),smoothstep(.58,.9,fbm(l*2.+s*17.))*.55*smoothstep(.4,1.,r));
   float ve=abs(fract(a*2.55+.06*vn(l*6.))-.5);float vein=smoothstep(.055*(1.25-r)+.006,.0,ve*r)*smoothstep(1.,.55,r);c=mix(c,vec3(.46,.50,.40),vein*.42);
   c*=mix(.72,1.05,smoothstep(0.,.8,r));c+=vec3(.30,.29,.25)*smoothstep(.955,.995,r)*.55;
   vec3 bn=normalize(n+vec3(vn(l*9.+s*5.)-.5,0.,vn(l*9.+20.+s)-.5)*.16);float g=max(dot(reflect(-V,bn),moon),0.);
   c=c*(max(dot(n,moon),0.)*.95+.30)+vec3(.95,.90,.82)*(pow(g,7.)*.17+pow(g,60.)*.10);
   vec2 q=l*9.+s*13.,id=floor(q);vec2 o=vec2(h1(id),h1(id+7.))*.6+.2;float dd=length(fract(q)-o),R=.05+.09*h1(id+3.);if(h1(id+11.)>.70&&r<.93){float in1=smoothstep(R,R-.03,dd);c=mix(c,c*.55,in1*.6);c+=vec3(1.,.95,.88)*smoothstep(R*.42,0.,length(fract(q)-o+vec2(.25,-.3)*R))*in1*.9;}
   gl_FragColor=vec4(haze(c,max(length(eye-w)-9.,0.)),1.);}`,
  });
  const leaves = []; // in stretches of lake, so only the nearby ones are drawn
  for (let z = 6; z > -180; z -= 16) {
    const near = pads.filter((p) => p[1] <= z && p[1] > z - 16);
    if (!near.length) continue;
    const g = new T.InstancedBufferGeometry(),
      h = new T.RingGeometry(0.001, 1, 34, 5, 0.1, 6.08);
    g.index = h.index;
    g.setAttribute("position", h.attributes.position);
    g.setAttribute("A", new T.InstancedBufferAttribute(new Float32Array(near.flat()), 4));
    g.instanceCount = near.length;
    const m = new T.Mesh(g, leafMat);
    m.frustumCulled = false;
    m.userData.z = z - 8;
    above.add(m);
    leaves.push(m);
  }

  /* ---------- sparkles and floating pollen ---------- */
  const S = [];
  for (let i = 0; i < 760; i++) {
    const star = i < 480,
      z = rr(-176, 5);
    S.push(
      star ? [2.2 + rr(-1, 1) * rr(0.2, 3.4) + 0, 0.05, z, 1] : [rr(-10, 10), rr(0.3, 4), z, 0],
    );
  }
  const sg = new T.BufferGeometry();
  sg.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      S.flatMap((s) => s.slice(0, 3)),
      3,
    ),
  );
  sg.setAttribute(
    "k",
    new T.Float32BufferAttribute(
      S.flatMap((s) => [s[3], rnd()]),
      2,
    ),
  );
  const sparks = new T.Points(
    sg,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { time, scale: { value: 1 } },
      vertexShader: `attribute vec2 k;uniform float time,scale;varying vec2 K;varying float tw;void main(){K=k;vec3 p=position;if(k.x<.5){p.x+=sin(time*.2+k.y*40.)*.8;p.y+=sin(time*.33+k.y*70.)*.4;}
   vec4 v=modelViewMatrix*vec4(p,1.);tw=pow(max(sin(time*(.5+k.y*1.1)+k.y*90.),0.),k.x>.5?7.:2.);tw*=exp(-pow(max(-v.z-9.,0.)*.04,2.));gl_PointSize=scale*(k.x>.5?(.45+pow(k.y,3.)*1.):.09+.07*k.y)/-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec2 K;varying float tw;void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=length(p),a;if(K.x>.5){vec2 q=abs(p);a=exp(-r*r*60.)*1.3+exp(-q.x*38.)*pow(max(1.-q.y,0.),3.)*.8+exp(-q.y*38.)*pow(max(1.-q.x,0.),3.)*.55+exp(-r*7.)*.16;}else a=smoothstep(1.,0.,r)*.55;a*=smoothstep(1.,.8,r);gl_FragColor=vec4(vec3(1.,.87,.77)*a*tw,1.);}`,
    }),
  );
  sparks.frustumCulled = false;
  world.add(sparks);

  // the crescent moon, low over the far shore
  const moonMesh = new T.Mesh(
    new T.PlaneGeometry(26, 26),
    new T.ShaderMaterial({
      uniforms: { dawn: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 u;uniform float dawn;${NOISE}void main(){vec2 p=u*5.;float r=length(p),d=smoothstep(1.,.97,r),bite=smoothstep(.90,.98,length(p-vec2(.38,.20)));float m=d*bite;vec3 c=vec3(1.,.96,.89)*(.80+.28*fbm(p*3.4));float halo=exp(-max(length(p+vec2(.35,.2))-.6,0.)*1.15)*.20*(1.-r/5.);gl_FragColor=vec4(mix(vec3(.72,.74,.72),c,m),dawn*clamp(m*1.05+halo+d*.05,0.,1.)*smoothstep(1.,.7,length(u)));}`,
    }),
  );
  moonMesh.renderOrder = -1;
  above.add(moonMesh);

  /* ---------- the opening: a ruined rose window, the moon behind it, her name rising from the water ---------- */
  const WIN = -30,
    WR = 8,
    WY = 7.5,
    dawn = { value: 0 },
    near0 = { value: 0 },
    gone = { value: 0 };
  const rose = new T.Group();
  rose.position.set(0, WY, WIN);
  above.add(rose);
  {
    const s = new T.Shape(),
      P = (r, a) => new T.Vector2(Math.cos(a) * r * WR, Math.sin(a) * r * WR),
      ring = (r, x, y, n = 24) => {
        const h = new T.Path();
        for (let i = 0; i <= n; i++) {
          const a = (-i / n) * 6.2832,
            q = [x * WR + Math.cos(a) * r * WR, y * WR + Math.sin(a) * r * WR];
          i ? h.lineTo(...q) : h.moveTo(...q);
        }
        return h;
      };
    s.absarc(0, 0, WR * 1.04, 0, Math.PI * 2);
    for (let i = 0; i < 12; i++) {
      const m = -Math.PI / 2 + (i * Math.PI) / 6,
        w = Math.PI / 12,
        pts = [],
        half = (r) => w - 0.021 / r;
      for (let j = 0; j <= 4; j++) {
        const r = 0.185 + (j / 4) * 0.555;
        pts.push(P(r, m - half(r)));
      }
      for (let j = 0; j <= 36; j++) {
        const q = (j / 36) * 2 - 1,
          b = Math.abs(Math.sin((q + 1) * Math.PI * 2.5));
        pts.push(
          P(
            0.745 + 0.115 * Math.sqrt(1 - q * q) + 0.042 * Math.sqrt(b) * (1 - 0.3 * Math.abs(q)),
            m + half(0.8) * q * (1 - 0.06 * b),
          ),
        );
      }
      for (let j = 4; j >= 0; j--) {
        const r = 0.185 + (j / 4) * 0.555;
        pts.push(P(r, m + half(r)));
      }
      s.holes.push(new T.Path(pts.reverse()));
      const a = m + w;
      s.holes.push(ring(0.026, Math.cos(a) * 0.885, Math.sin(a) * 0.885, 14));
    }
    for (let i = 0; i < 6; i++)
      s.holes.push(
        ring(0.032, Math.cos(i * 1.0472 + 0.52) * 0.083, Math.sin(i * 1.0472 + 0.52) * 0.083, 12),
      );
    s.holes.push(ring(0.034, 0, 0, 14));
    const stone = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { eye, dawn, near0 },
      vertexShader: `varying vec3 w,n;varying vec2 l;void main(){l=position.xy/${WR}.;vec4 W=modelMatrix*vec4(position,1.);w=W.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*W;}`,
      fragmentShader: `varying vec3 w,n;varying vec2 l;uniform vec3 eye;uniform float dawn,near0;${NOISE}
    void main(){vec3 N=normalize(n),V=normalize(eye-w);if(dot(N,V)<0.)N=-N;float g=fbm(w.xy*2.3)*.7+vn(w.xy*9.)*.3,side=1.-abs(N.z);
     vec2 m=vec2(-.18,-.12);float beam=max(dot(N,normalize(vec3(m*${WR}.-l*${WR}.,-3.))),0.);
     vec3 c=vec3(.030,.036,.037)*(.5+g);c+=vec3(.95,.90,.82)*side*(.10+.75*beam)*(.45+.8*g)*dawn;c+=vec3(.07,.085,.085)*pow(1.-abs(dot(N,V)),2.)*dawn;
     float edge=smoothstep(1.06,.86,length(l));c+=vec3(.10,.105,.10)*edge*g*.35*dawn;
     c*=mix(1.,.25,smoothstep(2.,-.4,w.y));gl_FragColor=vec4(c,1.);}`,
    });
    const wall = new T.Mesh(
      new T.ExtrudeGeometry(s, {
        depth: 0.75,
        bevelEnabled: true,
        bevelSize: 0.055,
        bevelThickness: 0.09,
        bevelSegments: 2,
        curveSegments: 90,
      }),
      stone,
    );
    wall.position.z = -0.4;
    rose.add(wall);
    for (const [r, t, z] of [
      [1.045, 0.2, 0.45],
      [1.095, 0.13, 0.25],
      [0.952, 0.06, 0.5],
      [0.158, 0.085, 0.5],
      [0.118, 0.04, 0.52],
    ]) {
      const o = new T.Mesh(new T.TorusGeometry(r * WR, t, 8, 120), stone);
      o.position.z = z;
      rose.add(o);
    }
    for (let i = 0; i < 12; i++)
      for (const [r, k] of [
        [0.36, 0.14],
        [0.58, 0.19],
      ]) {
        const a = -Math.PI / 2 + ((i + 0.5) * Math.PI) / 6,
          o = new T.Mesh(new T.OctahedronGeometry(k, 0), stone);
        o.scale.y = 1.7;
        o.position.set(Math.cos(a) * r * WR, Math.sin(a) * r * WR, 0.42);
        o.rotation.z = a - Math.PI / 2;
        rose.add(o);
      }
    // pale night air behind the stone, and the light falling through it
    const air = new T.Mesh(
      new T.PlaneGeometry(WR * 2.1, WR * 2.1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: { dawn, time, near0: gone },
        vertexShader: `varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 u;uniform float dawn,time,near0;${NOISE}void main(){float r=length(u);float f=fbm(u*3.+vec2(time*.03,0.));vec3 c=mix(vec3(.30,.33,.33),vec3(.62,.50,.50),smoothstep(.9,.0,length(u+vec2(.2,.2))));vec2 q=u*42.,id=floor(q);float st=step(.965,h1(id))*smoothstep(.22,.0,length(fract(q)-.5))*(.5+.5*sin(time*1.5+h1(id+3.)*40.));gl_FragColor=vec4(c+st*2.,(smoothstep(.98,.1,r)*(.16+.42*f)+st*.6)*step(r,.955)*dawn*(1.-near0));}`,
      }),
    );
    air.position.z = -1.2;
    air.renderOrder = 0;
    rose.add(air);
  }
  const rays = new T.Mesh(
    new T.PlaneGeometry(44, 26),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: { dawn, time, near0 },
      vertexShader: `varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 u;uniform float dawn,time,near0;${NOISE}void main(){vec2 p=u-vec2(3.2,6.2);float a=atan(p.x,-p.y),r=length(p);float s=pow(vn(vec2(a*11.+time*.05,1.))*.6+vn(vec2(a*27.-time*.07,4.))*.4,2.6);
   float cone=smoothstep(.95,.1,abs(a+.28))*smoothstep(2.,7.,r)*smoothstep(21.,7.,r);float dust=.7+.5*fbm(u*.6+vec2(time*.05,-time*.03));gl_FragColor=vec4(vec3(1.,.90,.84)*s*cone*dust*.55*dawn*(1.-near0),1.);}`,
    }),
  );
  rays.position.set(0, 8, WIN + 3.5);
  world.add(rays);
  // her name: letters standing in the lake, so the water mirrors them
  const nameU = { t: { value: blank }, dawn, rise: { value: 0 }, near0, time },
    sign = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: nameU,
        vertexShader: `varying vec2 u;varying float y;void main(){u=uv;y=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:
          `varying vec2 u;varying float y;uniform sampler2D t;uniform float rise,near0,time;${NOISE}void main(){vec2 k=texture2D(t,u).rg;if(uFlip*y<0.)discard;float sheen=.5+.5*sin(u.x*5.-time*.35+u.y*2.);vec3 c=mix(vec3(.86,.845,.83),vec3(1.,.975,.94),u.y)+.12*sheen*vec3(1.,.80,.82);float a=k.r;c=mix(vec3(.012,.018,.018),c,a);gl_FragColor=vec4(c,clamp(a+k.g*.75*step(0.,uFlip),0.,1.)*rise*(1.-near0));}`.replace(
            "uniform float rise",
            "uniform float uFlip,rise",
          ),
      }),
    );
  nameU.uFlip = { value: 1 };
  sign.renderOrder = 6;
  above.add(sign);
  // the black cat from her pictures, sitting on the letters
  const catEyes = { value: 1 },
    cat = new T.Group();
  {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 640;
    const g = c.getContext("2d");
    const body = new Path2D(
      "M196 612 C150 612 128 572 134 512 C140 440 176 392 196 338 C206 310 204 286 190 262 C168 232 164 196 172 166 L160 84 C158 72 168 70 176 78 L222 122 C246 114 274 114 298 122 L346 76 C354 68 364 72 362 84 L350 168 C358 200 350 238 326 264 C312 284 314 306 324 332 C352 394 372 450 366 520 C363 562 356 590 346 612 Z",
    );
    const tail = new Path2D(
      "M330 596 C392 612 440 594 438 540 C437 512 414 500 404 514 C398 524 406 534 402 548 C396 570 366 572 336 556 Z",
    );
    g.filter = "blur(5px)";
    g.fillStyle = g.strokeStyle = "rgba(214,206,200,.9)";
    g.lineWidth = 7;
    g.stroke(body);
    g.stroke(tail);
    g.filter = "none";
    g.fillStyle = "#050808";
    g.fill(tail);
    g.fill(body);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.NoColorSpace;
    const m = new T.Mesh(
      new T.PlaneGeometry(0.8, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: {
          t: { value: t },
          near0,
          rise: nameU.rise,
          blink: catEyes,
          gaze: { value: new T.Vector2() },
        },
        vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float near0,rise,blink;uniform vec2 gaze;void main(){vec4 k=texture2D(t,u);vec2 p=(vec2(u.x,1.-u.y)*vec2(512.,640.)-vec2(261.,188.));p.x=abs(p.x)-40.;float sx=sign(u.x-.51);float e=smoothstep(1.,.8,length(p*vec2(1.,1.45/max(blink,.05))/19.)+.18*p.x*p.y/200.);float slit=smoothstep(3.2,5.2,abs(p.x-gaze.x*5.*sx));vec3 c=mix(k.rgb,vec3(.42,.95,.80)*(.5+.5*slit),e*k.a*step(.06,blink));gl_FragColor=vec4(c,k.a*smoothstep(.75,1.,rise)*(1.-near0));}`,
      }),
    );
    m.position.y = 0.5;
    cat.add(m);
    cat.userData.gaze = m.material.uniforms.gaze;
    m.renderOrder = 7;
    above.add(cat);
  }

  /* ---------- one view of the lake for every section ---------- */
  // each view: camera, what it looks at, and how far it drifts while you read
  let KEYS = [];
  function layoutKeys() {
    const w = innerWidth,
      h = innerHeight;
    portrait = w / h < 0.85;
    const a = w / h;
    cam.aspect = a;
    cam.fov = portrait ? 52 : 38;
    cam.updateProjectionMatrix();
    R.setPixelRatio(dpr);
    R.setSize(w, h, false);
    const px = R.getDrawingBufferSize(new T.Vector2());
    waterU.res.value.copy(px);
    mirror.setSize(px.x >> 1, px.y >> 1);
    sparks.material.uniforms.scale.value = (px.y / Math.tan((cam.fov * Math.PI) / 360)) * 0.5;
    const far = portrait ? 1 : Math.max(1, 1.6 / a);
    const wide = portrait ? 1 : Math.min(1.25, Math.max(1, 1.5 / a)),
      down = (z, y) => [
        [0, y * far, z + 1],
        [0, 0, z],
        [0, 0, 0],
      ],
      low = (z, y = 3.4, t = 0.6) => [
        [0, y, z + 9],
        [0, t, z],
        [0, 0, -4],
      ];
    KEYS = [
      portrait
        ? [
            [0, 1.9, 10],
            [0, 0.75, -20],
            [0, 1.1, -47],
          ]
        : [
            [0, 1.6, 10],
            [0, 3.1, -20],
            [0, 1.3, -47],
          ],
      down(TOP, portrait ? 17.5 : 14.5),
    ];
    makeWords();
  }
  const mirror = new T.WebGLRenderTarget(4, 4, { type: T.UnsignedByteType });
  let wordsFor = null;
  function makeWords() {
    if (wordsFor === portrait) return;
    wordsFor = portrait;
    const it = (g, s) => (g.font = `italic ${s}px Fell, serif`),
      ro = (g, s) => (g.font = `${s}px Fell, serif`);
    const [cw, ch] = portrait ? [1024, 900] : [2560, 512];
    nameU.t.value = words(cw, ch, (g, w, h) => {
      g.textAlign = "center";
      ro(g, portrait ? 300 : 392);
      if (portrait) {
        g.fillText("Mariana", w / 2, 330);
        g.fillText("Lozano", w / 2, 640);
      } else g.fillText("Mariana Lozano", w / 2, 370);
    });
    const W = portrait ? 6.7 : 19,
      H = (W * ch) / cw;
    sign.scale.set(W, H, 1);
    sign.userData = { h: H, foot: portrait ? H * 0.27 : H * 0.25 };
    sign.position.set(0, 0, portrait ? -6 : -16);
    {
      const k = portrait ? 1.14 : 2.5;
      cat.scale.setScalar(k);
      cat.userData.at = portrait ? [2.0, H * 0.262, -5.95] : [-2.0, H * 0.085, -15.9];
    }
    const L = $("#marquee li").map((e) => e.textContent);
    waterU.w2.value = portrait
      ? words(1024, 1536, (g, w, h) => {
          g.textAlign = "center";
          it(g, 128);
          L.forEach((t, i) => g.fillText(t, w / 2, h * (0.095 + i * 0.118)));
        })
      : words(1792, 1024, (g, w, h) => {
          g.textAlign = "center";
          it(g, 132);
          L.forEach((t, i) =>
            g.fillText(
              t,
              w * (i % 2 ? 0.735 : 0.265) + (i % 4 > 1 ? 60 : -30),
              h * (0.17 + (i >> 1) * 0.235 + (i % 2) * 0.06),
            ),
          );
        });
    waterU.r2.value.set(
      0,
      TOP - (portrait ? 0.2 : 0.1),
      portrait ? 7.6 : 14.4,
      portrait ? 11.4 : 8.23,
    );
  }
  const secs = $("[data-view]");
  let prog = 0,
    seen = 0,
    inside = secs.map(() => 0);
  const rest = document.querySelector(".rest"),
    asleep = () => rest.getBoundingClientRect().top <= 0; // the plain page has covered the lake
  const clamp = (x) => Math.min(1, Math.max(0, x));
  function readScroll() {
    // the lake moves on while one section leaves and the next arrives
    const h = innerHeight;
    prog = 0;
    secs.forEach((e, i) => {
      const b = e.getBoundingClientRect();
      if (i) prog += clamp((h * 0.86 - b.top) / (h * 0.76));
      inside[i] = clamp((h * 0.1 - b.top) / Math.max(1, b.height - h * 0.9));
    });
  }
  addEventListener("scroll", readScroll, { passive: true });
  const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10),
    hold = (x) => ease(clamp(x));
  const A = new T.Vector3(),
    B = new T.Vector3(),
    C = new T.Vector3(),
    look = new T.Vector3(),
    ptr = new T.Vector2(),
    ptrS = new T.Vector2();
  function placeCamera() {
    const last = KEYS.length - 1,
      i = Math.min(last - 1, Math.floor(seen)),
      k = hold(seen - i),
      a = KEYS[i],
      b = KEYS[i + 1],
      ua = i ? inside[i] : inside[0] * inside[0] * (3 - 2 * inside[0]),
      ub = inside[i + 1],
      add3 = (v, d, u) => {
        v.x += d[0] * u;
        v.y += d[1] * u;
        v.z += d[2] * u;
        return v;
      };
    add3(cam.position.fromArray(a[0]), a[2], ua).lerp(add3(A.fromArray(b[0]), b[2], ub), k);
    add3(look.fromArray(a[1]), a[2], ua).lerp(add3(B.fromArray(b[1]), b[2], ub), k);
    {
      const top = Math.max(1 - Math.abs(i + k - 1), clamp(i + k - last + 1), 0);
      cam.position.x += ptrS.x * 0.55;
      look.x += ptrS.x * 0.55 * top;
      waterU.lit2.value = clamp((1 - Math.abs(i + k - 1)) * 1.6 - 0.5);
    }
    cam.position.y += ptrS.y * 0.3;
    cam.lookAt(look);
    cam.updateMatrixWorld();
    {
      const d = Math.max(40, cam.position.z - WIN);
      moonMesh.position.set(
        cam.position.x * 0.4 - 1.2,
        cam.position.y + ((WY + 0.2 - cam.position.y) * 62) / d,
        cam.position.z - 62,
      );
      moonMesh.scale.setScalar(3.55);
      near0.value = clamp((10 - cam.position.z) / 9);
      gone.value = clamp(1 - (cam.position.z - WIN - 1) / 16);
    }
    water.position.z = cam.position.z - 40;
    eye.value.copy(cam.position);
    focus.set(look.x, Math.max(look.z, cam.position.z - 9));
    simNext.copy(focus);
  }

  /* ---------- touch ---------- */
  const focus = new T.Vector2();
  const ray = new T.Raycaster(),
    ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
  let last = null,
    downAt = null;
  function hit(e) {
    ptr.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    ray.setFromCamera(ptr, cam);
    return ray.ray.intersectPlane(ground, C) ? C : null;
  }
  function flowerAt() {
    let best = -1,
      bd = 1e9;
    const s = new T.Sphere(),
      q = new T.Vector3();
    F.forEach((f, i) => {
      s.center.set(f.x, f.y + 0.4 * f.s, f.z);
      s.radius = f.s * 0.85;
      if (Math.abs(f.z - focus.y) < 22 && ray.ray.intersectSphere(s, q)) {
        const d = q.distanceTo(cam.position);
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
    });
    return best;
  }
  addEventListener(
    "pointermove",
    (e) => {
      if (asleep() || e.target.closest(".rest")) {
        last = null;
        canvas.style.cursor = document.body.style.cursor = "";
        return;
      }
      const p = hit(e);
      if (!p) return;
      if (last && Math.hypot(p.x - last[0], p.z - last[1]) > 0.12) {
        const v = Math.min(1, Math.hypot(p.x - last[0], p.z - last[1]));
        drop(last[0], last[1], 0.07 + v * 0.13, 0.26, p.x, p.z);
        last = [p.x, p.z];
      }
      if (!last) last = [p.x, p.z];
      canvas.style.cursor = document.body.style.cursor =
        !e.target.closest("main p,main h2,form") && flowerAt() >= 0 ? "pointer" : "";
    },
    { passive: true },
  );
  addEventListener(
    "pointerdown",
    (e) => {
      if (e.target.closest(".rest,a,button,input,textarea,label")) return;
      const p = hit(e);
      if (p) {
        last = [p.x, p.z];
        drop(p.x, p.z, 0.62, 0.36);
      }
      downAt = [e.clientX, e.clientY];
    },
    { passive: true },
  );
  addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerType === "touch") {
        last = null;
      }
      if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 10) return;
      hit(e);
      const i = flowerAt();
      if (i >= 0 && !e.target.closest("a,button,input,textarea,label,article")) {
        const f = F[i];
        f.goal = f.goal > 0.5 ? 0.12 : 1;
        drop(f.x, f.z, 0.8, 0.5);
      }
    },
    { passive: true },
  );
  addEventListener("pointercancel", () => (last = null));

  /* ---------- every frame ---------- */
  let acc = 0,
    nextDrop = 2;
  let blinkNext = 5;
  function opening(t) {
    // the moon comes up, the light reaches the stone, then her name lifts out of the lake
    const s = (a, b) => (calm ? 1 : ease(clamp((t - a) / (b - a))));
    dawn.value = s(0.1, 2.6);
    const up = s(1.1, 3.6),
      { h, foot } = sign.userData;
    nameU.rise.value = up;
    sign.position.y = h / 2 - foot - (1 - up) * h * 0.95;
    const [x, y, z] = cat.userData.at;
    cat.position.set(x, sign.position.y + y, z);
    moonMesh.material.uniforms.dawn.value = dawn.value;
    if (t > blinkNext) blinkNext = t + 2.5 + Math.random() * 4;
    catEyes.value = clamp(Math.abs(blinkNext - t - 0.1) * 12);
    cat.userData.gaze.value.set(clamp(ptrS.x + 0.5) * 2 - 1, 0);
    if (!calm && t > 1.2 && t < 3.4 && portrait && rnd() < 0.12)
      drop(rr(-2.4, 2.4), sign.position.z + 0.1, 0.22, 0.3);
  }
  function update(dt) {
    time.value += dt;
    const t = time.value;
    seen += (prog - seen) * (calm ? 1 : 1 - Math.exp(-dt * 5));
    if (Math.abs(prog - seen) < 1e-4) seen = prog;
    ptrS.lerp(ptr, 1 - Math.exp(-dt * 2.5));
    if (calm) ptrS.set(0, 0);
    placeCamera();
    opening(t);
    if (t > nextDrop && !calm) {
      nextDrop = t + rr(1.6, 3.6);
      drop(focus.x + rr(-6, 6), focus.y + rr(-7, 5), rr(0.16, 0.34), 0.24);
    }
    acc = Math.min(acc + dt, 0.05);
    while (acc >= 1 / 60) {
      stepSim();
      acc -= 1 / 60;
    }
    F.forEach((f, i) => {
      const h = HERO.indexOf(i),
        near = f.z < cam.position.z + 3 && f.z > focus.y - 24;
      if (!near && f.bloom < 0.01) return;
      let goal = near ? f.goal : 0;
      const wait = h >= 0 || t > 0.8 + (i % 11) * 0.24 ? 1 : 0;
      f.bloom += (goal * wait - f.bloom) * (1 - Math.exp(-dt * (h >= 0 ? 4 : 1.5)));
      let x = Math.sin(t * 0.5 + i * 2.1) * 0.035,
        z = Math.cos(t * 0.43 + i * 1.3) * 0.035,
        y = Math.sin(t * 0.6 + i) * 0.02;
      for (const s of splashes) {
        const a = t - s.t,
          dx = f.x - s.x,
          dz = f.z - s.z,
          d = Math.hypot(dx, dz),
          q = a * 3.2 - d;
        if (a < 5 && q > 0 && d < 8) {
          const m = s.p * Math.exp(-q * 0.8 - d * 0.22) * Math.sin(q * 3.4) * 0.34;
          x -= (m * dx) / (d + 0.3);
          z += (m * dz) / (d + 0.3);
          y += m * 0.14;
        }
      }
      f.off.set(x, y, z);
    });
    // hand the nearby flowers to the drawing slots
    const want = F.map((f, i) => [
      i,
      Math.hypot((f.x - focus.x) * 0.6, f.z - focus.y - 1) +
        (f.z > cam.position.z + 2 ? 50 : 0) -
        (HERO.includes(i) ? 6 : 0) +
        (f.phone && !portrait ? 99 : 0),
    ])
      .filter((a) => a[1] < 40)
      .sort((a, b) => a[1] - b[1])
      .slice(0, MAXF)
      .map((a) => a[0]);
    slots.forEach((v, s) => {
      if (v >= 0 && !want.includes(v)) slots[s] = -1;
    });
    want.forEach((v) => {
      if (!slots.includes(v)) slots[slots.indexOf(-1)] = v;
    });
    slots.forEach((v, s) => {
      const f = F[v];
      if (!f) {
        fPos.value[s].set(0, -50, 0, 0.001);
        return;
      }
      fPos.value[s].set(f.x, f.y, f.z, f.s);
      fDyn.value[s].set(f.off.x, f.off.y, f.off.z, f.bloom);
    });
    leaves.forEach(
      (m) => (m.visible = m.userData.z > look.z - 46 && m.userData.z < cam.position.z + 12),
    );
  }
  function draw() {
    waterU.t.value = simA.texture;
    waterU.simC.value.copy(simC);
    water.visible = sparks.visible = rays.visible = false;
    nameU.uFlip.value = -1;
    above.scale.y = -1;
    above.updateMatrixWorld(true);
    R.setClearColor(0x000000, 1);
    R.setRenderTarget(mirror);
    R.render(world, cam);
    R.setRenderTarget(null);
    water.visible = sparks.visible = true;
    rays.visible = cam.position.z > WIN + 4;
    nameU.uFlip.value = 1;
    above.scale.y = 1;
    above.updateMatrixWorld(true);
    waterU.mirror.value = mirror.texture;
    R.setClearColor(0x060909, 1);
    R.render(world, cam);
  }
  let prev = 0,
    slow = 0,
    frames = 0;
  function loop(ms) {
    requestAnimationFrame(loop);
    if (document.hidden || asleep()) {
      prev = ms;
      return;
    }
    const raw = (ms - prev) / 1000;
    prev = ms;
    const dt = Math.min(0.05, raw);
    update(dt);
    draw();
    if (++frames > 30) {
      slow += raw > 0.05 ? 1 : -0.5;
      slow = Math.max(0, slow);
      if (slow > 40 && dpr > 1.2) {
        dpr = Math.max(1.15, dpr * 0.85);
        slow = 0;
        layoutKeys();
      }
    }
  } // softer picture before a slow one
  addEventListener("resize", () => {
    layoutKeys();
    readScroll();
  });
  await Promise.all([
    document.fonts.load("300px Fell", "Mar"),
    document.fonts.load("italic 150px Fell", "Mar"),
  ]).catch(() => {});
  layoutKeys();
  readScroll();
  seen = prog;
  requestAnimationFrame(loop);
}
