// The opening card pack and the four hobby scenes (concerts, raves, cosplay, Pokémon).
// Everything here is drawn or synthesised in the page; clips are opened by sections.js through the "clip" event.
(function(){
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
  var mq=function(q){return !!(window.matchMedia&&matchMedia(q).matches)};
  var still=mq('(prefers-reduced-motion: reduce)');
  var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
  var GOLD='161,139,112',PARCH='222,210,191',TEAL='73,136,137',VELVET='168,48,72';
  function seeded(n){return function(){n=(n*16807)%2147483647;return (n-1)/2147483646}}
  function seen(el,fn){if(!('IntersectionObserver' in window)){fn(true);return}new IntersectionObserver(function(es){fn(es[es.length-1].isIntersecting)}).observe(el)}

  // ---- Card art, drawn once ----
  function crowd(w,h,base,n,seed){
    var r=seeded(seed),s='';
    for(var i=0;i<n;i++){
      var x=(i+r())*w/n,y=base+r()*h*.07,k=w/n*.62;
      s+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+k.toFixed(1)+'"/><rect x="'+(x-k*1.7).toFixed(1)+'" y="'+(y+k*.9).toFixed(1)+'" width="'+(k*3.4).toFixed(1)+'" height="'+h+'" rx="'+k+'"/>';
      if(r()>.45){var dx=(r()-.5)*k*2,up=k*(3.2+r()*2.4);s+='<path d="M'+(x+k*1.2).toFixed(1)+' '+(y+k*2).toFixed(1)+'l'+dx.toFixed(1)+' '+(-up).toFixed(1)+'" stroke="currentColor" stroke-width="'+(k*.62).toFixed(1)+'" stroke-linecap="round"/>'}
    }
    return s;
  }
  var art={
    concerts:function(){
      var s='<rect width="200" height="280" fill="#142331"/><g>';
      [[30,-34],[66,6],[100,0],[134,-6],[170,34]].forEach(function(b,i){s+='<path d="M'+b[0]+' -6L'+(b[0]+b[1]-30)+' 250h60z" fill="url(#cb'+(i%2)+')"/>'});
      s+='</g><path d="M112 34a26 26 0 1 0 14 44a22 22 0 1 1-14-44z" fill="#DED2BF"/><ellipse cx="100" cy="212" rx="120" ry="42" fill="#DED2BF" opacity=".28"/><g fill="currentColor" color="#1d3142">'+crowd(200,280,196,11,7)+'</g><g fill="currentColor" color="#111113">'+crowd(200,280,222,8,31)+'</g>';
      return '<svg viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="cb0" x2="0" y2="1"><stop stop-color="#DED2BF" stop-opacity=".85"/><stop offset="1" stop-color="#A18B70" stop-opacity="0"/></linearGradient><linearGradient id="cb1" x2="0" y2="1"><stop stop-color="#5F9C9B" stop-opacity=".8"/><stop offset="1" stop-color="#294C4D" stop-opacity="0"/></linearGradient></defs>'+s+'</svg>';
    },
    raves:function(){
      var s='<rect width="200" height="280" fill="#111113"/>',i;
      for(i=0;i<7;i++)s+='<circle cx="100" cy="150" r="'+(16+i*i*3.4+i*9)+'" fill="none" stroke="'+(i%2?'#A18B70':'#294C4D')+'" stroke-width="'+(1+i*.8)+'" opacity="'+(1-i*.09).toFixed(2)+'"/>';
      for(i=0;i<22;i++){var a=i/22*Math.PI*2+.07;s+='<path d="M100 150L'+(100+Math.cos(a)*240).toFixed(1)+' '+(150+Math.sin(a)*240).toFixed(1)+'" stroke="'+['#A8304A','#DED2BF','#498889'][i%3]+'" stroke-width="'+(i%3===1?.7:1.8)+'" opacity=".8"/>'}
      return '<svg viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice">'+s+'<circle cx="100" cy="150" r="13" fill="#DED2BF"/></svg>';
    }
  };
  $$('[data-art]').forEach(function(n){n.innerHTML=art[n.dataset.art]()});

  // ---- Tilt and shine: anything with .tilt follows the pointer ----
  $$('.tilt').forEach(function(t){
    t.addEventListener('pointermove',function(e){
      var r=t.getBoundingClientRect(),x=clamp((e.clientX-r.left)/r.width,0,1),y=clamp((e.clientY-r.top)/r.height,0,1);
      t.style.setProperty('--px',x.toFixed(3));t.style.setProperty('--py',y.toFixed(3));t.classList.add('lit');
    });
    t.addEventListener('pointerleave',function(){t.style.removeProperty('--px');t.style.removeProperty('--py');t.classList.remove('lit')});
  });

  // ---- The pack: drag along the top to tear it, or press the button ----
  (function(){
    var hero=$('#top'),pack=$('#pack'),read=$('#rip-read'),cards=$$('#hand .card');if(!pack)return;
    var title=$('h2',read),text=$('p',read),go=$('a',read),opened=false,drag=null,t=0,raf=0;
    var says={
      concerts:['Concerts','Live music is my favorite kind of storytelling: the wait, the first note, the scream.','Go to the show'],
      raves:['Raves','Give me a beat and I\u2019ll cut to it. Come make one.','Make a beat'],
      cosplay:['Cosplay','New wig, new makeup, new character. You get to pick mine.','Pick my wig'],
      pokemon:['Pok\u00e9mon','I open packs on camera, so of course my portfolio comes in one.','See my pulls'],
      rare:['Mariana, the rare one','Beauty, lifestyle and tech creator with a computer science background. 40+ brands so far.','See my work']
    };
    function tear(v){t=clamp(v,0,1);pack.style.setProperty('--t',t.toFixed(3))}
    function open(){
      if(opened)return;opened=true;drag=null;
      function burst(){
        tear(1);hero.classList.remove('sealed','tearing');hero.classList.add('open');
        cards.forEach(function(c){var b=$('button',c);b.disabled=false});
        $('#rip-seal').inert=true;read.inert=false;
        setTimeout(function(){pack.hidden=true;title.focus({preventScroll:true})},still?0:1300);
      }
      if(still){burst();return}
      hero.classList.add('tearing');var from=t,t0=performance.now();cancelAnimationFrame(raf);
      (function f(now){var k=clamp((now-t0)/(560*(1-from)+60),0,1);tear(from+(1-from)*(k*k*(3-2*k)));if(k<1)raf=requestAnimationFrame(f);else burst()})(t0);
    }
    function pick(c){
      var id=c.dataset.card,say=says[id];
      c.classList.remove('down');
      cards.forEach(function(x){x.classList.toggle('picked',x===c);$('button',x).setAttribute('aria-pressed',x===c?'true':'false')});
      $('#hand').classList.add('has-pick');
      title.textContent=say[0];text.textContent=say[1];go.textContent=say[2];go.href=id==='rare'?'#work':'#'+id;go.hidden=false;
      if(!still&&read.animate)read.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
      if(id==='rare'){$('button',c).setAttribute('aria-label','Mariana, the rare card');document.dispatchEvent(new Event('rare'))}
    }
    $('#rip-open').addEventListener('click',open);
    cards.forEach(function(c){$('button',c).addEventListener('click',function(){pick(c)})});
    pack.addEventListener('pointerdown',function(e){
      if(opened||e.button)return;cancelAnimationFrame(raf);drag={id:e.pointerId,x:e.clientX,moved:false};pack.setPointerCapture(e.pointerId);
    });
    pack.addEventListener('pointermove',function(e){
      if(!drag||e.pointerId!==drag.id||opened)return;var d=e.clientX-drag.x;
      if(!drag.moved){if(Math.abs(d)<6)return;drag.moved=true;hero.classList.add('tearing');pack.classList.toggle('from-right',d<0)}
      tear((pack.classList.contains('from-right')?-d:d)/(pack.offsetWidth*.8));if(t>=1)open();
    });
    function up(e){
      if(!drag||e.pointerId!==drag.id)return;var m=drag.moved;drag=null;
      if((!m&&e.type==='pointerup')||t>.5){open();return}
      hero.classList.remove('tearing');
      (function back(){tear(t*.8-.004);if(t>0)raf=requestAnimationFrame(back)})();
    }
    pack.addEventListener('pointerup',up);pack.addEventListener('pointercancel',up);
    // the pack and the fan lean toward the pointer
    if(!still)hero.addEventListener('pointermove',function(e){
      if(e.pointerType!=='mouse')return;
      hero.style.setProperty('--mx',(e.clientX/innerWidth*2-1).toFixed(3));hero.style.setProperty('--my',(e.clientY/innerHeight*2-1).toFixed(3));
    });
  })();

  // ---- The black cat: sits around the page, watches the pointer and answers when tapped ----
  (function(){
    var CAT='<svg viewBox="0 0 200 260"><defs><linearGradient id="cat-fur" x1="0" x2="1" y2=".3"><stop stop-color="#34414d"/><stop offset=".16" stop-color="#15171b"/><stop offset="1" stop-color="#08080a"/></linearGradient></defs><g class="cat-tail"><path d="M132 236c34 6 52-12 48-40-3-20-20-26-18-44 1-10 10-14 16-9" fill="none" stroke="#566572" stroke-width="16.6"/><path d="M132 236c34 6 52-12 48-40-3-20-20-26-18-44 1-10 10-14 16-9" fill="none" stroke-linecap="round" stroke="#0b0b0e" stroke-width="14.4" stroke-linecap="round"/></g><path d="M66 118c-22 26-36 62-36 98 0 26 14 38 40 38h66c22 0 30-14 28-38-3-40-18-74-38-96z" fill="url(#cat-fur)" stroke="#566572" stroke-width="1.3"/><path d="M74 168c-4 28-4 56-6 78-10 0-16 4-16 9h42l3-60 6 60h42c0-6-7-9-16-9-3-24-3-50-8-76z" fill="#0e0f12"/><g class="cat-head"><path d="M52 66C46 44 44 22 49 6c14 6 27 18 36 31 10-3 21-3 31 0 9-13 21-25 35-31 5 16 3 38-3 60 5 12 6 24 2 35-7 20-28 32-50 32s-43-12-50-32c-4-11-3-23 2-35z" fill="url(#cat-fur)" stroke="#566572" stroke-width="1.3"/><path d="M57 22c7 5 13 12 18 20-7 4-12 9-16 15-3-12-4-24-2-35zM143 22c-7 5-13 12-18 20 7 4 12 9 16 15 3-12 4-24 2-35z" fill="#2a1a20"/><g class="cat-eyes"><path d="M62 84c8-12 22-12 29 2-8 9-21 10-29-2zM138 84c-8-12-22-12-29 2 8 9 21 10 29-2z" fill="#C9BE8E"/><g class="cat-look" fill="#08080a"><ellipse cx="77" cy="84" rx="4.6" ry="7.4"/><ellipse cx="123" cy="84" rx="4.6" ry="7.4"/></g><g fill="#fff" opacity=".85"><circle cx="80" cy="80" r="1.7"/><circle cx="126" cy="80" r="1.7"/></g></g><path d="M95 101h10l-5 6z" fill="#3a2a2e"/><path d="M100 107c-1 6-7 8-11 5M100 107c1 6 7 8 11 5M84 106l-34-6M84 110l-34 4M116 106l34-6M116 110l34 4" fill="none" stroke="#6b6a68" stroke-width=".9" stroke-linecap="round" opacity=".7"/></g></svg>';
    var cats=$$('.cat').map(function(c,i){
      // each copy needs its own gradient id
      c.innerHTML='<button type="button" aria-label="Pet the cat">'+CAT.replace(/cat-fur/g,'cat-fur-'+i)+'</button><span class="miau" role="status"></span>';
      var o={c:c,look:$('.cat-look',c),head:$('.cat-head',c),on:false,t:0},says=['miau','prrr','miau?','prrrrr'],n=0;
      seen(c,function(v){o.on=v});
      $('button',c).addEventListener('click',function(){
        var m=$('.miau',c);m.textContent=says[n++%says.length];c.classList.add('pet');clearTimeout(o.t);o.t=setTimeout(function(){c.classList.remove('pet')},1500);
      });
      return o;
    });
    if(still)return;
    addEventListener('pointermove',function(e){cats.forEach(function(o){
      if(!o.on)return;var r=o.c.getBoundingClientRect(),x=clamp((e.clientX-r.left-r.width*.5)/320,-1,1),y=clamp((e.clientY-r.top-r.height*.33)/260,-1,1);
      o.look.style.transform='translate('+(x*8).toFixed(1)+'px,'+(y*3.4).toFixed(1)+'px)';o.head.style.transform='translate('+(x*3).toFixed(1)+'px,'+(y*2).toFixed(1)+'px) rotate('+(x*3.5).toFixed(1)+'deg)';
    })},{passive:true});
  })();

  // ---- A canvas that sizes itself and only draws on screen ----
  function scene(cv,draw){
    var g=cv.getContext&&cv.getContext('2d');if(!g)return {g:null,redraw:function(){}};
    var on=false,raf=0,prev=0,o={w:0,h:0,redraw:once};
    function size(){var k=Math.min(1.5,window.devicePixelRatio||1);o.w=cv.clientWidth;o.h=cv.clientHeight;cv.width=Math.round(o.w*k);cv.height=Math.round(o.h*k);g.setTransform(k,0,0,k,0,0)}
    function step(now){raf=0;if(!on)return;draw(g,o.w,o.h,now/1000,clamp((now-prev)/1000,0,.05));prev=now;if(!still)raf=requestAnimationFrame(step)}
    function once(){if(on&&!raf)raf=requestAnimationFrame(step)}
    addEventListener('resize',function(){size();once()});
    seen(cv,function(v){if(v&&!on){on=true;size();once()}else if(!v)on=false});
    return o;
  }

  // ---- The lily pond: moonlight on the water, ripples under the pointer and under every sticker that lands ----
  (function(){
    var cv=$('#pond');if(!cv)return;
    var r=seeded(5),rings=[],last=0,glints=[],sparks=[];
    for(var i=0;i<260;i++){var d=Math.pow(r(),1.5);glints.push({y:d,x:(r()+r()-1)*(.05+d*.17),w:(4+d*34)*(.3+r()),s:1+r()*3,p:r()*6.3})}
    for(i=0;i<34;i++)sparks.push({x:i%3?.5+(r()-.5)*.34:r(),y:.05+r()*.93,s:.5+r()*1.1,p:r()*6.3,k:3+r()*6});
    function ring(x,y,k){rings.push({x:x,y:y,k:clamp(k,.3,1.3),t:0});if(rings.length>26)rings.shift()}
    var s=scene(cv,function(g,w,h,t,dt){
      var b=g.createLinearGradient(0,0,0,h);b.addColorStop(0,'#0d1117');b.addColorStop(.5,'#111b26');b.addColorStop(1,'#0c0d10');g.fillStyle=b;g.fillRect(0,0,w,h);
      var mx=w*(w<861?.5:.66);
      g.globalCompositeOperation='lighter';
      var m=g.createRadialGradient(mx,0,0,mx,0,h*1.05);m.addColorStop(0,'rgba('+PARCH+',.24)');m.addColorStop(1,'rgba('+PARCH+',0)');g.save();g.translate(mx,0);g.scale(.42,1);g.translate(-mx,0);g.fillStyle=m;g.fillRect(mx-h*1.3,0,h*2.6,h);g.restore();
      glints.forEach(function(q){var a=Math.sin(t*q.s+q.p);if(a<0)return;g.fillStyle='rgba('+PARCH+','+(a*.42).toFixed(3)+')';g.beginPath();g.ellipse(mx+q.x*w+Math.sin(t*.7+q.p)*7,q.y*h,q.w*(.5+a*.5),1+q.y*2.2,0,0,7);g.fill()});
      sparks.forEach(function(q){var a=Math.pow(Math.max(0,Math.sin(t*.9*q.s+q.p)),6);if(a<.02)return;var x=q.x*w+(mx/w-.5)*w*(q.x>.3&&q.x<.7?1:0),y=q.y*h,k=q.k*(1+a)*1.5;
        g.fillStyle='rgba(255,238,214,'+a.toFixed(3)+')';g.beginPath();for(var j=0;j<8;j++){var u=j*Math.PI/4,z=j%2?k*.13:k;g.lineTo(x+Math.cos(u)*z,y+Math.sin(u)*z)}g.fill()});
      rings=rings.filter(function(q){q.t+=dt;return q.t<2.6});
      rings.forEach(function(q){for(var j=0;j<3;j++){var u=q.t-j*.2;if(u<0)continue;var R=(14+u*120)*q.k,a=(1-u/2.6)*.4*(1-j*.25);if(a<=0)continue;g.strokeStyle='rgba('+PARCH+','+a.toFixed(3)+')';g.lineWidth=1.4;g.beginPath();g.ellipse(q.x,q.y,R,R*.36,0,0,7);g.stroke()}});
      g.globalCompositeOperation='source-over';
    });
    function touch(e){var b=cv.getBoundingClientRect(),n=performance.now();if(e.type==='pointermove'&&n-last<170)return;last=n;ring(e.clientX-b.left,e.clientY-b.top,e.type==='pointerdown'?1.2:.5)}
    var pin=cv.parentNode;pin.addEventListener('pointermove',touch);pin.addEventListener('pointerdown',touch);
    addEventListener('splash',function(e){ring(e.detail.x,e.detail.y,e.detail.k)});
  })();

  // ---- Concerts: beams follow the pointer, and every phone you touch lights up ----
  (function(){
    var cv=$('#crowd');if(!cv)return;
    var box=$('#concerts'),tally=$('#crowd-count'),r=seeded(11),px=.6,aim=.6,people=[],lit=0;
    // three rows, back to front
    [[26,.70,.011],[19,.785,.0155],[13,.88,.024]].forEach(function(row,ri){
      for(var i=0;i<row[0];i++)people.push({x:(i+.15+r()*.7)/row[0],y:row[1]+r()*.035,k:row[2],row:ri,arm:r()>.35,lean:(r()-.5)*.8,up:3.4+r()*1.9,ph:r()*6.3,on:0,want:r()>.9});
    });
    function unit(w,h){return Math.max(w,h*.9)}
    function hand(p,w,h,t){var k=p.k*unit(w,h),sway=still?0:Math.sin(t*1.7+p.x*5)*k*.7;return [p.x*w+k*1.2+p.lean*k+sway,p.y*h+k*2-p.up*k]}
    var s=scene(cv,function(g,w,h,t,dt){
      px+=(aim-px)*Math.min(1,dt*3);
      g.clearRect(0,0,w,h);var i;
      g.globalCompositeOperation='lighter';
      for(i=0;i<7;i++){
        var x0=(i+.5)/7*w,tx=px*w+(i-3)*w*.09+(still?0:Math.sin(t*.5+i*1.9)*w*.07),c=[PARCH,TEAL,GOLD][i%3],b=g.createLinearGradient(x0,0,tx,h*.86);
        b.addColorStop(0,'rgba('+c+','+((w<861?.2:.34)+Math.min(.16,lit*.004))+')');b.addColorStop(1,'rgba('+c+',0)');
        g.fillStyle=b;g.beginPath();g.moveTo(x0-3,0);g.lineTo(x0+3,0);g.lineTo(tx+w*.055+30,h*.86);g.lineTo(tx-w*.055-30,h*.86);g.fill();
      }
      g.globalCompositeOperation='source-over';
      for(var row=0;row<3;row++){
        var col=['#1e3343','#182836','#111113'][row];g.fillStyle=g.strokeStyle=col;g.lineCap='round';
        people.forEach(function(p){
          if(p.row!==row)return;var k=p.k*unit(w,h),x=p.x*w,y=p.y*h+(still?0:Math.abs(Math.sin(t*2.2+p.ph))*-k*.35);
          g.beginPath();g.arc(x,y,k,0,7);g.fill();g.beginPath();g.ellipse(x,y+k*3.4,k*2,k*2.5,0,0,7);g.fill();g.fillRect(x-k*2,y+k*3,k*4,h);
          var a=hand(p,w,h,t);g.lineWidth=k*.62;g.beginPath();g.moveTo(x+k*1.4,y+k*2.4);g.lineTo(a[0],a[1]);g.stroke();
          p.on+=((p.want?1:0)-p.on)*(still?1:Math.min(1,dt*9));
          g.save();g.translate(a[0],a[1]-k*.8);g.rotate(p.lean*.25);g.fillStyle=p.on>.5?'rgb('+PARCH+')':col;g.fillRect(-k*.45,-k*.8,k*.9,k*1.55);g.restore();
        });
      }
      g.globalCompositeOperation='lighter';
      people.forEach(function(p){if(p.on<.05)return;var a=hand(p,w,h,t),k=p.k*unit(w,h)*3.4,y=a[1]-p.k*unit(w,h)*.8,gl=g.createRadialGradient(a[0],y,0,a[0],y,k);gl.addColorStop(0,'rgba('+PARCH+','+.15*p.on+')');gl.addColorStop(1,'rgba('+PARCH+',0)');g.fillStyle=gl;g.fillRect(a[0]-k,y-k,k*2,k*2)});
      g.globalCompositeOperation='source-over';
    });
    function count(){
      lit=people.filter(function(p){return p.want}).length;
      tally.textContent=lit===people.length?'The whole crowd is lit. That\u2019s the moment you want on film.':lit+' of '+people.length+' lights up';
    }
    function light(e){
      var b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;aim=clamp(x/b.width,0,1);
      var reach=e.pointerType==='mouse'?54:80,hit=false;
      people.forEach(function(p){if(p.want)return;var a=hand(p,b.width,b.height,performance.now()/1000);if(Math.hypot(a[0]-x,a[1]-y)<reach){p.want=hit=true}});
      if(hit)count();s.redraw();
    }
    box.addEventListener('pointermove',light);box.addEventListener('pointerdown',light);
    $('#crowd-all').addEventListener('click',function(){
      people.forEach(function(p){setTimeout(function(){p.want=true;count();s.redraw()},still?0:p.x*900)});
    });
    count();
  })();

  // ---- Raves: an eight-step beat maker; every clap cuts to another clip ----
  (function(){
    var grid=$('#beat'),play=$('#beat-play');if(!grid)return;
    var rows=[['Kick','10001000'],['Clap','00100010'],['Hat','01010101'],['Bass','10010010']],pads=[],BPM=128;
    rows.forEach(function(r,ri){
      var name=document.createElement('span');name.textContent=r[0];name.className='beat-name';grid.append(name);
      pads.push(r[1].split('').map(function(v,i){
        var b=document.createElement('button');b.type='button';b.className='pad r'+ri;b.setAttribute('aria-pressed',v==='1'?'true':'false');b.setAttribute('aria-label',r[0]+', step '+(i+1));
        b.addEventListener('click',function(){var on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on?'true':'false');if(on){ready();hit(ri,ctx?ctx.currentTime:0,i)}});
        grid.append(b);return b;
      }));
    });
    var ctx=null,out=null,noise=null,timer=0,next=0,step=0,playing=false;
    var pulse=0,flash=0,spin=0;
    function ready(){
      if(ctx){if(ctx.state==='suspended')ctx.resume();return}
      var A=window.AudioContext||window.webkitAudioContext;if(!A)return;
      ctx=new A();out=ctx.createDynamicsCompressor();var v=ctx.createGain();v.gain.value=.5;out.connect(v);v.connect(ctx.destination);
      noise=ctx.createBuffer(1,ctx.sampleRate*.3,ctx.sampleRate);var d=noise.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    }
    function env(t,peak,len){var g=ctx.createGain();g.gain.setValueAtTime(peak,t);g.gain.exponentialRampToValueAtTime(.001,t+len);g.connect(out);return g}
    function hiss(t,type,f,peak,len){var s=ctx.createBufferSource(),q=ctx.createBiquadFilter();s.buffer=noise;q.type=type;q.frequency.value=f;s.connect(q);q.connect(env(t,peak,len));s.start(t);s.stop(t+len)}
    function hit(r,t,i){
      if(!ctx)return;var o;
      if(r===0){o=ctx.createOscillator();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);o.connect(env(t,1,.32));o.start(t);o.stop(t+.33)}
      else if(r===1)hiss(t,'bandpass',1700,.7,.17);
      else if(r===2)hiss(t,'highpass',8000,.28,.05);
      else{o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=[55,55,65.4,82.4,55,55,73.4,49][i];var q=ctx.createBiquadFilter();q.type='lowpass';q.Q.value=9;q.frequency.setValueAtTime(900,t);q.frequency.exponentialRampToValueAtTime(140,t+.22);o.connect(q);q.connect(env(t,.42,.27));o.start(t);o.stop(t+.28)}
    }
    // the phone cuts to a new clip on every clap
    var shots=$$('#cuts img'),shot=0;
    function cut(){shots[shot].classList.remove('on');shot=(shot+1)%shots.length;shots[shot].classList.add('on')}
    function show(i){
      pads.forEach(function(row,r){
        row.forEach(function(b,j){b.classList.toggle('now',j===i)});
        if(row[i].getAttribute('aria-pressed')!=='true')return;
        if(r===0)pulse=1;if(r===1){flash=1;cut()}if(r===3)spin+=.12;
      });
    }
    function tick(){
      while(next<ctx.currentTime+.12){
        (function(i,t){
          pads.forEach(function(row,r){if(row[i].getAttribute('aria-pressed')==='true')hit(r,t,i)});
          setTimeout(function(){if(playing)show(i)},Math.max(0,(t-ctx.currentTime)*1000));
        })(step,next);
        step=(step+1)%8;next+=30/BPM;
      }
    }
    function stop(){playing=false;clearInterval(timer);play.textContent='Play';$$('.now',grid).forEach(function(b){b.classList.remove('now')})}
    play.addEventListener('click',function(){
      if(playing){stop();return}
      ready();if(!ctx)return;playing=true;play.textContent='Stop';step=0;next=ctx.currentTime+.06;timer=setInterval(tick,25);tick();
    });
    $('#beat-clear').addEventListener('click',function(){pads.forEach(function(r){r.forEach(function(b){b.setAttribute('aria-pressed','false')})})});
    seen($('#raves'),function(v){if(!v&&playing)stop()});
    document.addEventListener('visibilitychange',function(){if(document.hidden&&playing)stop()});
    scene($('#lasers'),function(g,w,h,t,dt){
      pulse*=Math.exp(-dt*4.5);flash*=Math.exp(-dt*6);spin+=dt*(playing?.09:.03);
      g.clearRect(0,0,w,h);var narrow=w<861,cx=narrow?w*.5:w*.78,cy=narrow?h*.8:h*.5,R=Math.hypot(w,h),i;
      g.globalCompositeOperation='lighter';
      for(i=0;i<26;i++){
        var a=i/26*Math.PI*2+(i%2?spin:-spin),c=[VELVET,TEAL,PARCH][i%3],b=g.createRadialGradient(cx,cy,0,cx,cy,R*.8);
        b.addColorStop(0,'rgba('+c+','+(.2+.4*pulse)+')');b.addColorStop(1,'rgba('+c+',0)');
        g.strokeStyle=b;g.lineWidth=(i%3===2?1:2.4)+pulse*2;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);g.stroke();
      }
      for(i=0;i<5;i++){var q=((i/5+t*.06)%1);g.strokeStyle='rgba('+GOLD+','+(1-q)*(.16+.3*flash)+')';g.lineWidth=1.5+flash*2;g.beginPath();g.arc(cx,cy,q*R*.62,0,7);g.stroke()}
      g.globalCompositeOperation='source-over';
    });
  })();

  // ---- Cosplay: the wig picker. interactive.js repaints the illustration, and she keeps it on for the rest of the page. ----
  $$('.wigs button').forEach(function(b,i,all){b.addEventListener('click',function(){
    all.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
    var c=function(h){return h?[1,3,5].map(function(k){return parseInt(h.substr(k,2),16)/255}):null};
    document.dispatchEvent(new CustomEvent('wig',{detail:{left:c(b.dataset.left),right:c(b.dataset.right),lift:+b.dataset.lift||1}}));
  })});

  // ---- Any button that names a clip opens it in the full-screen player ----
  $$('[data-open]').forEach(function(b){b.addEventListener('click',function(){document.dispatchEvent(new CustomEvent('clip',{detail:b.dataset.open}))})});
  $$('.pull video').forEach(function(v){
    v.addEventListener('playing',function(){v.classList.add('on')});
    if(!still)seen(v,function(on){if(on){if(!v.getAttribute('src')){v.muted=true;v.src=v.dataset.src}var p=v.play();if(p)p.catch(function(){})}else if(!v.paused)v.pause()});
  });
})();
