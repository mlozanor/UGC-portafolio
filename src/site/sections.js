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
      if(!on)return;var dt=Math.min(.04,(now-prev)/1000);prev=now;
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

  // ---- Work: cards glide when filtered, and clips open full screen ----
  (function(){
    var cards=$$('.work-card'),bar=$('.work-filters');
    $$('button',bar).forEach(function(b){
      var brands=(b.dataset.brand||'').split(','),f=b.dataset.f;
      b.append(el('small','',cards.filter(function(c){return f==='all'||c.dataset.c===f||brands.indexOf($('.brand',c).textContent)>-1}).length));
    });
    if(!still&&cards[0]&&cards[0].animate)bar.addEventListener('click',function(e){
      if(!e.target.closest('button'))return;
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

  // ---- Services: cards turn over; the clip on the front plays while the card is on screen ----
  (function(){
    var svcs=$$('.svc');
    svcs.forEach(function(s){
      var inner=el('div','svc-in'),front=el('div','svc-front'),rear=el('div','svc-back'),title=$('h3',s),name=title.textContent,clip=s.dataset.clip;
      if(clip){
        var im=el('img'),v=el('video');im.src='/work/'+clip+'.jpg';im.alt='';im.loading='lazy';
        v.dataset.src='/work/'+clip+'.mp4';v.muted=v.loop=v.playsInline=true;v.preload='none';v.setAttribute('aria-hidden','true');front.append(im,v);
      }else s.classList.add('plain');
      var ask=button('svc-ask','Ask me about this'),b=button('svc-turn','+','About '+name);b.setAttribute('aria-expanded','false');
      ask.addEventListener('click',function(e){e.stopPropagation();compose("Hi Mariana, I'm interested in: "+name+'. ')});
      front.append($('.ic',s),title);rear.append($('p',s),ask);inner.append(front,rear);s.append(inner,b);
      s.addEventListener('click',function(){
        var on=!s.classList.contains('turned');
        svcs.forEach(function(x){if(x!==s&&x.classList.contains('turned')){x.classList.remove('turned');$('.svc-turn',x).setAttribute('aria-expanded','false')}});
        s.classList.toggle('turned',on);b.setAttribute('aria-expanded',on?'true':'false');
      });
    });
    if(still)return;
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      var v=e.target;
      if(e.isIntersecting){if(!v.getAttribute('src')){v.muted=true;v.src=v.dataset.src}var p=v.play();if(p)p.catch(function(){})}else if(!v.paused)v.pause();
    })},{threshold:.3});
    $$('.svc video').forEach(function(v){v.addEventListener('playing',function(){v.classList.add('on')});io.observe(v)});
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
