
(function(){
  var btns=document.querySelectorAll('.work-filters button');
  var cards=document.querySelectorAll('.work-card');
  btns.forEach(function(b){b.addEventListener('click',function(){
    var f=b.dataset.f;
    btns.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
    cards.forEach(function(c){c.hidden=!(f==='all'||c.dataset.c===f)});
  })});
  // Media falls back video -> cover -> CSS art; videos load and play only while on screen.
  document.querySelectorAll('.work-card .poster').forEach(function(img){
    function drop(){img.remove()}
    if(img.complete&&!img.naturalWidth)drop();else img.addEventListener('error',drop);
  });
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
  var copy=document.getElementById('copy'),toast=document.getElementById('toast'),addr=document.getElementById('addr');
  function selectAddr(){var r=document.createRange();r.selectNodeContents(addr);var s=window.getSelection();s.removeAllRanges();s.addRange(r)}
  copy.addEventListener('click',function(){
    var t=addr.textContent.trim();
    try{navigator.clipboard.writeText(t).then(function(){toast.textContent='Email copied'},function(){selectAddr();toast.textContent='Selected. Press Ctrl/Cmd+C to copy'})}
    catch(e){selectAddr();toast.textContent='Selected. Press Ctrl/Cmd+C to copy'}
  });
})();
