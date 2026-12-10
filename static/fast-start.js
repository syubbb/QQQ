// Static asset caching accelerates repeat visits without caching live schedules.
if('serviceWorker' in navigator){
 navigator.serviceWorker.register(new URL('../asset-cache.js',import.meta.url),{scope:new URL('../',import.meta.url).pathname,updateViaCache:'none'}).then(async()=>{
  const registration=await navigator.serviceWorker.ready;
  document.documentElement.dataset.staticCache='ready';
  const warm=()=>registration.active?.postMessage({type:'WARM_STATIC',urls:performance.getEntriesByType('resource').map(r=>r.name).filter(name=>name.startsWith(new URL('./',import.meta.url).href))});
  if(document.readyState==='complete')warm();else window.addEventListener('load',warm,{once:true});
 }).catch(error=>console.warn('Static asset cache unavailable',error));
}
