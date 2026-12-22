// Scroll to sections without showing #name in the address bar
(function(){
function go(id){var e=id&&document.getElementById(id);if(e)e.scrollIntoView({behavior:'smooth'});return e}
function clean(){history.replaceState(history.state,'',location.pathname+location.search)}
document.addEventListener('click',function(ev){
  var a=ev.target.closest('a[href]');
  if(!a||ev.defaultPrevented||ev.button||ev.ctrlKey||ev.metaKey||ev.shiftKey||a.target)return;
  var u=new URL(a.href,location.href);
  if(u.origin!==location.origin||u.pathname!==location.pathname||!u.hash)return;
  if(u.hash==='#top'){ev.preventDefault();scrollTo({top:0,behavior:'smooth'});clean()}
  else if(go(u.hash.slice(1))){ev.preventDefault();clean()}
});
addEventListener('load',function(){if(location.hash&&go(location.hash.slice(1)))clean()});
})();
