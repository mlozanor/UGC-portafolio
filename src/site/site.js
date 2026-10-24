
(function(){
  var btns=document.querySelectorAll('.work-filters button');
  var cards=document.querySelectorAll('.work-card');
  btns.forEach(function(b){b.addEventListener('click',function(){
    var f=b.dataset.f;
    btns.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
    cards.forEach(function(c){c.hidden=!(f==='all'||c.dataset.c===f)});
  })});
  var copy=document.getElementById('copy'),toast=document.getElementById('toast'),addr=document.getElementById('addr');
  function selectAddr(){var r=document.createRange();r.selectNodeContents(addr);var s=window.getSelection();s.removeAllRanges();s.addRange(r)}
  copy.addEventListener('click',function(){
    var t=addr.textContent.trim();
    try{navigator.clipboard.writeText(t).then(function(){toast.textContent='Email copied'},function(){selectAddr();toast.textContent='Selected. Press Ctrl/Cmd+C to copy'})}
    catch(e){selectAddr();toast.textContent='Selected. Press Ctrl/Cmd+C to copy'}
  });
})();
