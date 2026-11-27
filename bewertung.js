/* Bewertung der Objektseiten.
   Es wird nichts gesendet, solange niemand tippt. Pro Browser und Seite eine Stimme. */
(function(){
  var NS='ksochemie-vitrinen';
  var HIT='https://abacus.jasoncameron.dev/hit/'+NS+'/';
  var THUMB='<path d="M2 10h4.2v11H2z"/><path d="M8.2 21V10l5-7.2a2 2 0 0 1 3.2 2.1L15.2 9h5.1a2 2 0 0 1 2 2.5l-1.7 7.1a2 2 0 0 1-2 1.4H8.2z"/>';
  var OPT=[['gut','gut',0],['mittel','naja',-90],['schlecht','nicht wirklich',180]];

  var boxen=[].slice.call(document.querySelectorAll('.bw[data-slug]'));
  if(!boxen.length) return;
  var slug=boxen[0].dataset.slug, mem='bw_'+slug;

  function danke(){
    boxen.forEach(function(b){ b.innerHTML='<p class="bw-dank">Danke für die Rückmeldung.</p>'; });
  }
  function knoepfe(box){
    var h='<p class="bw-frage">Wie gefällt Dir der Artikel?</p><div class="bw-reihe">';
    OPT.forEach(function(o){
      h+='<button type="button" class="bw-btn" data-wahl="'+o[0]+'">'+
         '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false"'+
         ' style="transform:rotate('+o[2]+'deg)">'+THUMB+'</svg>'+
         '<span class="bw-lab">'+o[1]+'</span></button>';
    });
    box.innerHTML=h+'</div>';
  }

  var schon=null;
  try{ schon=localStorage.getItem(mem); }catch(e){}
  if(schon){ danke(); return; }

  boxen.forEach(function(box){
    knoepfe(box);
    box.addEventListener('click',function(ev){
      var b=ev.target.closest('.bw-btn'); if(!b) return;
      var wahl=b.dataset.wahl;
      try{ localStorage.setItem(mem,wahl); }catch(e){}
      try{ fetch(HIT+slug+'-'+wahl,{mode:'cors',cache:'no-store'}).catch(function(){}); }catch(e){}
      danke();
    });
  });
})();
