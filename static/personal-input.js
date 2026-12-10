// Cancel stale input at every browser interruption; never start motion on right-click.
export function installInputSafety({window:win,document:doc,canvas,joystick,getPlayer,clearJoystick,releaseJoystick,stopRoute}) {
  const stop = () => {
    stopRoute();
    const player=getPlayer();
    player?.autoWalk?.cancel?.();
    player?.clear();
    clearJoystick();
  };
  const context = event => { event.preventDefault(); stop(); };
  canvas.addEventListener('contextmenu',context);
  canvas.addEventListener('pointerdown',event=>{if(event.pointerType==='mouse' && event.button!==0){event.preventDefault();event.stopImmediatePropagation();stop();}},true);
  joystick?.addEventListener('contextmenu',context);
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
  win.addEventListener('keydown',event=>{if(event.code==='Escape')stop();},true);
  return {stop};
}
