// Section interactions: brand strip, photo stack, full-screen clips, flip cards and the package builder.
// Every section also reads normally without this file.
(function(){
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
  if(!('IntersectionObserver' in window))return;
  var mq=function(q){return !!(window.matchMedia&&matchMedia(q).matches)};
  var still=mq('(prefers-reduced-motion: reduce)');
  var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
  function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
  function button(cls,text,label){var b=el('button',cls,text);b.type='button';if(label)b.setAttribute('aria-label',label);return b}
  document.documentElement.classList.add('js-sections');

  // ---- Clips that play only while they are on screen ----
  function play(v){if(!v.getAttribute('src'))v.src=v.dataset.src;var p=v.play();if(p)p.catch(function(){})}
  var watch=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)play(e.target);else if(!e.target.paused)e.target.pause()})},{threshold:.2});
  function film(name){
    var v=el('video');v.dataset.src='/work/'+name+'.mp4';v.muted=v.loop=v.playsInline=true;v.preload='none';v.setAttribute('aria-hidden','true');
    v.addEventListener('playing',function(){v.classList.add('on')});return v;
  }
  function clip(name,moving){
    var b=el('div','clip-box'),im=el('img');im.src='/work/'+name+'.jpg';im.alt='';im.loading='lazy';b.append(im);
    if(moving&&!still){var v=film(name);b.append(v);watch.observe(v)}return b;
  }

  // ---- Start a message for the visitor, without touching anything they wrote themselves ----
  var drafted='';
  function compose(text){
    var m=$('#cf-message'),v=m.value;
    if(drafted&&v.indexOf(drafted)>-1)m.value=v.replace(drafted,function(){return text});
    else m.value=v.trim()?v.replace(/\s+$/,'')+'\n\n'+text:text;
    drafted=text;
    var beside=mq('(min-width:861px)');
    $(beside?'#contact-form':'#greeter').scrollIntoView({behavior:still?'auto':'smooth',block:beside?'center':'start'});
    $('#cf-name').focus({preventScroll:true});
  }

  // ---- Brands: a strip that drifts, slows under the cursor and can be flung; categories open the full list ----
  (function(){
    var groups=$$('#brands .brand-group');if(!groups.length)return;
    var bar=el('div','brand-cats');bar.setAttribute('role','group');bar.setAttribute('aria-label','Brands by category');
    var strip=el('div','strip');strip.setAttribute('aria-hidden','true');
    var names=[];
    groups.forEach(function(g,i){
      g.id='brand-group-'+i;g.hidden=true;
      var b=button('',$('h3',g).textContent);b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls',g.id);b.dataset.g=i;
      b.append(el('small','',$$('li',g).length));
      b.addEventListener('click',function(){
        var open=g.hidden;
        groups.forEach(function(x,j){x.hidden=!(open&&j===i)});
        $$('button',bar).forEach(function(x){x.setAttribute('aria-expanded',x===b&&open?'true':'false')});
        if(open)strip.dataset.on=i;else delete strip.dataset.on;
      });
      bar.append(b);
      $$('li',g).forEach(function(li){names.push([li.textContent,i])});
    });
    var head=$('#brands .head');head.after(bar);
    if(still)return;
    $('#brands').insertBefore(strip,$('#brands .wrap').nextSibling);
    var rows=[[],[],[]],per=Math.ceil(names.length/3);
    names.forEach(function(n,i){rows[Math.floor(i/per)].push(n)});
    rows=rows.map(function(list,i){
      var row=el('div','strip-row'),track=el('div','strip-track');
      for(var k=0;k<4;k++)list.forEach(function(n){var s=el('span','',n[0]);s.dataset.g=n[1];track.append(s)});
      row.append(track);strip.append(row);
      return {row:row,track:track,x:0,v:0,dir:i%2?1:-1,held:false,over:false,ease:1};
    });
    rows.forEach(function(r){
      var last=0,lt=0,id=null;
      r.row.addEventListener('pointerenter',function(e){r.over=e.pointerType==='mouse'});
      r.row.addEventListener('pointerleave',function(){r.over=false});
      r.row.addEventListener('pointerdown',function(e){id=e.pointerId;last=e.clientX;lt=e.timeStamp;r.held=true;r.v=0;r.row.setPointerCapture(id)});
      r.row.addEventListener('pointermove',function(e){
        if(!r.held||e.pointerId!==id)return;
        var d=e.clientX-last,t=Math.max(8,e.timeStamp-lt)/1000;r.x+=d;r.v=r.v*.6+(d/t)*.4;last=e.clientX;lt=e.timeStamp;
      });
      ['pointerup','pointercancel'].forEach(function(n){r.row.addEventListener(n,function(e){
        if(e.pointerId!==id)return;r.held=false;id=null;r.v=e.timeStamp-lt>90?0:clamp(r.v,-2600,2600);if(Math.abs(r.v)>60)r.dir=r.v<0?-1:1;
      })});
    });
    var on=false,prev=0;
    function tick(now){
      if(!on)return;var dt=clamp((now-prev)/1000,0,.04);prev=now;
      rows.forEach(function(r){
        r.ease+=((r.over?.18:1)-r.ease)*Math.min(1,dt*5);
        if(!r.held){r.x+=(r.dir*34*r.ease+r.v)*dt;r.v*=Math.exp(-dt*2.4)}
        var w=r.track.scrollWidth/4;if(w){r.x=((r.x%w)-w)%w;r.track.style.transform='translate3d('+r.x.toFixed(1)+'px,0,0)'}
      });
      requestAnimationFrame(tick);
    }
    new IntersectionObserver(function(es){var v=es[es.length-1].isIntersecting;if(v&&!on){on=true;prev=performance.now();requestAnimationFrame(tick)}else if(!v)on=false}).observe(strip);
  })();

  // ---- About: a stack of photos to flick through ----
  (function(){
    var stack=$('#about .reel-stack');if(!stack)return;
    var cards=$$('.phone',stack),order=[1,2,0],slots=['p2','p3','p1']; // front, right, left
    function lay(){order.forEach(function(c,i){cards[c].classList.remove('p1','p2','p3');cards[c].classList.add(slots[i])})}
    function next(dir){if(dir<0)order.unshift(order.pop());else order.push(order.shift());lay()}
    lay();
    var more=button('btn btn-ghost stack-next','Next photo');stack.after(more);more.addEventListener('click',function(){next(1)});
    cards.forEach(function(c,i){
      var x=0,sx=0,id=null,moved=false;
      $('img',c).draggable=false;
      c.addEventListener('pointerdown',function(e){if(e.button)return;id=e.pointerId;sx=e.clientX;x=0;moved=false});
      c.addEventListener('pointermove',function(e){
        if(e.pointerId!==id||order[0]!==i)return;x=e.clientX-sx;
        if(!moved&&Math.abs(x)>6){moved=true;c.setPointerCapture(id);c.classList.add('drag')}
        if(moved)c.style.transform='translate('+x+'px,'+Math.abs(x)*.05+'px) rotate('+x*.06+'deg)';
      });
      function up(e){
        if(e.pointerId!==id)return;id=null;c.classList.remove('drag');
        if(e.type==='pointercancel'){c.style.transform='';return}
        if(order[0]!==i){while(order[0]!==i)order.push(order.shift());lay();return}
        if(Math.abs(x)<70){c.style.transform='';if(!moved)next(1);return}
        // fly out, then tuck in behind the others
        c.style.transform='translate('+(x<0?-130:130)+'%,4%) rotate('+(x<0?-16:16)+'deg)';
        setTimeout(function(){c.style.transform='';next(x<0?1:-1)},still?0:170);
      }
      c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
    });
  })();

  // ---- Specialties: one full-screen scene each; scrolling opens the next like a lens ----
  (function(){
    var sec=$('#niches'),items=$$('#niches .niche');if(still||!items.length)return;
    var looks=[['kbeauty-3-step','#294C4D'],['makeup-3','#48151F'],['savital','#A18B70'],['','#DED2BF','/work/start3.jpeg'],['ai-visuals','#142331'],['apps-tools','#111113']],light=['#A18B70','#DED2BF'];
    var box=el('div','scenes'),pin=el('div','scenes-pin'),dots=el('div','scenes-dots'),n=items.length,now=-1,on=false,busy=false;
    box.style.setProperty('--n',n);dots.setAttribute('role','group');dots.setAttribute('aria-label','Specialties');
    items.forEach(function(s,i){
      var l=looks[i%looks.length],words=el('div','scene-text'),shot=el('div','scene-shot'),im=el('img');
      words.append.apply(words,[].slice.call(s.childNodes));im.src=l[2]||'/work/'+l[0]+'.jpg';im.alt='';im.loading='lazy';shot.append(im);
      if(l[0]){var v=el('video');v.dataset.src='/work/'+l[0]+'.mp4';v.muted=v.loop=v.playsInline=true;v.preload='none';v.setAttribute('aria-hidden','true');v.addEventListener('playing',function(){v.classList.add('on')});shot.append(v)}
      s.className='scene'+(light.indexOf(l[1])<0?' night':'');s.style.background=l[1];s.append(words,shot);pin.append(s);
      var d=button('','','Go to '+$('h3',s).textContent);d.addEventListener('click',function(){
        scrollTo({top:box.getBoundingClientRect().top+scrollY-64+(i+.1)/(n-.4)*(box.offsetHeight-pin.offsetHeight),behavior:'smooth'});
      });dots.append(d);
    });
    pin.append(dots);box.append(pin);$('.niches',sec).remove();sec.classList.add('has-scenes');sec.append(box);
    function draw(){
      busy=false;
      var raw=clamp((64-box.getBoundingClientRect().top)/Math.max(1,box.offsetHeight-pin.offsetHeight),0,1)*(n-.4),front=0;
      var k=items.map(function(s,i){if(!i)return 1;var t=clamp((raw-i+.4)/.4,0,1);t=t*t*(3-2*t);if(t>.5)front=i;return t});
      items.forEach(function(s,i){
        var t=k[i],out=k[i+1]||0;
        s.style.clipPath=t<1?'circle('+(t*130).toFixed(2)+'% at var(--cx) var(--cy))':'none';
        s.style.setProperty('--in',(1-t).toFixed(3));s.style.setProperty('--out',out.toFixed(3));
      });
      if(front!==now||!on){
        now=front;pin.classList.toggle('dark',items[front].classList.contains('night'));
        $$('button',dots).forEach(function(d,i){if(i===front)d.setAttribute('aria-current','true');else d.removeAttribute('aria-current')});
        items.forEach(function(s,i){var v=$('video',s);if(!v)return;
          if(on&&i===front){if(!v.getAttribute('src'))v.src=v.dataset.src;var p=v.play();if(p)p.catch(function(){})}else if(!v.paused)v.pause()});
      }
    }
    function ask(){if(!busy){busy=true;requestAnimationFrame(draw)}}
    addEventListener('scroll',function(){if(on)ask()},{passive:true});addEventListener('resize',ask);
    new IntersectionObserver(function(es){on=es[es.length-1].isIntersecting;now=-1;ask()}).observe(box);
    draw();
  })();

  // ---- Work: a ring of phones that turns with the page, by hand or with the arrows; the grid is one tap away ----
  (function(){
    var grid=$('.work-grid'),bar=$('.work-filters'),all=$$('.work-card');if(still||!grid)return;
    var STEP=20,SIDE=4,ring=true,list=[],pos=-3,to=0,on=false,raf=0,drag=null,moved=false,idle=0,lastY=scrollY,prev=0,vel=0;
    var tools=el('div','ring-tools'),back=button('ring-btn','\u2039','Previous video'),fwd=button('ring-btn','\u203a','Next video'),swap=button('btn btn-ghost','See all as a grid');
    tools.append(back,swap,fwd);grid.after(tools);
    var loops=function(){return list.length>=SIDE*2+1};
    var bound=function(v){return loops()?v:clamp(v,0,Math.max(0,list.length-1))};
    function off(i){var n=list.length,d=i-pos;return loops()?((d+n/2)%n+n)%n-n/2:d}
    function place(){
      var w=list[0]?list[0].offsetWidth||w0:w0;w0=w;var R=w*1.13/(2*Math.sin(STEP*Math.PI/360));
      list.forEach(function(c,i){
        var d=off(i),a=Math.abs(d);
        if(a>SIDE+.4){if(c.style.display!=='none')c.style.display='none';return}
        if(c.style.display)c.style.display='';
        c.style.transform='translate(-50%,0) translateZ('+(-R).toFixed(0)+'px) rotateY('+(d*STEP).toFixed(2)+'deg) translateZ('+R.toFixed(0)+'px)';
        c.style.opacity=clamp((SIDE+.4-a)*1.4,0,1);c.style.zIndex=100-Math.round(a*10);c.style.setProperty('--shade',clamp(a*.17,0,.62).toFixed(2));c.classList.toggle('front',a<.5);
      });
    }
    var w0=220;
    function tick(t){
      raf=0;var dt=clamp((t-prev)/1000,0,.09);prev=t;
      if(!drag){
        if(Math.abs(vel)>.05){to=bound(to+vel*dt);vel*=Math.exp(-dt*4)}
        else if(t-idle>140)to=Math.round(to);
      }
      pos+=(to-pos)*(1-Math.exp(-dt*(drag?22:7)));place();
      if(on&&ring&&(drag||Math.abs(to-pos)>.002||Math.abs(vel)>.05||to!==Math.round(to)))raf=requestAnimationFrame(tick);
    }
    function run(){if(!raf&&ring){prev=performance.now();raf=requestAnimationFrame(tick)}}
    function fill(spin){
      list=all.filter(function(c){return !c.hidden});
      all.forEach(function(c){if(list.indexOf(c)<0){c.removeAttribute('style');c.classList.remove('front')}});
      to=loops()?0:Math.floor((list.length-1)/2);pos=to-(spin?2.4:0);vel=0;back.disabled=fwd.disabled=list.length<2;place();run();
    }
    function mode(r){
      ring=r;grid.classList.toggle('carousel',r);tools.classList.toggle('flat',!r);swap.textContent=r?'See all as a grid':'Back to the carousel';back.hidden=fwd.hidden=!r;
      if(r)fill(true);else all.forEach(function(c){c.removeAttribute('style');c.classList.remove('front')});
    }
    function go(d){vel=0;idle=0;to=bound(Math.round(to)+d);run()}
    back.addEventListener('click',function(){go(-1)});fwd.addEventListener('click',function(){go(1)});
    swap.addEventListener('click',function(){mode(!ring);$('#work .work-filters').scrollIntoView({behavior:'smooth',block:'start'})});
    bar.addEventListener('click',function(e){if(ring&&e.target.closest('button'))fill(true)});
    addEventListener('scroll',function(){
      var d=scrollY-lastY;lastY=scrollY;if(!on||!ring||drag||Math.abs(d)>400)return;
      to=bound(to+d*.0035);idle=performance.now();run();
    },{passive:true});
    grid.addEventListener('pointerdown',function(e){moved=false;if(!ring||e.button)return;drag={id:e.pointerId,x:e.clientX,t:e.timeStamp,s:e.clientX};vel=0});
    addEventListener('pointermove',function(e){
      if(!drag||e.pointerId!==drag.id)return;
      if(!moved&&Math.abs(e.clientX-drag.s)<7)return;
      if(!moved){moved=true;drag.x=e.clientX;grid.classList.add('grabbed')}
      var d=-(e.clientX-drag.x)/(w0*1.1),dt=Math.max(8,e.timeStamp-drag.t)/1000;to=bound(to+d);vel=vel*.5+d/dt*.5;drag.x=e.clientX;drag.t=e.timeStamp;run();
    });
    ['pointerup','pointercancel'].forEach(function(n){addEventListener(n,function(e){
      if(!drag||e.pointerId!==drag.id)return;if(e.timeStamp-drag.t>90)vel=0;vel=clamp(vel,-9,9);drag=null;idle=0;grid.classList.remove('grabbed');run();
    })});
    grid.addEventListener('dragstart',function(e){e.preventDefault()});
    // a drag is not a tap, and tapping a side video brings it to the front first
    grid.addEventListener('click',function(e){
      if(!ring)return;var c=e.target.closest('.work-card'),d=c?Math.round(off(list.indexOf(c))):0;
      if(moved||d){e.preventDefault();e.stopPropagation();if(!moved)go(d);moved=false}
    },true);
    new IntersectionObserver(function(es){on=es[es.length-1].isIntersecting;lastY=scrollY;if(on)run()}).observe(grid);
    addEventListener('resize',function(){if(ring)place()});
    mode(true);
  })();

  // ---- Her: she pops up once per section with a tip and a way to the next one ----
  (function(){
    if(still)return;
    var stops=[['showreel','All of these are mine! Tap one to watch it.'],['brands','Brands I\u2019ve created for. Drag them around!'],['about','That\u2019s the real me. Swipe through my photos.'],
      ['niches','Keep scrolling, every specialty has its own scene.'],['work','Now the fun part, my work! Give it a spin.'],['services','Tap a service to see it in action.'],['packages','Build your package here and send it to me.'],['contact']];
    var names={brands:'Brands',about:'About me',niches:'Specialties',work:'My work',services:'Services',packages:'Rates',contact:'Contact'};
    var g=el('aside','guide'),c=el('canvas','peek'),b=el('div','guide-bubble'),text=el('p'),next=button('guide-next',''),shut=button('guide-x','\u00d7','Hide the guide');
    g.setAttribute('aria-label','Guide');g.inert=true;c.width=460;c.height=380;c.setAttribute('aria-hidden','true');
    b.append(text,next,shut);g.append(c,b);document.body.append(g);
    var here='',seen={},wait=0,gone=0,off=false,target='';
    function hide(){g.classList.remove('up');g.inert=true;clearTimeout(gone)}
    function later(){clearTimeout(gone);gone=setTimeout(function(){if(g.matches(':hover')||g.contains(document.activeElement))later();else hide()},6500)}
    function pop(i){
      if(off||document.documentElement.classList.contains('lb-open'))return;
      seen[stops[i][0]]=true;target=stops[i+1][0];text.textContent=stops[i][1];next.textContent='Next: '+names[target]+' \u2192';g.inert=false;g.classList.add('up');later();
    }
    next.addEventListener('click',function(){hide();document.getElementById(target).scrollIntoView({behavior:'smooth'})});
    shut.addEventListener('click',function(){off=true;hide()});
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      var i=stops.findIndex(function(s){return s[0]===e.target.id});
      if(!e.isIntersecting){if(here===e.target.id){here='';clearTimeout(wait);hide()}return}
      here=e.target.id;clearTimeout(wait);if(seen[here]||!stops[i][1])return;
      wait=setTimeout(function(){pop(i)},650);
    })},{rootMargin:'-40% 0px -59% 0px'});
    stops.forEach(function(s){io.observe(document.getElementById(s[0]))});
  })();

  // ---- Work: cards glide when filtered, and clips open full screen ----
  (function(){
    var cards=$$('.work-card'),bar=$('.work-filters');
    $$('button',bar).forEach(function(b){
      var brands=(b.dataset.brand||'').split(','),f=b.dataset.f;
      b.append(el('small','',cards.filter(function(c){return f==='all'||c.dataset.c===f||brands.indexOf($('.brand',c).textContent)>-1}).length));
    });
    if(!still&&cards[0]&&cards[0].animate)bar.addEventListener('click',function(e){
      if(!e.target.closest('button')||$('.work-grid').classList.contains('carousel'))return;
      var was=cards.map(function(c){return c.hidden?null:c.getBoundingClientRect()});
      requestAnimationFrame(function(){cards.forEach(function(c,i){
        if(c.hidden)return;var a=was[i],b=c.getBoundingClientRect();
        if(b.top>innerHeight*1.5)return;
        var o={duration:460,easing:'cubic-bezier(.2,.8,.2,1)'};
        if(!a)c.animate([{opacity:0,transform:'scale(.86)'},{opacity:1,transform:'none'}],o);
        else if(a.left!==b.left||a.top!==b.top)c.animate([{transform:'translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px)'},{transform:'none'}],o);
      })});
    },true);

    var box=el('dialog','lb');if(!box.showModal)return;
    box.setAttribute('aria-label','Video viewer');
    var track=el('div','lb-track'),bottom=el('div','lb-info'),count=el('p','lb-count'),name=el('p','lb-name'),kind=el('p','lb-kind');
    var close=button('lb-btn lb-close','\u00d7','Close'),back=button('lb-btn lb-prev','\u2039','Previous video'),fwd=button('lb-btn lb-next','\u203a','Next video');
    var bar2=el('div','lb-bar'),fill=el('i'),links=el('div','lb-links');
    var insta=el('a','btn btn-solid','Full video on Instagram');insta.target='_blank';insta.rel='noopener';
    var want=button('btn btn-ghost','I want one like this');
    bar2.append(fill);links.append(insta,want);bottom.append(bar2,count,name,kind,links);box.append(track,bottom,back,fwd,close);document.body.append(box);
    var list=[],now=-1,resume=[];
    function info(c){return {name:$('.brand',c).textContent,kind:$('.fmt',c).textContent,href:$('a',c).href,mp4:$('.clip',c).dataset.src}}
    function step(){var a=track.children;return a.length>1?a[1].offsetLeft-a[0].offsetLeft:track.clientWidth}
    function show(i){
      if(i===now||!list[i])return;now=i;var d=list[i];
      $$('.lb-slide',track).forEach(function(s,j){
        var v=$('video',s);s.classList.toggle('on',j===i);
        if(j===i){if(!v.getAttribute('src'))v.src=d.mp4;v.currentTime=0;var p=v.play();if(p)p.catch(function(){})}else v.pause();
      });
      count.textContent=(i+1)+' / '+list.length;name.textContent=d.name;kind.textContent=d.kind;insta.href=d.href;fill.style.transform='scaleX(0)';
      back.disabled=!i;fwd.disabled=i===list.length-1;
    }
    function go(i,jump){i=clamp(i,0,list.length-1);track.scrollTo({left:i*step(),behavior:jump||still?'instant':'smooth'});if(jump)show(i)}
    track.addEventListener('scroll',function(){show(clamp(Math.round(track.scrollLeft/step()),0,list.length-1))},{passive:true});
    function open(card){
      var set=cards.filter(function(c){return !c.hidden&&$('.clip',c)});list=set.map(info);now=-1;track.textContent='';
      list.forEach(function(d,i){
        var s=el('div','lb-slide'),im=el('img'),v=el('video');im.src=d.mp4.replace('.mp4','.jpg');im.alt='';im.loading='lazy';
        v.muted=true;v.loop=true;v.playsInline=true;v.preload='none';
        v.addEventListener('playing',function(){v.classList.add('on')});
        v.addEventListener('timeupdate',function(){if(i===now&&v.duration)fill.style.transform='scaleX('+v.currentTime/v.duration+')'});
        s.addEventListener('click',function(){if(i!==now)go(i);else if(v.paused)v.play();else v.pause()});
        s.append(im,v);track.append(s);
      });
      resume=$$('video').filter(function(v){return !v.paused&&!box.contains(v)});resume.forEach(function(v){v.pause()});
      document.documentElement.classList.add('lb-open');box.showModal();go(set.indexOf(card),true);
    }
    document.addEventListener('clip',function(e){
      var c=cards.filter(function(c){return $('.clip',c)&&$('.clip',c).dataset.src==='/work/'+e.detail+'.mp4'})[0];if(!c)return;
      if(c.hidden)$('#f-all').click();open(c);
    });
    box.addEventListener('close',function(){
      document.documentElement.classList.remove('lb-open');track.textContent='';now=-1;
      resume.forEach(function(v){var p=v.play();if(p)p.catch(function(){})});
    });
    box.addEventListener('click',function(e){if(e.target===box||e.target===track)box.close()});
    box.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(now+(e.key==='ArrowRight'?1:-1))}});
    close.addEventListener('click',function(){box.close()});back.addEventListener('click',function(){go(now-1)});fwd.addEventListener('click',function(){go(now+1)});
    want.addEventListener('click',function(){var d=list[now];box.close();compose("Hi Mariana, I'd love a video like this one: "+d.name+' ('+d.kind+'), '+d.href)});
    window.addEventListener('resize',function(){if(box.open)go(now,true)});
    cards.forEach(function(c){
      if(!$('.clip',c))return;
      var a=$('.work-link',c),t=$('.ig-tag',c),d=info(c);
      a.setAttribute('aria-label','Play '+d.name+', '+d.kind);t.textContent='Play';t.classList.add('play-tag');
      a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!$('.clip',c))return;e.preventDefault();open(c)});
    });
  })();

  // ---- Beyond beauty: clips behind the tiles ----
  $$('#beyond-beauty .niche').forEach(function(n){
    var words=el('div','tile-text');words.append.apply(words,[].slice.call(n.childNodes));
    if(n.dataset.clip){n.append(clip(n.dataset.clip,true));n.classList.add('filmed')}n.append(words);
  });

  // ---- Services: a list of huge titles; the phone beside it plays an example of the open one ----
  (function(){
    var rows=$$('.svc'),box=$('.services'),wide=window.matchMedia?matchMedia('(min-width:861px)'):{matches:true};if(!rows.length)return;
    var list=el('div','svc-list'),side=el('div','svc-side'),shot=el('div','svc-shot'),open=-1,seen=-1,tints=['#294C4D','#48151F','#142331'];
    side.append(shot);
    rows.forEach(function(r,i){
      var h=$('h3',r),name=h.textContent,b=button('svc-name',name),body=el('div','svc-body'),inner=el('div'),ask=button('btn btn-solid','Ask me about this');
      b.setAttribute('aria-expanded','false');body.id='svc-'+i;b.setAttribute('aria-controls',body.id);
      h.textContent='';h.append(b);inner.append($('p',r),ask);body.append(inner);r.dataset.letter=$('.ic',r).textContent;$('.ic',r).remove();r.append(body);list.append(r);
      b.addEventListener('click',function(){turn(i)});
      r.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse'&&wide.matches)film(i)});
      ask.addEventListener('click',function(){compose("Hi Mariana, I'm interested in: "+name+'. ')});
    });
    list.addEventListener('pointerleave',function(){if(wide.matches)film(open)});
    box.append(list,side);
    function film(i){
      if(i===seen||i<0)return;seen=i;var r=rows[i],old=shot.lastElementChild,now=r.dataset.clip?clip(r.dataset.clip,true):el('div','svc-letter',r.dataset.letter);
      shot.append(now);
      if(!still&&now.animate&&old)now.animate([{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0)'}],{duration:420,easing:'cubic-bezier(.3,.8,.2,1)'});
      if(old)setTimeout(function(){old.remove()},still?0:430);
      $('#services').style.setProperty('--tint',tints[i%tints.length]);
    }
    function turn(i){
      if(i===open&&!wide.matches){i=-1}
      open=i;rows.forEach(function(r,j){r.classList.toggle('open',j===i);$('.svc-name',r).setAttribute('aria-expanded',j===i?'true':'false');$('.svc-body',r).inert=j!==i});
      seat();film(i);
    }
    // on phones the clip sits inside the open row
    function seat(){if(wide.matches)side.append(shot);else if(open>-1)$('.svc-body>div',rows[open]).prepend(shot)}
    if(wide.addEventListener)wide.addEventListener('change',seat);
    turn(0);
  })();

  // ---- How we work: the four steps move sideways while you scroll, and each picture draws itself ----
  (function(){
    var sec=$('#process'),steps=$('.steps',sec);
    var art=[
      '<ul class="a-brief"><li>Product</li><li>Goals</li><li>Key messages</li><li>Do\u2019s and don\u2019ts</li></ul>',
      '<div class="a-board"><i><b>Hook</b></i><i><b>Script</b></i><i><b>Look</b></i></div>',
      '<div class="a-film"><img src="/work/makeup-2.jpg" alt="" loading="lazy"><span>Rec</span></div>',
      '<div class="a-files"><img src="/work/makeup-2.jpg" alt="" loading="lazy"><img src="/work/makeup-2.jpg" alt="" loading="lazy"><img src="/work/makeup-2.jpg" alt="" loading="lazy"><b>9:16</b><b>4:5</b><b>1:1</b></div>'];
    var list=$$('.step',steps);
    list.forEach(function(s,i){var a=el('div','step-art');a.setAttribute('aria-hidden','true');a.innerHTML=art[i];s.append(a)});
    if(still)return;
    var run=el('div','walk'),pin=el('div','walk-pin'),head=$('.sec-head',sec),on=false,busy=false;
    sec.classList.add('walks');steps.prepend(head);pin.append(steps);run.append(pin);sec.append(run);$('.wrap',sec).remove();
    function draw(){
      busy=false;var p=clamp((64-run.getBoundingClientRect().top)/Math.max(1,run.offsetHeight-pin.offsetHeight),0,1),far=steps.scrollWidth-pin.clientWidth,x=p*far;
      steps.style.transform='translate3d('+(-x).toFixed(1)+'px,0,0)';
      list.forEach(function(s){s.style.setProperty('--k',clamp((x+pin.clientWidth*.92-s.offsetLeft)/(s.offsetWidth*.82),0,1).toFixed(3))});
    }
    function ask(){if(!busy){busy=true;requestAnimationFrame(draw)}}
    addEventListener('scroll',function(){if(on)ask()},{passive:true});addEventListener('resize',ask);
    new IntersectionObserver(function(es){on=es[es.length-1].isIntersecting;ask()}).observe(run);draw();
  })();

  // ---- Showreel: a leaning wall of every clip; its columns drift, follow the scroll and open the viewer ----
  (function(){
    var sec=$('#showreel'),wall=$('#wall'),names=$$('.work-card .clip').map(function(v){return v.dataset.src.replace(/^.*\/|\.mp4$/g,'')});if(!wall||!names.length)return;
    var COLS=7,ROWS=4,cols=[];
    // spread the clips so neighbours differ
    var mixed=names.map(function(n,i){return names[i*8%names.length]});
    for(var c=0;c<COLS;c++){
      var col=el('div','wall-col');
      for(var r=0;r<ROWS*3;r++){
        var n=mixed[(c*ROWS+r%ROWS)%mixed.length],t=el('div','wall-tile'),im=el('img');im.src='/work/'+n+'.jpg';im.alt='';im.loading='lazy';im.draggable=false;t.dataset.name=n;t.append(im);col.append(t);
      }
      wall.append(col);cols.push(col);
    }
    wall.addEventListener('click',function(e){var t=e.target.closest('.wall-tile');if(t)document.dispatchEvent(new CustomEvent('clip',{detail:t.dataset.name}))});
    wall.addEventListener('pointerover',function(e){
      var t=e.target.closest('.wall-tile');if(e.pointerType!=='mouse'||still||!t||$('video',t))return;
      $$('video.hover',wall).forEach(function(v){v.remove()});var v=film(t.dataset.name);v.className='hover';t.append(v);play(v);
    });
    if(still)return;
    // a few clips near the middle are always playing
    [[2,1],[3,2],[4,0],[3,5],[2,5],[4,4]].forEach(function(p){var t=cols[p[0]].children[p[1]],v=film(t.dataset.name);t.append(v);watch.observe(v)});
    var on=false,time=0,prev=0,mx=0,my=0,tx=0,ty=0;
    sec.addEventListener('pointermove',function(e){if(e.pointerType==='mouse'){tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5}});
    function tick(now){
      if(!on)return;var dt=clamp((now-prev)/1000,0,.05);prev=now;time+=dt;mx+=(tx-mx)*dt*4;my+=(ty-my)*dt*4;
      var y=sec.getBoundingClientRect().top;
      wall.style.setProperty('--mx',mx.toFixed(3));wall.style.setProperty('--my',my.toFixed(3));
      cols.forEach(function(c,i){var h=c.scrollHeight/3,d=(time*(16+i%3*5)-y*.42)%h;d=(d+h)%h;c.style.transform='translate3d(0,'+(i%2?d-h:-d).toFixed(1)+'px,0)'});
      requestAnimationFrame(tick);
    }
    new IntersectionObserver(function(es){var v=es[es.length-1].isIntersecting;if(v&&!on){on=true;prev=performance.now();requestAnimationFrame(tick)}else if(!v)on=false}).observe(sec);
  })();

  // ---- Rates: build a package. It only uses the starting prices shown on the cards above. ----
  (function(){
    var box=$('#builder');if(!box)return;
    var ONE=150,MONTH=650,MONTH_VIDEOS=4;
    var range=$('#b-count'),out=$('#b-number'),price=$('#b-price'),unit=$('#b-unit'),lines=$('#b-lines'),note=$('#b-note'),fan=$('#b-fan');
    var clips=['jsoop','makeup-1','kbeauty-3-step','skincare-7','ai-visuals','makeup-3','devices','skincare-6'];
    clips.forEach(function(n){var im=el('img');im.src='/work/'+n+'.jpg';im.alt='';im.loading='lazy';fan.append(im)});
    var shown=0,raf=0;
    function money(n){
      cancelAnimationFrame(raf);var from=shown,t0=performance.now();
      if(still||!from){shown=n;price.textContent='$'+n.toLocaleString('en-US');return}
      (function f(t){var k=clamp((t-t0)/380,0,1);k=1-Math.pow(1-k,3);shown=Math.round(from+(n-from)*k);price.textContent='$'+shown.toLocaleString('en-US');if(k<1)raf=requestAnimationFrame(f)})(t0);
    }
    function picked(id){return $$(id+' [aria-pressed="true"]').map(function(b){return b.textContent})}
    function state(){
      var n=+range.value,monthly=$('#b-monthly').checked;
      return {n:n,monthly:monthly,total:monthly?MONTH:n*ONE,more:monthly&&n>MONTH_VIDEOS,styles:picked('#b-styles'),extras:picked('#b-extras')};
    }
    function videos(s){return s.n+(s.n===1?' video':' videos')+(s.monthly?' a month':'')}
    function draw(){
      var s=state();
      out.textContent=s.n;range.style.setProperty('--fill',(s.n-1)/7*100+'%');range.setAttribute('aria-valuetext',videos(s));
      money(s.total);unit.textContent=s.monthly?'USD per month':'USD';
      $$('img',fan).forEach(function(im,i){im.classList.toggle('on',i<s.n);im.style.setProperty('--i',i-(s.n-1)/2)});
      fan.style.setProperty('--n',s.n);
      lines.textContent='';
      var add=function(a,b){var li=el('li');li.append(el('span','',a),el('b','',b));lines.append(li)};
      add(videos(s),s.monthly?(s.more?'from $650, quoted':'from $650'):s.n+' \u00d7 $150');
      if(s.styles.length)add('Style',s.styles.join(', '));
      s.extras.forEach(function(x){add(x,'quoted')});
      note.textContent=s.more?'The $650 example covers 4 standard videos a month. I\u2019ll quote the extra ones.':
        !s.monthly&&s.n>2?'Campaign bundles start at $400. I\u2019ll confirm the best fit in your quote.':
        s.extras.length?'Extras are quoted separately, based on scope and usage.':'A starting estimate, not a final quote.';
    }
    $$('.b-pills button').forEach(function(b){b.setAttribute('aria-pressed','false');b.addEventListener('click',function(){b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true');draw()})});
    range.addEventListener('input',draw);
    $$('[name="b-mode"]').forEach(function(r){r.addEventListener('change',function(){if(r.id==='b-monthly'&&+range.value<MONTH_VIDEOS)range.value=MONTH_VIDEOS;draw()})});
    $('#b-send').addEventListener('click',function(){
      var s=state(),t=["Hi Mariana, I built this package on your site:",'- '+videos(s)];
      if(s.styles.length)t.push('- Style: '+s.styles.join(', '));
      if(s.extras.length)t.push('- Extras to quote: '+s.extras.join(', '));
      t.push('- Starting estimate: $'+s.total.toLocaleString('en-US')+' USD'+(s.monthly?' per month':'')+(s.extras.length||s.more?', plus the quoted items':''));
      compose(t.join('\n')+'\n\nAbout our product: ');
    });
    draw();
  })();
})();
