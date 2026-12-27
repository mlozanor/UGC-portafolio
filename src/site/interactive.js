// Interactive layer: 3D avatar, scroll zoom, word reveal, throwable stickers and projector.
// The page is complete without it; the pinned scroll scenes start only when motion is welcome.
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

  // ---- Her head: sheets of pre-rendered angles, 17 across (left to right) x 5 rows (up to down) ----
  var COLS=17,ROWS=5,MID=2,FW=561,FH=748,FS=565,FO=2;  // one head frame in a sheet, its spacing and offset
  var HX=41.25,HY=0,HW=701.25,HH=935;               // where that frame sits on the 770x1275 body
  var PX=230,PY=687.5,PW=310,PH=550,PR=60;          // outer edge of the phone, always drawn from the body render
  var BW=276,BH=136,BLINK=/*BLINK*/{'0_0':[-1,138],'0_1':[8,137],'0_10':[104,135],'0_11':[115,135],'0_12':[125,135],'0_13':[136,136],'0_14':[146,136],'0_15':[156,137],'0_16':[165,138],'0_2':[18,136],'0_3':[28,136],'0_4':[39,135],'0_5':[49,135],'0_6':[60,135],'0_7':[71,135],'0_8':[82,135],'0_9':[93,135],'1_0':[-17,159],'1_1':[-6,158],'1_10':[108,156],'1_11':[121,156],'1_12':[134,156],'1_13':[146,157],'1_14':[158,157],'1_15':[170,158],'1_16':[181,159],'1_2':[6,157],'1_3':[18,157],'1_4':[30,156],'1_5':[43,156],'1_6':[56,156],'1_7':[69,156],'1_8':[82,156],'1_9':[95,156],'2_0':[-31,185],'2_1':[-19,184],'2_10':[112,182],'2_11':[127,182],'2_12':[142,182],'2_13':[156,183],'2_14':[170,183],'2_15':[183,184],'2_16':[195,185],'2_2':[-6,183],'2_3':[8,183],'2_4':[22,182],'2_5':[37,182],'2_6':[52,182],'2_7':[67,181],'2_8':[82,181],'2_9':[97,181],'3_0':[-44,214],'3_1':[-30,214],'3_10':[116,212],'3_11':[132,212],'3_12':[148,212],'3_13':[164,213],'3_14':[179,213],'3_15':[194,214],'3_16':[208,214],'3_2':[-15,213],'3_3':[0,213],'3_4':[16,212],'3_5':[32,212],'3_6':[48,212],'3_7':[65,211],'3_8':[82,211],'3_9':[99,211],'4_0':[-53,248],'4_1':[-38,247],'4_10':[118,245],'4_11':[136,245],'4_12':[153,246],'4_13':[170,246],'4_14':[187,247],'4_15':[202,247],'4_16':[217,248],'4_2':[-23,247],'4_3':[-6,246],'4_4':[11,246],'4_5':[28,245],'4_6':[46,245],'4_7':[64,245],'4_8':[82,245],'4_9':[100,245]}/*END*/;       // closed-eye patches: [x,y] measured from 55px inside the head frame
  var heads=[],lids=[],body=new Image(),ctx=$('.avatar-live').getContext('2d');
  if(!ctx)return;
  function sheet(list,name,r){
    var im=new Image();im.decoding='async';
    im.onload=function(){list[r]=im;last=''};im.src='/avatar/'+name+r+'.webp';
  }
  body.onload=function(){last='';sheet(heads,'head',MID)};body.src='/avatar/mariana.webp';
  function loadRest(){
    sheet(lids,'blink',MID);
    // Phones keep to the middle row: there is no cursor to follow, and it saves about 1 MB.
    if(fine&&!still)[1,3,0,4].forEach(function(r){sheet(heads,'head',r);sheet(lids,'blink',r)});
  }
  if(document.readyState==='complete')loadRest();else window.addEventListener('load',loadRest);

  var look={x:0,y:0},aim={x:0,y:0},pointer=null,lastMove=-1e9,last='',blinkAt=2200,shut=0;
  window.addEventListener('pointermove',function(e){pointer={x:e.clientX,y:e.clientY};lastMove=performance.now()},{passive:true});
  function row(list,r){for(var d=0;d<ROWS;d++){if(list[r-d])return r-d;if(list[r+d])return r+d}return -1}
  function headFrame(c,x,r,col,closed){c.drawImage(heads[r],col*FS+FO,0,FW,FH,x[0],x[1],x[2],x[3]);
    var b=closed&&lids[r]&&BLINK[r+'_'+col];
    if(b){var k=x[2]/FW;c.drawImage(lids[r],col*BW,0,BW,BH,x[0]+(b[0]+55)*k,x[1]+b[1]*k,BW*k,BH*k)}}
  var peeks=$$('.peek').map(function(c){return {c:c,g:c.getContext('2d'),v:onScreen(c),key:''}});
  function box(c,x,y,w,h,r){c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
  function drawHead(now,heroOn){
    if(now>blinkAt&&!still){shut=now+130;blinkAt=now+2400+Math.random()*3600}
    var closed=now<shut,r=row(heads,clamp(Math.round((1+look.y)/2*(ROWS-1)),0,ROWS-1));
    if(r<0)return;
    var col=clamp(Math.round((1+look.x)/2*(COLS-1)),0,COLS-1),key=r+'.'+col+'.'+(closed&&!!lids[r]);
    if(heroOn&&key!==last&&body.complete&&body.naturalWidth){
      last=key;ctx.clearRect(0,0,770,1275);
      // body everywhere except the head area (3px overlap hides the seam), plus the phone
      ctx.save();ctx.beginPath();ctx.rect(0,0,46,1275);ctx.rect(738,0,32,1275);ctx.rect(46,932,692,343);ctx.clip();ctx.drawImage(body,0,0);ctx.restore();
      ctx.save();ctx.beginPath();box(ctx,PX,PY,PW,PH,PR);ctx.clip();ctx.drawImage(body,0,0);ctx.restore();
      // head everywhere in its area except the phone
      ctx.save();ctx.beginPath();ctx.rect(42,0,700,935);box(ctx,PX,PY,PW,PH,PR);ctx.clip('evenodd');headFrame(ctx,[HX,HY,HW,HH],r,col,closed);ctx.restore();
      avatar.classList.add('live');
    }
    peeks.forEach(function(p){
      if(!p.v.on||!p.g||p.key===key)return;p.key=key;
      var s=p.c.width,k=s/430;p.g.clearRect(0,0,s,s);headFrame(p.g,[-82*k,-8*k,FW*k,FH*k],r,col,closed);
    });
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
  $('#avatar-swap').addEventListener('click',function(){held.next();shut=performance.now()+130});
  var bubble=$('#avatar-bubble'),hellos=['Hola!','Hi there!','Let\u2019s create!'],hi=0,hiT;
  $('#avatar-face').addEventListener('click',function(){
    bubble.textContent=hellos[hi++%hellos.length];bubble.classList.add('on');shut=performance.now()+240;
    clearTimeout(hiT);hiT=setTimeout(function(){bubble.classList.remove('on')},1900);
  });

  // ---- Scroll scenes ----
  var hero=$('#top'),stage=$('.stage'),copy=$('.hero-copy'),cue=$('.scroll-cue'),paper=$('.avatar-paper'),screen=$('.avatar-screen');
  var intro=$('#intro'),pin=$('.intro-pin'),hint=$('#intro-hint'),geo=null;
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
  function measure(){
    if(still)return;
    avatar.style.transform='none';
    var s=screen.getBoundingClientRect(),g=stage.getBoundingClientRect();
    geo={x:g.left+g.width/2-(s.left+s.width/2),y:g.top+g.height/2-(s.top+s.height/2),k:Math.max(g.width/s.width,g.height/s.height)*1.12,
      floor:g.bottom-(s.top+s.height/2),half:avatar.offsetHeight*.245};
    last2=-1;
  }
  var last2=-1;
  function progress(el){var r=el.getBoundingClientRect();return clamp((64-r.top)/Math.max(1,r.height-window.innerHeight+64),0,1)}
  function zoom(){
    var p=progress(hero);if(p===last2||!geo)return p;last2=p;
    var t=ease(clamp((p-.06)/.80,0,1)),k=Math.pow(geo.k,t),m=ease(clamp((p-.03)/.5,0,1));
    // never lift her far enough to show where the render is cropped
    var y=Math.max(geo.y*m,geo.floor-geo.half*k);
    avatar.style.transform=p?'translate('+(geo.x*m)+'px,'+y+'px) scale('+k+')':'none';
    copy.style.opacity=clamp(1-p*4.5,0,1);copy.style.transform='translateX('+(-p*160)+'px)';copy.style.visibility=p>.24?'hidden':'';
    cue.style.opacity=clamp(1-p*12,0,1);
    paper.style.opacity=ease(clamp((p-.38)/.34,0,1));
    return p;
  }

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
        if(s.y>H-s.r){s.y=H-s.r;s.vy=s.vy>90?-s.vy*.45:0;s.vx*=Math.exp(-h*2.2);s.va=s.vx/s.r*.8}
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

  // ---- Projector ----
  var show=$('#showreel'),names=show.dataset.reel.split(','),reel=player($('#reel-screen'),names,0),beam=$('#beam'),bg=beam.getContext('2d'),flash=$('.flash'),showOn=onScreen(show),dust=[],flick=0;
  names.forEach(function(n){var c=$('.work-card video[data-src="/work/'+n+'.mp4"]');names[n]=c&&c.closest('.work-card')});
  function slide(d){
    var i=reel.next(d),card=names[names[i]];
    if(card){$('#reel-title').textContent=$('.brand',card).textContent;$('#reel-fmt').textContent=$('.fmt',card).textContent;$('#reel-link').href=$('a',card).href}
    $('#reel-count').textContent=(i+1)+' / '+names.length;
    if(!still){flash.classList.remove('go');void flash.offsetWidth;flash.classList.add('go');flick=performance.now()}
  }
  $('#projector').addEventListener('click',function(){slide(1)});
  $('#projector').addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();slide(e.key==='ArrowRight'?1:-1)}});
  for(var i=0;i<46;i++)dust.push([Math.random(),Math.random(),Math.random()]);
  function drawBeam(now){
    if(!bg)return;
    var b=show.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1),W=Math.round(b.width),H=Math.round(b.height);
    if(beam.width!==W*d||beam.height!==H*d){beam.width=W*d;beam.height=H*d}
    bg.setTransform(d,0,0,d,0,0);bg.clearRect(0,0,W,H);
    var im=$('#projector img').getBoundingClientRect(),sx=im.left-b.left+im.width*LENS[0],sy=im.top-b.top+im.height*LENS[1],lr=im.height*.055;
    var q=['.tl','.tr','.br','.bl'].map(function(s){var r=$('#reel-screen '+s).getBoundingClientRect();return [r.left-b.left,r.top-b.top]});
    var p=now-flick<420?.4+.6*Math.random():.93+.07*Math.sin(now/90);
    var g=bg.createRadialGradient(sx,sy,4,sx,sy,Math.sqrt(Math.pow(q[1][0]-sx,2)+Math.pow(q[1][1]-sy,2)));
    g.addColorStop(0,'rgba(226,236,255,'+.62*p+')');g.addColorStop(.35,'rgba(190,208,250,'+.24*p+')');g.addColorStop(1,'rgba(160,186,242,'+.10*p+')');
    // silhouette of the light: hull of the lens and the screen corners
    var pts=hull([[sx,sy-lr],[sx,sy+lr]].concat(q));
    bg.save();bg.beginPath();pts.forEach(function(t,i){bg[i?'lineTo':'moveTo'](t[0],t[1])});bg.closePath();bg.fillStyle=g;bg.fill();bg.clip();
    if(!still)dust.forEach(function(s){
      var t=(s[0]+now*.000018*(1+s[2]))%1,cx=(q[0][0]+q[1][0])/2,top=q[0][1],bot=q[3][1],y=sy+(top+(bot-top)*s[1]-sy)*t,x=sx+(cx-sx)*t;
      bg.fillStyle='rgba(255,255,255,'+(.15+.5*s[2])*Math.sin(t*Math.PI)+')';bg.beginPath();bg.arc(x+8*Math.sin(now/1600+s[1]*9),y,.6+1.1*s[2],0,7);bg.fill();
    });
    bg.restore();
  }
  function hull(p){
    p=p.slice().sort(function(a,b){return a[0]-b[0]||a[1]-b[1]});
    var x=function(o,a,b){return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])};
    function half(l){var h=[];l.forEach(function(q){while(h.length>1&&x(h[h.length-2],h[h.length-1],q)<=0)h.pop();h.push(q)});h.pop();return h}
    return half(p).concat(half(p.reverse()));
  }
  var LENS=[.965,.597];

  // ---- Work cards lean toward the cursor ----
  if(fine&&!still)$$('.work-card').forEach(function(c){
    var ph=$('.phone',c);
    c.addEventListener('pointermove',function(e){var r=c.getBoundingClientRect();ph.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*14+'deg');ph.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*10+'deg')});
    c.addEventListener('pointerleave',function(){ph.style.removeProperty('--rx');ph.style.removeProperty('--ry')});
  });

  // ---- One loop drives everything, and only what is on screen ----
  var heroOn=onScreen(hero),introOn=onScreen(intro,'100px'),contact=$('#contact'),contactOn=onScreen(contact),prev=0;
  function gaze(now,p){
    var from=heroOn.on?avatar.getBoundingClientRect():null;
    if(!from){var k=peeks.filter(function(q){return q.v.on})[0];if(k)from=k.c.getBoundingClientRect()}
    if(p>.12&&heroOn.on)aim={x:0,y:0};
    else if(pointer&&from&&now-lastMove<(fine?6000:1500)){
      var cx=from.left+from.width/2,cy=from.top+from.height*(heroOn.on?.24:.5);
      aim={x:clamp((pointer.x-cx)/(window.innerWidth*.42),-1,1),y:clamp((pointer.y-cy)/(window.innerHeight*.5),-1,1)};
    }else{var t=now/1000;aim={x:.62*Math.sin(t*.55)*Math.abs(Math.sin(t*.21+.6)),y:.25*Math.sin(t*.37)}}
    var q=1-Math.exp(-Math.min(.05,(now-prev)/1000)*8);
    look.x+=(aim.x-look.x)*q;look.y+=(aim.y-look.y)*q;
  }
  function frame(now){
    var dt=Math.min(.033,(now-prev)/1000),p=0;
    if(heroOn.on)p=zoom();
    if(heroOn.on||introOn.on||contactOn.on){gaze(now,p);drawHead(now,heroOn.on&&p<.7)}
    if(introOn.on){
      var ip=progress(intro);
      lit=light(words,Math.ceil(clamp((ip-.02)/.70,0,1)*words.length),lit);
      drop(ip>.80);if(!dropped&&!stk.some(function(s){return s.held}))homes();physics(dt);
    }
    if(contactOn.on&&title.length){var r=title[0].getBoundingClientRect();titleLit=Math.max(titleLit,light(title,Math.max(titleLit,Math.ceil(clamp((window.innerHeight*.85-r.top)/(window.innerHeight*.4),0,1)*title.length)),titleLit))}
    if(showOn.on)drawBeam(now);
    prev=now;requestAnimationFrame(frame);
  }
  if(still){
    // Calm version: no loop, just the still portrait, a steady beam and tap-to-change clips.
    var t=setInterval(function(){drawHead(0,true);if(heads[MID])clearInterval(t)},300);
    peeks.forEach(function(p){new IntersectionObserver(function(){setTimeout(function(){p.key='';drawHead(0,false)},60)}).observe(p.c)});
    new IntersectionObserver(function(){drawBeam(0)}).observe(show);window.addEventListener('resize',function(){drawBeam(0)});
    return;
  }
  measure();window.addEventListener('resize',function(){measure();stk.forEach(function(s){s.free=false});dropped=false;hint.classList.remove('on')});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(measure);
  requestAnimationFrame(frame);
})();
