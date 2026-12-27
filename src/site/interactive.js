// Interactive layer: the live avatar (cosplay scene, rare card, guide and contact form), word reveal and throwable stickers.
// The page is complete without it; the pinned scroll scene starts only when motion is welcome.
(function(){
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
  var mq=function(q){return !!(window.matchMedia&&matchMedia(q).matches)};
  var still=mq('(prefers-reduced-motion: reduce)'),fine=mq('(hover: hover) and (pointer: fine)');
  var avatar=$('#avatar');
  if(!avatar||!('IntersectionObserver' in window))return;
  var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))},ease=function(t){return t*t*(3-2*t)};
  var root=document.documentElement;
  if(!still)root.classList.add('js-stage');
  function onScreen(el,margin){var o={on:false};new IntersectionObserver(function(es){o.on=es[es.length-1].isIntersecting},{rootMargin:margin||'0px'}).observe(el);return o}

  // ---- Her: the illustration is split into layers and bent live in WebGL, so she turns, looks and blinks ----
  var W=1300,H=1780,canvas=$('.avatar-live'),portrait=$('.avatar-still'),art=null;
  var look={x:0,y:0},lag={x:0,y:0},aim={x:0,y:0},pointer=null,lastMove=-1e9,blinkAt=2200,shut=0;
  window.addEventListener('pointermove',function(e){pointer={x:e.clientX,y:e.clientY};lastMove=performance.now()},{passive:true});
  var peeks=$$('.peek').map(function(c){return {c:c,g:c.getContext('2d'),v:onScreen(c),key:'',crop:c.dataset.crop?c.dataset.crop.split(',').map(Number):null,guide:!!c.closest('.guide')}});
  // the wig she wears: a colour for each side of her parting; the last value is how much to lift it, 0 keeps her own blue
  var wig={was:[[0,0,0,0],[0,0,0,0]],now:[[0,0,0,0],[0,0,0,0]],at:-1e9};
  art=paint(canvas);
  document.addEventListener('wig',function(e){
    var d=e.detail,v=function(c){return c?c.concat(d.lift):[0,0,0,0]};
    wig={was:wig.now,now:[v(d.left),v(d.right)],at:still?-1e9:performance.now()};shut=performance.now()+170;
    if(still)drawHead(0,true);
  });
  // without the animation loop, the rare card has to be painted when it is turned over
  document.addEventListener('rare',function(){if(still)drawHead(0,true)});
  function paint(cv){
    var gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});if(!gl)return null;
    var fs='precision highp float;varying vec2 p;uniform sampler2D head,body,eyes;uniform vec2 look,lag;uniform float lid,time,wipe;uniform vec4 wl0,wr0,wl1,wr1;'+
      'const vec2 S=vec2(1300.,1780.);'+
      // how far a point of the picture moves when she turns: a soft egg-shaped head plus a nose, fading out down the hair
      'vec2 bend(vec2 q){float w=1.-smoothstep(700.,1010.,q.y);vec2 a=mix(look,lag,smoothstep(500.,880.,q.y));'+
      'vec2 e=(q-vec2(686.,420.))/vec2(396.,504.);float k=1.-dot(e,e);float z=270.*sqrt(.5*(k+sqrt(k*k+.05)))-85.;'+
      'vec2 n=(q-vec2(680.,520.))/vec2(41.,56.);z+=41.*exp(-dot(n,n));'+
      'float roll=a.x*.16;vec2 d=vec2((q.x-686.)*(cos(a.x)-1.)+z*sin(a.x)-(q.y-790.)*roll,z*sin(a.y)+(q.y-735.)*(cos(a.y)-1.)+(q.x-686.)*roll);'+
      'float h=smoothstep(585.,850.,q.y)*smoothstep(110.,235.,abs(q.x-686.));d.x+=h*4.*sin(time*.9+q.y*.006);return d*w;}'+
      // repaint only the blue of her hair (and nails), keeping its light and shade
      'vec3 dye(vec3 c,vec2 q){vec4 w=p.y<wipe?(q.x<686.?wl1:wr1):(q.x<686.?wl0:wr0);if(w.a<.01)return c;'+
      'float m=smoothstep(.02,.1,c.b-c.r)*(1.-step(abs(q.y-412.),62.)*step(abs(q.x-674.),150.));'+
      'const vec3 Y=vec3(.3,.59,.11);float l=dot(c,Y),k=pow(l,1./w.a)*mix(1.,1.15,step(1.1,w.a))/dot(w.rgb,Y);'+
      'return mix(c,clamp(k>1.?w.rgb+(vec3(.95,.9,.84)-w.rgb)*min(1.,(k-1.)*.45):w.rgb*k,0.,1.),m);}'+
      'vec4 pre(vec4 c){return vec4(c.rgb*c.a,c.a);}'+
      'vec4 eye(vec2 q,vec2 r){return texture2D(eyes,(q-vec2(470.,350.)+r)/vec2(400.,320.));}'+
      'void main(){vec4 b=texture2D(body,p/S);b.rgb=dye(b.rgb,p);b=pre(b);vec2 f=abs(p-vec2(688.,1270.))-vec2(179.,306.)+44.;'+
      'float phone=length(max(f,0.))-44.;if(phone<-1.||p.y>1062.){gl_FragColor=b;return;}'+
      'vec2 s=p;for(int i=0;i<9;i++)s=p-bend(s);'+
      'vec4 c=vec4(0.);if(s.x>0.&&s.y>0.&&s.x<1300.&&s.y<1068.){c=texture2D(head,s/vec2(1300.,1070.));c.rgb=dye(c.rgb,s);}'+
      'if(s.x>472.&&s.x<868.&&s.y>352.&&s.y<468.){float m=eye(s,vec2(0.,120.)).r;'+
      'vec2 o=vec2(look.x*36.,look.y*25.);'+
      'vec2 l=s-vec2(585.2,413.6)-o,r=s-vec2(763.7,410.9)-o;vec4 i=vec4(0.);'+
      'if(max(abs(l.x),abs(l.y))<35.)i=texture2D(eyes,(l+vec2(40.,280.))/vec2(400.,320.));'+
      'if(max(abs(r.x),abs(r.y))<35.)i=texture2D(eyes,(r+vec2(120.,280.))/vec2(400.,320.));'+
      'c.rgb=mix(c.rgb,i.rgb,i.a*m);vec4 k=eye(s,vec2(0.));c.rgb=mix(c.rgb,k.rgb,k.a*lid);}'+
      'c=pre(c);gl_FragColor=c+b*(1.-c.a);}';
    function sh(t,src){var o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);return o}
    var pr=gl.createProgram();
    gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x*.5+.5,.5-a.y*.5)*vec2(1300.,1780.);gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){if(window.console)console.warn('Avatar shader:',gl.getProgramInfoLog(pr));return null}
    gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    var at=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);
    var u={},left=3,api={ready:false,draw:function(t,lidNow){
      gl.uniform2f(u.look,look.x*.3,look.y*.17);gl.uniform2f(u.lag,lag.x*.3,lag.y*.17);gl.uniform1f(u.lid,lidNow);gl.uniform1f(u.time,t);
      gl.uniform1f(u.wipe,clamp((performance.now()-wig.at)/700,0,1)*1800);gl.uniform4fv(u.wl0,wig.was[0]);gl.uniform4fv(u.wr0,wig.was[1]);gl.uniform4fv(u.wl1,wig.now[0]);gl.uniform4fv(u.wr1,wig.now[1]);gl.drawArrays(gl.TRIANGLES,0,3)}};
    ['look','lag','lid','time','wipe','wl0','wr0','wl1','wr1'].forEach(function(n){u[n]=gl.getUniformLocation(pr,n)});
    ['head','body','eyes'].forEach(function(n,i){
      gl.uniform1i(gl.getUniformLocation(pr,n),i);
      var im=new Image();im.onload=function(){
        gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
        [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(function(k){gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)});
        [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(function(k){gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)});
        if(!--left){api.ready=true;if(still)drawHead(0,true)}
      };im.src='/avatar/art-'+n+'.webp';
    });
    // If the browser drops the drawing context, fall back to the still picture.
    cv.addEventListener('webglcontextlost',function(){api.ready=false;avatar.classList.remove('live')});
    return api;
  }
  var wide=window.matchMedia?matchMedia('(min-width:861px)'):{matches:true};
  function whole(p){return wide.matches&&!!p.c.closest('.greeter')}
  // which part of the picture each small canvas shows: a close-up of her face, her head and shoulders
  // for the guide, or all of her beside the contact form on desktop
  // the rare card stays dark until it is turned over
  function live(p){return p.v.on&&!p.c.closest('.down')}
  function face(p,src,key){
    if(!live(p)||!p.g||(key&&p.key===key))return;p.key=key;
    var r=p.crop||(whole(p)?[0,0,W,H]:p.guide?[113,14,1150,950]:[338,20,700,700]),w=p.c.width,h=Math.round(w*r[3]/r[2]);
    if(p.c.height!==h)p.c.height=h;else p.g.clearRect(0,0,w,h);
    p.g.drawImage(src,r[0],r[1],r[2],r[3],0,0,w,h);
  }
  function drawHead(now,heroOn){
    if(!art||!art.ready){
      if(portrait.complete&&portrait.naturalWidth)peeks.forEach(function(p){face(p,portrait,'still')});
      return;
    }
    if(!heroOn&&!peeks.some(live))return;
    if(now>blinkAt){shut=now+150;blinkAt=now+2400+Math.random()*3600}
    art.draw(now/1000,still?0:clamp((shut-now)/45,0,1));
    avatar.classList.add('live');
    peeks.forEach(function(p){face(p,canvas,'')});
  }

  // ---- Phone in her hand: tap for another clip ----
  function player(box,clips,start){
    var img=$('img',box),v=$('video',box),i=start;
    v.addEventListener('playing',function(){v.classList.add('on')});
    var o={on:false};
    function play(){if(!o.on||still)return;if(!v.getAttribute('src')){v.muted=true;v.src='/work/'+clips[i]+'.mp4'}var p=v.play();if(p)p.catch(function(){})}
    new IntersectionObserver(function(es){o.on=es[es.length-1].isIntersecting;if(o.on)play();else if(!v.paused)v.pause()}).observe(box);
    return {next:function(d){i=(i+(d||1)+clips.length)%clips.length;v.classList.remove('on');v.pause();v.removeAttribute('src');img.src='/work/'+clips[i]+'.jpg';play();return i},video:v};
  }
  var held=player($('.avatar-screen'),['makeup-1','skincare-5','devices','makeup-3','jsoop'],0);
  $('#avatar-swap').addEventListener('click',function(){held.next();shut=performance.now()+150});
  var bubble=$('#avatar-bubble'),hellos=['Hola!','Hi there!','Let\u2019s create!'],hi=0,hiT;
  $('#avatar-face').addEventListener('click',function(){
    bubble.textContent=hellos[hi++%hellos.length];bubble.classList.add('on');shut=performance.now()+190;
    clearTimeout(hiT);hiT=setTimeout(function(){bubble.classList.remove('on')},1900);
  });

  // ---- Contact: she peeks over the form, reads along and celebrates a sent message ----
  var form=$('#contact-form'),greeter=$('#greeter'),says=$('.greeter-bubble'),watched=null,mood={kind:'',at:-1e9};
  function say(t){if(says.textContent===t)return;says.textContent=t;if(!still&&says.animate)says.animate([{transform:'scale(.8)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.3,1.6,.5,1)'})}
  function lines(f){
    var name=form.elements.name.value.trim().split(/\s+/)[0];
    return {name:'Nice to meet you! And you are?',email:(name?'Hi '+name.slice(0,18)+'! ':'')+'Where can I write back?',brand:'Ooh, which brand?',message:f.value.length>60?'I love where this is going':'Tell me everything!'}[f.name];
  }
  form.addEventListener('focusin',function(e){if(e.target.closest('.field')){watched=e.target;say(lines(watched))}});
  // on desktop her phone shows the message as it is written
  var chat=$('.greeter-phone');
  function mirror(){
    var v=form.elements,b=[['p','Hola! What are we making?'],['p',v.name.value.trim()&&'Hi, I\u2019m '+v.name.value.trim().slice(0,40)],['p',v.brand.value.trim()&&'From '+v.brand.value.trim().slice(0,40)],['p',v.message.value.trim().slice(-150)]];
    chat.textContent='';b.forEach(function(x){if(!x[1])return;var n=document.createElement('p');n.textContent=x[1];chat.append(n)});
  }
  form.addEventListener('input',mirror);form.addEventListener('focusin',mirror);form.addEventListener('sent',mirror);mirror();
  form.addEventListener('focusout',function(){watched=null});
  form.addEventListener('input',function(e){if(e.target===watched&&watched.name==='message')say(lines(watched))});
  form.addEventListener('submit',function(){if(!form.checkValidity()){mood={kind:'no',at:performance.now()};say('Almost! Something is missing')}});
  form.addEventListener('sent',function(){
    watched=null;mood={kind:'yes',at:performance.now()};say('Gracias! Talk soon');
    if(still||!greeter.animate)return;
    var pics=['lipstick','camera','sparkle','serum','polish','cards'];
    for(var i=0;i<22;i++){
      var c=document.createElement('img');c.src='/avatar/'+pics[i%pics.length]+'.webp';c.alt='';c.className='pop';greeter.append(c);
      var a=-Math.PI*(.08+.84*Math.random()),d=140+Math.random()*190,x=Math.cos(a)*d,y=Math.sin(a)*d,r=Math.random()*720-360;
      c.animate([{transform:'translate(0,0) scale(.3)',opacity:1,easing:'cubic-bezier(.1,.8,.4,1)'},{transform:'translate('+x+'px,'+y+'px) rotate('+r/2+'deg) scale(1)',opacity:1,offset:.4,easing:'ease-in'},{transform:'translate('+x*1.25+'px,'+(y+420)+'px) rotate('+r+'deg) scale(.8)',opacity:0}],
        {duration:1700+Math.random()*700}).onfinish=function(){this.effect.target.remove()};
    }
  });
  // where on the form she is looking: roughly the end of what has been typed
  function reading(face){
    var r=watched.getBoundingClientRect(),n=watched.value.length,row=watched.tagName==='TEXTAREA'?Math.floor(r.width/8.5):1e9;
    var x=r.left+14+Math.min(r.width-28,(n%row)*8.5),y=r.top+20+Math.min(r.height-30,Math.floor(n/row)*24);
    if(wide.matches)return {x:clamp((x-face.left-face.width*.53)/620,-1,1),y:clamp((y-face.top-face.height*.235)/420,-1,1)};
    return {x:clamp((x-face.left-face.width/2)/(r.width*.5),-1,1),y:clamp((y-face.top-face.height*.45)/260,.35,1)};
  }

  // ---- Scroll scenes ----
  var intro=$('#intro'),pin=$('.intro-pin'),hint=$('#intro-hint');
  function split(el){
    var out=[];
    (function walk(n){[].slice.call(n.childNodes).forEach(function(k){
      if(k.nodeType===3){
        var f=document.createDocumentFragment();
        k.textContent.split(/(\s+)/).forEach(function(t){
          if(!t)return;if(/^\s+$/.test(t)){f.append(' ');return}
          var s=document.createElement('span');s.className='w';s.textContent=t;out.push(s);f.append(s)});
        n.replaceChild(f,k);
      }else if(k.nodeType===1){if(k.classList.contains('stk')||k.tagName==='CODE'){k.classList.add('w');out.push(k)}else walk(k)}
    })})(el);return out;
  }
  var words=still?[]:split($('#intro-text')),title=still?[]:split($('.light-up'));
  function progress(el){var r=el.getBoundingClientRect();return clamp((64-r.top)/Math.max(1,r.height-window.innerHeight+64),0,1)}

  // ---- Stickers: small circles with gravity, bounces and throwing ----
  var stk=$$('.intro .stk').map(function(h,i){return {home:h,el:h.firstElementChild,x:0,y:0,vx:0,vy:0,a:0,va:0,free:false,held:false,hx:0,hy:0,r:20,i:i}});
  var dropped=false;
  function homes(){
    var b=pin.getBoundingClientRect();
    stk.forEach(function(s){var h=s.home.getBoundingClientRect();s.r=s.el.offsetWidth*.5;s.hx=h.left+h.width/2-b.left;s.hy=h.top+h.height/2-b.top;if(!s.free){s.x=s.hx;s.y=s.hy}});
  }
  function drop(on){
    if(on===dropped)return;dropped=on;hint.classList.toggle('on',on);
    if(on)homes();
    stk.forEach(function(s){if(s.held)return;if(on&&!s.free){s.free=true;s.vx=(Math.random()-.5)*260;s.vy=-120-Math.random()*220;s.va=(Math.random()-.5)*5}else if(!on)s.free=false});
  }
  if(!still)stk.forEach(function(s){
    var px=[],id=null;
    s.el.addEventListener('pointerdown',function(e){
      e.preventDefault();homes();id=e.pointerId;s.el.setPointerCapture(id);s.held=s.free=true;s.el.classList.add('held');px=[[e.clientX,e.clientY,e.timeStamp]];
    });
    s.el.addEventListener('pointermove',function(e){
      if(!s.held||e.pointerId!==id)return;var l=px[px.length-1];s.x+=e.clientX-l[0];s.y+=e.clientY-l[1];px.push([e.clientX,e.clientY,e.timeStamp]);if(px.length>6)px.shift();
    });
    function up(e){
      if(!s.held||e.pointerId!==id)return;s.held=false;s.el.classList.remove('held');
      var a=px[0],b=px[px.length-1],dt=Math.max(16,b[2]-a[2])/1000;
      s.vx=clamp((b[0]-a[0])/dt,-2200,2200);s.vy=clamp((b[1]-a[1])/dt,-2200,2200);s.va=s.vx/180;
    }
    s.el.addEventListener('pointerup',up);s.el.addEventListener('pointercancel',up);
  });
  function physics(dt){
    var W=pin.clientWidth,H=pin.clientHeight,n,i,j,s;
    for(n=0;n<2;n++){
      var h=dt/2;
      for(i=0;i<stk.length;i++){s=stk[i];
        if(s.held)continue;
        if(!s.free){var q=1-Math.exp(-h*9);s.x+=(s.hx-s.x)*q;s.y+=(s.hy-s.y)*q;s.a+=(0-s.a)*q;s.vx=s.vy=s.va=0;continue}
        s.vy+=2100*h;s.x+=s.vx*h;s.y+=s.vy*h;s.a+=s.va*h;
        if(s.y>H-s.r){if(s.vy>260)window.dispatchEvent(new CustomEvent('splash',{detail:{x:s.x,y:H-s.r*.6,k:s.vy/1400}}));s.y=H-s.r;s.vy=s.vy>90?-s.vy*.45:0;s.vx*=Math.exp(-h*2.2);s.va=s.vx/s.r*.8}
        if(s.y<s.r){s.y=s.r;s.vy=Math.abs(s.vy)*.4}
        if(s.x<s.r){s.x=s.r;s.vx=Math.abs(s.vx)*.6}else if(s.x>W-s.r){s.x=W-s.r;s.vx=-Math.abs(s.vx)*.6}
      }
      for(i=0;i<stk.length;i++)for(j=i+1;j<stk.length;j++){
        var a=stk[i],b=stk[j];if(!a.free||!b.free)continue;
        var dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy)||1,o=a.r+b.r-d;if(o<=0)continue;
        dx/=d;dy/=d;var wa=a.held?0:b.held?1:.5,rel=(b.vx-a.vx)*dx+(b.vy-a.vy)*dy;
        a.x-=dx*o*wa;a.y-=dy*o*wa;b.x+=dx*o*(1-wa);b.y+=dy*o*(1-wa);
        if(rel<0){var f=-rel*1.35;a.vx-=dx*f*wa;a.vy-=dy*f*wa;b.vx+=dx*f*(1-wa);b.vy+=dy*f*(1-wa)}
      }
    }
    stk.forEach(function(s){
      var near=!s.free&&Math.abs(s.x-s.hx)<.3&&Math.abs(s.y-s.hy)<.3;
      s.el.style.transform=near?'':'translate('+(s.x-s.hx).toFixed(1)+'px,'+(s.y-s.hy).toFixed(1)+'px) rotate('+s.a.toFixed(3)+'rad)';
    });
  }
  var lit=-1,titleLit=-1;
  function light(list,n,prev){if(n===prev)return n;list.forEach(function(w,i){w.classList.toggle('on',i<n)});return n}

  // ---- Work cards lean toward the cursor ----
  if(fine&&!still)$$('.work-card').forEach(function(c){
    var ph=$('.phone',c);
    c.addEventListener('pointermove',function(e){var r=c.getBoundingClientRect();ph.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*14+'deg');ph.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*10+'deg')});
    c.addEventListener('pointerleave',function(){ph.style.removeProperty('--rx');ph.style.removeProperty('--ry')});
  });

  // ---- One loop drives everything, and only what is on screen ----
  var herOn=onScreen(avatar),introOn=onScreen(intro,'100px'),contact=$('#contact'),contactOn=onScreen(contact),prev=0;
  function gaze(now){
    var from=herOn.on?avatar.getBoundingClientRect():null;
    if(!from){var k=peeks.filter(live)[0];if(k)from=k.c.getBoundingClientRect()}
    var since=(now-mood.at)/1000;
    if(!herOn.on&&contactOn.on&&since<1.5)aim=mood.kind==='yes'?{x:.15,y:.75*Math.sin(since*13)}:{x:.7*Math.sin(since*14),y:.1};
    else if(watched&&from&&contactOn.on)aim=reading(from);
    else if(pointer&&from&&now-lastMove<(fine?6000:1500)){
      var cx=from.left+from.width/2,cy=from.top+from.height*(herOn.on||(contactOn.on&&wide.matches)?.235:.5);
      aim={x:clamp((pointer.x-cx)/(window.innerWidth*.42),-1,1),y:clamp((pointer.y-cy)/(window.innerHeight*.5),-1,1)};
    }else{var t=now/1000;aim={x:.62*Math.sin(t*.55)*Math.abs(Math.sin(t*.21+.6)),y:.25*Math.sin(t*.37)}}
    var q=1-Math.exp(-Math.min(.05,(now-prev)/1000)*8);
    look.x+=(aim.x-look.x)*q;look.y+=(aim.y-look.y)*q;
    var l=1-Math.exp(-Math.min(.05,(now-prev)/1000)*3.6);lag.x+=(look.x-lag.x)*l;lag.y+=(look.y-lag.y)*l;
  }
  function frame(now){
    var dt=Math.min(.033,(now-prev)/1000);
    if(herOn.on||peeks.some(live)){gaze(now);drawHead(now,herOn.on)}
    if(introOn.on){
      var ip=progress(intro);
      lit=light(words,Math.ceil(clamp((ip-.02)/.70,0,1)*words.length),lit);
      drop(ip>.80);if(!dropped&&!stk.some(function(s){return s.held}))homes();physics(dt);
    }
    if(contactOn.on&&title.length){var r=title[0].getBoundingClientRect();titleLit=Math.max(titleLit,light(title,Math.max(titleLit,Math.ceil(clamp((window.innerHeight*.85-r.top)/(window.innerHeight*.4),0,1)*title.length)),titleLit))}
    prev=now;requestAnimationFrame(frame);
  }
  if(still){
    // Calm version: no loop, just the still portrait and tap-to-change clips.
    drawHead(0,true);portrait.addEventListener('load',function(){drawHead(0,false)});
    peeks.forEach(function(p){new IntersectionObserver(function(){setTimeout(function(){p.key='';drawHead(0,false)},60)}).observe(p.c)});
    return;
  }
  window.addEventListener('resize',function(){stk.forEach(function(s){s.free=false});dropped=false;hint.classList.remove('on')});
  requestAnimationFrame(frame);
})();
