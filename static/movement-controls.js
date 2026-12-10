// Cancel stale input at every browser interruption; never start motion on right-click.
export function installInputSafety({window:win,document:doc,canvas,joystick,getPlayer,clearJoystick,releaseJoystick,stopRoute}) {
  const stop = () => {
    stopRoute();
    const player=getPlayer();
    player?.autoWalk?.cancel?.();
    player?.clear();
    clearJoystick();
  };
  const context = event => { event.preventDefault(); };
  doc.addEventListener('contextmenu',context,true);
  canvas.addEventListener('pointerdown',event=>{if(event.pointerType==='mouse' && event.button===2){event.preventDefault();stopRoute();getPlayer()?.autoWalk?.cancel?.();}else if(event.pointerType==='mouse' && event.button!==0){event.preventDefault();event.stopImmediatePropagation();}},true);
  joystick?.addEventListener('pointerdown',()=>{stopRoute();getPlayer()?.autoWalk?.cancel?.();},true);
  joystick?.addEventListener('lostpointercapture',stop);
  doc.addEventListener('focusin',event=>{if(event.target?.closest?.('button,select,input,textarea,summary,dialog') && !event.target.closest('#autoEntryAction'))stop();});
  win.addEventListener('blur',stop);
  win.addEventListener('pagehide',stop);
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();});
  for(const name of ['pointerup','pointercancel']) win.addEventListener(name,event=>releaseJoystick(event.pointerId),true);
  win.addEventListener('touchend',event=>{if(event.touches.length===0)clearJoystick();},{passive:true});
  win.addEventListener('touchcancel',stop,{passive:true});
  doc.addEventListener('pointerdown',event=>{
    if(event.target?.closest?.('button,select,input,textarea,summary,dialog') && !event.target.closest('#autoEntryAction')) stop();
  },true);
  doc.addEventListener('keydown',event=>{if(event.target?.closest?.('button,summary,input,select,textarea,a,[contenteditable]') && ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','Space'].includes(event.code))event.stopPropagation();},true);
  win.addEventListener('keydown',event=>{
    if(event.code==='Escape')stop();
    else if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code) && !event.target?.closest?.('button,summary,input,select,textarea,a,[contenteditable]')) {stopRoute();getPlayer()?.autoWalk?.cancel?.();}
  },true);
  return {stop};
}
