
(function(){
  var btns=document.querySelectorAll('.work-filters button');
  var cards=document.querySelectorAll('.work-card');
  btns.forEach(function(b){b.addEventListener('click',function(){
    var f=b.dataset.f,brands=(b.dataset.brand||'').split(',');
    btns.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
    cards.forEach(function(c){c.hidden=!(f==='all'||c.dataset.c===f||brands.indexOf(c.querySelector('.brand').textContent)>-1)});
  })});
  // Previews: Instagram embed (or cover file), covered by a local video once it plays. Both load only near the screen.
  document.querySelectorAll('.work-card .poster').forEach(function(img){
    function drop(){img.remove()}
    if(img.complete&&!img.naturalWidth)drop();else img.addEventListener('error',drop);
  });
  var screens=document.querySelectorAll('.work-card .screen[data-embed]');
  function fit(s){
    var w=s.clientWidth,h=s.clientHeight;if(!w)return;
    var k=Math.max(w*1.42222/400,h/500);
    s.style.setProperty('--k',k.toFixed(4));s.style.setProperty('--x',((w-400*k)/2).toFixed(1)+'px');
  }
  function embed(s){
    if(s.querySelector('.embed'))return;
    var f=document.createElement('iframe');
    f.className='embed';f.src=s.dataset.embed;f.title='';f.tabIndex=-1;f.loading='lazy';
    f.setAttribute('scrolling','no');f.setAttribute('aria-hidden','true');
    fit(s);s.insertBefore(f,s.firstChild);
  }
  if('ResizeObserver' in window){var ro=new ResizeObserver(function(es){es.forEach(function(e){fit(e.target)})});screens.forEach(function(s){ro.observe(s)})}
  if('IntersectionObserver' in window){
    var near=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){near.unobserve(e.target);embed(e.target)}})},{rootMargin:'400px 0px'});
    screens.forEach(function(s){near.observe(s)});
  }else screens.forEach(embed);
  var still=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if('IntersectionObserver' in window&&!still){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      var v=e.target;
      if(e.isIntersecting){
        if(!v.getAttribute('src')){v.muted=true;v.src=v.dataset.src}
        var p=v.play();if(p)p.catch(function(){});
      }else if(!v.paused)v.pause();
    })},{rootMargin:'100px 0px',threshold:.25});
    document.querySelectorAll('.work-card .clip').forEach(function(v){
      v.addEventListener('playing',function(){v.classList.add('on')});
      v.addEventListener('error',function(){io.unobserve(v);v.remove()});
      io.observe(v);
    });
  }
  // Contact form: FormSubmit emails Mariana and sends the sender an automatic reply.
  var form=document.getElementById('contact-form'),fstatus=document.getElementById('form-status');
  if(form)form.addEventListener('submit',function(e){
    e.preventDefault();
    if(!form.checkValidity()){form.reportValidity();fstatus.textContent='Please add your name, a valid email and a message.';return}
    if(form.elements._honey.value)return;
    var d=new FormData(form),btn=form.querySelector('button[type="submit"]');
    var body={name:d.get('name'),email:d.get('email'),brand:d.get('brand')||'-',message:d.get('message'),
      _subject:'UGC collaboration: '+d.get('name'),_template:'table',_captcha:'false',
      _autoresponse:"Hi! Thanks for reaching out. I've received your message and will get back to you soon. - Mariana Lozano"};
    btn.disabled=true;fstatus.textContent='Sending...';
    fetch('https://formsubmit.co/ajax/6fd78b5ba4efc47513975304d034e7c6',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body)})
      .then(function(r){return r.json().then(function(j){if(!r.ok||String(j.success)!=='true')throw j})})
      .then(function(){form.reset();form.dispatchEvent(new Event('sent'));fstatus.textContent='Thanks! Your message was sent. Check your inbox for a confirmation.'})
      // If the service is down or not yet activated, hand the message to the visitor's email app so it isn't lost.
      .catch(function(err){
        if(window.console)console.warn('Contact form not delivered:',(err&&err.message)||err);
        openMail(fstatus,"The form couldn't send right now, so I've opened your email app with your message. Just press send.",body._subject,body.message+'\n\n'+body.name+(body.brand!=='-'?' · '+body.brand:'')+'\n'+body.email);
      })
      .then(function(){btn.disabled=false});
  });
  // Email links: mailto only works with a desktop mail app, so also offer Gmail/Outlook web drafts.
  var TO='marilozanoron@gmail.com';
  function openMail(el,lead,su,bd){
    var q=encodeURIComponent;bd=bd||'';
    window.location.href='mailto:'+TO+'?subject='+q(su)+(bd?'&body='+q(bd):'');
    el.textContent=lead+' Nothing opened? Write from ';
    [['Gmail','https://mail.google.com/mail/?view=cm&fs=1&to='+TO+'&su='+q(su)+'&body='+q(bd)],
     ['Outlook','https://outlook.live.com/mail/0/deeplink/compose?to='+TO+'&subject='+q(su)+'&body='+q(bd)]].forEach(function(l,i){
      var a=document.createElement('a');a.href=l[1];a.target='_blank';a.rel='noopener';a.textContent=l[0];
      if(i)el.append(' or ');el.append(a);
    });
    el.append('.');
  }
  var mailto=document.getElementById('mailto');
  if(mailto)mailto.addEventListener('click',function(e){e.preventDefault();openMail(toast,'Opening your email app...','UGC collaboration')});
  // Rate buttons start the contact form message with the chosen collaboration type.
  document.querySelectorAll('[data-topic]').forEach(function(a){a.addEventListener('click',function(){
    var m=document.getElementById('cf-message');if(m&&!m.value)m.value="Hi Mariana, I'm interested in "+a.dataset.topic+'. ';
  })});
  var copy=document.getElementById('copy'),toast=document.getElementById('toast'),addr=document.getElementById('addr');
  function selectAddr(){var r=document.createRange();r.selectNodeContents(addr);var s=window.getSelection();s.removeAllRanges();s.addRange(r)}
  copy.addEventListener('click',function(){
    var t=addr.textContent.trim();
    try{navigator.clipboard.writeText(t).then(function(){toast.textContent='Email copied'},function(){selectAddr();toast.textContent='Selected. Press Ctrl/Cmd+C to copy'})}
    catch(e){selectAddr();toast.textContent='Selected. Press Ctrl/Cmd+C to copy'}
  });
})();
