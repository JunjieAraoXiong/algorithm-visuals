let live=false, paused=false, debugTarget=null
const stepModes=['continue','over','into','out']

function startTimer(){
  clearTimeout(delay)
  delay=setTimeout(()=>cancelRun('Run stopped after 12 seconds.'),12000)
}
function pauseAt(frame){
  clearTimeout(delay)
  paused=true
  showRule=false
  // Keep a short history of stops. Full execution frames arrive on completion.
  const {stdout,results,truncated,...point}=frame
  const frames=frameList().slice(-79)
  frames.push(point)
  result={frames,stdout,results,truncated,error:null}
  idx=frames.length-1
  call=point.call
  setStatus((bps.includes(point.line)?'Hit breakpoint':'Paused')+' at line '+point.line,'pass')
  render()
}
function resume(mode){
  if(!paused||!engine.resume({mode,lines:editor.getBreakpoints()}))return
  paused=false
  setStatus('Running…')
  startTimer()
  renderControls()
}
function debugControls(){
  const replay=!live&&!!result?.frames.length
  $('playback').hidden=!replay
  $('debugBar').hidden=replay
  $('debugActions').hidden=!live
  $('stackTab').hidden=!live
  for(const id of stepModes)$(id).disabled=!paused
  $('debug').disabled=!engine.canDebug
  const label=$('pauseLabel')
  label.textContent=paused?current().method+'()  L'+current().line:
    live?'Debugging…':busy?'Running…':engine.canDebug?'Breakpoints':'This browser supports only Run and replay.'
  const points=$('points')
  points.replaceChildren()
  if(!bps.length){
    if(engine.canDebug)points.append(create('small','',paused?'Continue to finish the run.':'Click a line number or press F9.'))
  }else{
    for(const n of [...bps].sort((a,b)=>a-b)){
      const button=action('L'+n,()=>editor.gotoLine(n),'flat')
      button.title='Go to line '+n
      points.append(button)
    }
  }
}
function showStack(){
  const root=$('stack')
  root.replaceChildren()
  const f=current()
  if(!f?.stack)return
  f.stack.slice().reverse().forEach(({method,line,locals},i)=>{
    const row=create('div','stackRow')
    const at=action(method+'()  L'+line,()=>editor.gotoLine(line),i?'':'activeFrame')
    at.title='Go to line '+line
    row.append(at)
    for(const [name,val] of Object.entries(locals))row.append(create('code','',name+' = '+val.text))
    root.append(row)
  })
  if(f.stackOmitted)root.append(create('small','',f.stackOmitted+' outer '+(f.stackOmitted===1?'call':'calls')+' hidden.'))
}
for(const id of stepModes)$(id).onclick=()=>resume(id)
$('debug').onclick=()=>execute(false,false,true)
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return
  const key=(e.shiftKey?'Shift+':'')+e.key
  if(key==='F5'&&!busy&&engine.canDebug){
    e.preventDefault()
    execute(false,false,true)
  }else if(live){
    const command={'F5':'continue','F10':'over','F11':'into','Shift+F11':'out'}[key]
    if(command){e.preventDefault();resume(command)}
    if(key==='Shift+F5'){e.preventDefault();cancelRun('Debugging stopped.')}
  }
},true)

// Static checks run independently of Python. Navigation never runs the code.
function showDiagnostics(issues){
  const count=issues.length
  const hasErrors=issues.some(issue=>issue.severity==='error')
  $('issueCount').textContent=count||''
  $('issueCount').className=hasErrors?'error':''
  $('lint').textContent=count?count+(count===1?' issue':' issues'):'Ruff'
  $('lint').classList.toggle('problem',!!count)
  const root=$('problems')
  root.replaceChildren()
  if(!count){
    root.append(create('p','muted','No issues reported. Ruff checks syntax and common mistakes as you type.'))
    return
  }
  const explanations={
    'invalid-syntax':'Check this line and the one above it.',
    F821:'Check the spelling and scope.',
    F823:'Check the order of assignments.',
    F706:'Use return inside a function.',
    F701:'Use break inside a loop.',
    F702:'Use continue inside a loop.'
  }
  for(const {line,column,code,severity,message} of issues){
    const entry=action('',()=>{editor.gotoLine(line,column);$('editArea').scrollIntoView({block:'nearest'})},'issue')
    const detail=Object.hasOwn(explanations,code)?explanations[code]+'  '+message:message
    entry.append(create('code','','L'+line+' C'+column),create('code',severity==='error'?'error':'accent',code),create('span','',detail))
    root.append(entry)
  }
}
$('lint').onclick=()=>{
  switchTab('problems')
  $('problems').scrollIntoView({block:'nearest'})
}

// Imported files have a distinct storage key and their own undo history.
function savedList(key){
  try{
    const items=JSON.parse(storage.read(key,'[]'))
    return Array.isArray(items)?items:[]
  }catch{return []}
}
const imports=savedList('imports').filter(item=>/^file-[a-z0-9-]+$/.test(item?.key)&&typeof item.name==='string')
function refreshDrafts(){
  const select=$('drafts')
  select.hidden=!imports.length
  $('mine').hidden=!!imports.length
  const active=mode==='demo'?'':mode
  select.replaceChildren(new Option('My code','mine'))
  if(!active){
    const choose=new Option('Switch draft','')
    choose.disabled=true
    select.prepend(choose)
  }
  for(const file of imports)select.append(new Option(file.name,file.key))
  select.value=active
  select.title=select.selectedOptions[0]?.text||'Drafts'
  select.classList.toggle('selected',!!active)
}
$('drafts').onchange=()=>changeMode($('drafts').value)
$('import').onclick=()=>$('localFile').click()
$('localFile').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file||busy)return
  if(!/\.py$/i.test(file.name)||file.size>240000)return setStatus('Choose a .py file with up to 60,000 characters.','error')
  let source
  try{source=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())}
  catch{return setStatus('Couldn’t read the file. Choose a UTF-8 Python file.','error')}
  if(busy)return
  if(source.length>60000||source.includes('\0'))return setStatus('Use plain Python text with up to 60,000 characters.','error')
  const key='file-'+crypto.randomUUID()
  let name=file.name,copy=1
  while(imports.some(item=>item.name===name))name=file.name.replace(/\.py$/i,' ('+(++copy)+').py')
  const next={key,name}
  if(!storage.write(key,source)||!storage.write('imports',JSON.stringify([...imports,next]))){
    setStatus('Import failed. Local storage is unavailable.','error')
    return
  }
  imports.push(next)
  changeMode(key)
  setStatus('Copy imported. Code hasn’t run.')
  $('results').replaceChildren(create('p','muted',/^\s*class\s+MovingAverage\b/m.test(source)
    ?'Opened '+name+'. Edits affect only this copy.'
    :'Ruff can check '+name+'. The tests require a MovingAverage class.'))
}
