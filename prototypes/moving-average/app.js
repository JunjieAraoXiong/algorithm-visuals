(() => {
'use strict';
const $ = id => document.getElementById(id)
const create = (tag, name='', text) => {
  const element = document.createElement(tag)
  if (name) element.className = name
  if (text != null) element.textContent = text
  return element
}
function action(label, fn, cls='') {
  const button = create('button',cls,label)
  button.type = 'button'
  button.onclick = fn
  return button
}
const storage = {
  read(key, fallback) {
    try { return localStorage.getItem('practice346.v1.'+key) ?? fallback } catch { return fallback }
  },
  write(key, value) {
    try { localStorage.setItem('practice346.v1.'+key,value);return true } catch { return false }
  }
}
const original = {size:3, values:[1,10,3,5]}
const starter = [
  'class MovingAverage:',
  '    def __init__(self, size: int):',
  '        pass',
  '',
  '    def next(self, val: int) -> float:',
  '        pass',
  ''
].join('\n')
const demoSource = [
  '# Incomplete demo for inspecting a run.',
  'class MovingAverage:',
  '    def __init__(self, size: int):',
  '        self.last = None',
  '',
  '    def next(self, val: int) -> float:',
  '        self.last = val',
  '        echo = self.last',
  '        print(echo)',
  '        return echo',
  ''
].join('\n')
let data = original
let mode = 'mine', tab = 'results', idx = 0, call = 1, result = null, lines = [], watch = ''
let tipOpen = false, showRule = false, job = 0, busy = false, engine, delay, expired = false
let dirty = false, bps = [], lastStatus = '', checkState = null, lastResult = null, prior = null
let fontSize = 0, editor
const editors = {}
const current = () => result?.frames[idx]
const frameList = () => result?.frames || []
const callLabel = n => n===0 ? 'MovingAverage('+data.size+')' : 'next('+data.values[n-1]+')'
const format = v => typeof v==='number' ? String(Number(v.toFixed(8))) : String(v)
const same = (v,w) => JSON.stringify(v)===JSON.stringify(w)
const limited = (s,n=88) => s.length>n ? s.slice(0,n-1)+'…' : s
function expectedBatch(input) {
  const cumulative = [0]
  for(const x of input.values) cumulative.push(cumulative[cumulative.length-1]+x)
  return input.values.map((_,i)=>{
    const first=Math.max(0,i+1-input.size)
    return (cumulative[i+1]-cumulative[first])/(i+1-first)
  })
}
function compare(run,input) {
  const want=expectedBatch(input)
  const first=want.findIndex((v,i)=>typeof run.results[i]!=='number'||!Number.isFinite(run.results[i])||Math.abs(v-run.results[i])>1e-5)
  return {want,first:first<0?null:first+1}
}
const checks = [
  {size:1,values:[-9,0,7,7]},
  {size:6,values:[4,15,-2]},
  {size:2,values:[100000,-100000,-100000,3,0,17]},
  {size:3,values:[8,8,8,-1,0,5,33,22,-5]},
  {size:7,values:Array.from({length:55},(_,i)=>((i*31+5)%47)-23)},
  {size:1000,values:[-5,1,650,100000,-100000]}
]
function setStatus(msg,cls='') {
  lastStatus=msg
  $('status').textContent=msg;$('status').className=cls
}
function setSaved(ok=true) {
  $('saved').textContent=!ok?'Download to save':mode==='demo'?'Demo draft':mode==='mine'?'Draft saved':'Copy saved'
}
function initializeEngine(warm=false){
  const instance=window.createPythonEngine(pythonAdapter)
  engine=instance
  if(!warm)$('engine').textContent='Loading Python 3.12…'
  instance.ready.then(()=>{
    if(engine===instance)$('engine').textContent='Python 3.12 (local)'
  },()=>{
    if(engine===instance)$('engine').textContent='Python failed to load. Try again.'
  })
}
function setBusy(flag) {
  busy=flag
  $('stop').hidden=!busy
  for(const id of ['run','check','debug'])$(id).hidden=busy
  for(const id of ['mine','demo','custom','preset','import','drafts'])$(id).disabled=busy
  if(!busy){live=false;paused=false}
}
function clearReplay() {
  if(tab==='stack')tab='results'
  debugTarget=null
  result=null;idx=0;tipOpen=false;showRule=false;watch='';prior=null;checkState=null
  lines=[];call=Math.min(1,data.values.length)
}
function cancelRun(msg,edited=false) {
  if(!busy)return
  job++;clearTimeout(delay)
  engine.stop();setBusy(false)
  clearReplay();if(!edited)editor.highlight(null)
  setStatus(msg,'error');render();initializeEngine()
}
async function execute(check=false,trial=false,debug=false,targetReport=null){
  if(busy)return
  const src=editor.getValue()
  if(src.length>60000){setStatus('Limit your code to 60,000 characters.','error');return}
  clearReplay();editor.highlight(null);dirty=false;tab='results'
  live=debug&&engine.canDebug
  if(live)debugTarget=targetReport
  if(check)testReports.clear()
  lines=src.split('\n')
  setBusy(true)
  const token=++job, running=engine
  setStatus(check?'Testing…':live?'Starting debugger…':'Running…')
  render()
  startTimer()
  try{
    const run=live
      ?await running.debug(src,data.size,data.values,frame=>{if(job===token)pauseAt(frame)},debugTarget?.target??0)
      :await running.run(src,data.size,data.values,true)
    if(job!==token)return
    if(!run||!Array.isArray(run.frames)||!Array.isArray(run.results))throw Error('Python returned no trace.')
    const verification=check?await testSuite(token,running,src,run):null
    if(job!==token)return
    result=run;checkState=verification;showRule=false
    if(live){tab='results';tipOpen=false;debugTarget=null}
    const inputKey=JSON.stringify(data)
    if(lastResult?.mode===mode&&lastResult.inputKey===inputKey&&lastResult.src!==src)prior=lastResult
    if(!run.error)lastResult={mode,inputKey,src,results:run.results}
    const list=run.frames
    const bpIndex=list.findIndex(f=>bps.includes(f.line))
    idx=Math.max(0,list.length-1)
    if(!run.error){
      const target=verification?.first || (trial&&!live?Math.min(2,data.values.length):null)
      if(target!==null){
        const i=list.findLastIndex(f=>f.call===target)
        if(i!==-1)idx=i
      }else if(!live&&bpIndex!==-1)idx=bpIndex
    }
    call=current()?.call??0
    if(run.error)setStatus(run.error.type+(run.error.line?' on line '+run.error.line:''),'error')
    else if(!check)setStatus(live?'Debugging finished. Replay ready.':trial?'Demo finished. Results unchecked.':'Run finished. Results unchecked.')
    else if(verification.first)setStatus('Mismatch on call '+verification.first,'error')
    else if(verification.extra)setStatus('Some tests failed','error')
    else setStatus('All local tests passed','pass')
  }catch(err){
    if(job!==token)return
    clearReplay()
    setStatus('Run failed. '+limited(String(err?.message||err),150),'error')
  }finally{
    if(job===token){
      clearTimeout(delay);setBusy(false);render()
      // Reload in the background. Imported modules cannot leak into a later run.
      running.stop();initializeEngine(true)
    }
  }
}
function changeMode(to,initial=false){
  if(busy||(!initial&&mode===to))return
  mode=to;tab='results';dirty=false
  clearReplay();testReports.clear()
  for(const key of ['mine','demo']){
    $(key).setAttribute('aria-pressed',String(key===mode))
  }
  for(const key of Object.keys(editors))$('code-'+key).hidden=key!==mode
  refreshDrafts()
  const source=storage.read(mode,mode==='mine'?starter:mode==='demo'?demoSource:'')
  if(!editors[mode]){
    const host=create('div');host.id='code-'+mode;$('editArea').append(host)
    const owner=mode
    editors[mode]=window.createPracticeEditor(host,{
      source,
      onChange(code){
        if(owner!==mode)return
        setSaved(storage.write(owner,code))
        testReports.clear()
        if(busy)cancelRun('The run stopped because the code changed.',true)
        if(!dirty||result||tipOpen||lastStatus){
          clearReplay();dirty=true;setStatus('');render()
        }
      },
      onDiagnostics(issues){if(owner===mode)showDiagnostics(issues)},
      onBreakpoints(points){
        if(owner!==mode)return
        bps=points
        renderControls()
      },
      onRun(){if(owner===mode)execute()}
    })
  }
  editor=editors[mode]
  editor.highlight(null)
  bps=editor.getBreakpoints()
  if(mode==='mine'&&source===starter)setSaved(storage.write(mode,source))
  else setSaved()
  showDiagnostics(editor.diagnostics())
  setStatus('');render()
  if(mode==='demo'&&editor.getValue()===demoSource)execute(false,true,true)
}
function resetInputs(input) {
  if(busy)return
  data=input;dirty=false;tab='results'
  editor.highlight(null);clearReplay();setStatus('');render()
}
function openInputs(input){
  for(const field of $('form').elements)field.removeAttribute('aria-invalid')
  $('size').value=input.size;$('values').value=input.values.join(', ');$('invalid').textContent=''
  $('caseName').value=''
}
$('custom').onclick=()=>{openInputs(data);$('inputs').showModal()}
$('example').onclick=()=>openInputs(original)
$('cancel').onclick=()=>$('inputs').close()
$('form').onsubmit=e=>{
  e.preventDefault()
  const size=Number($('size').value)
  let text=$('values').value.trim().replaceAll('\uFF0C',',')
  if(text.startsWith('[')&&text.endsWith(']'))text=text.slice(1,-1).trim()
  for(const field of $('form').elements)field.removeAttribute('aria-invalid')
  function fail(msg,field='values'){
    $('invalid').textContent=msg
    $(field).setAttribute('aria-invalid','true');$(field).focus()
  }
  if(!Number.isInteger(size)||size<1||size>1000)return fail('Enter a window size from 1 to 1,000 using whole numbers.','size')
  if(!text||text.length>160000||/(^,|,\s*,|,$)/.test(text))return fail('Enter integers separated by commas or spaces. Check for missing values.')
  const groups=text.split(/[\s,]+/)
  if(groups.length>10000)return fail('Enter up to 10,000 values.')
  if(groups.some(v=>!/^[-+]?\d+$/.test(v)||Math.abs(Number(v))>100000))return fail('Each value must be an integer from −100,000 to 100,000.')
  const input={size,values:groups.map(Number)}
  const name=$('caseName').value.trim()
  if(name&&!saveCase(name,input,msg=>fail(msg,'caseName')))return
  $('inputs').close();resetInputs(input)
}
function go(i) {
  if(busy||!Number.isInteger(i)||i<0||i>=frameList().length)return
  idx=i;call=current().call;showRule=false
  render()
}
function visit(n){
  if(busy)return
  if(!result){call=n;showRule=false;render();return}
  const i=frameList().findLastIndex(f=>f.call===n)
  if(i!==-1)go(i)
}
function focusCall(n) {
  const btn=$('calls').querySelector('[data-call="'+n+'"]')
  if(btn)btn.focus({preventScroll:true})
}
function visibleNumbers(total,active) {
  if(total<=13)return Array.from({length:total+1},(_,i)=>i)
  const start=Math.max(1,Math.min(active-4,total-8))
  return [0,...Array.from({length:9},(_,i)=>start+i),...(start+8<total?[total]:[])]
}
function renderCalls(){
  const parent=$('calls'),nums=visibleNumbers(data.values.length,call)
  const hasFocus=parent.contains(document.activeElement)
  const available=new Set(frameList().map(f=>f.call))
  parent.replaceChildren()
  const stream=create('div','plotScroll')
  const plot=create('div','plot')
  const samples=[]
  const low=Math.min(0,...data.values),high=Math.max(0,...data.values)
  const heightFor=value=>high===low?54:30+(high-value)/(high-low)*54
  const slots=nums.slice(1).reduce((n,v,i)=>n+1+(v-nums[i]>1),0)
  plot.style.setProperty('--slots',slots)
  if(data.values.some(v=>String(v).length>4)||data.values.length>99)plot.classList.add('wide')
  stream.append(plot)
  let previous=-1
  for(const n of nums){
    if(n-previous>1)plot.append(create('span','gap','…'))
    const skipped=n-previous>1
    previous=n
    const v=n===0?data.size:data.values[n-1], label=n?'Call '+n:'Size'
    const button=action('',()=>visit(n),'call')
    button.dataset.call=n;button.setAttribute('aria-label',label+' '+callLabel(n))
    button.setAttribute('aria-pressed',String(!result?.error?.setup&&n===call))
    button.disabled=busy||!!result&&!available.has(n)
    if(n&&tipOpen&&showRule&&n<=call&&n>call-data.size)button.classList.add('included')
    button.append(create('small','',label),create('b','',v))
    if(n===0){parent.append(button);continue}
    const y=heightFor(v)
    samples.push({x:(plot.childElementCount+0.5)*100/slots,y,n,v,skipped})
    button.style.setProperty('--point',y/100)
    button.append(create('span','marker'))
    plot.append(button)
  }
  drawStream(plot,samples,heightFor(0))
  parent.append(stream)
  const chosen=parent.querySelector('[aria-pressed="true"]')
  if(chosen&&plot.contains(chosen)){
    const p=stream.getBoundingClientRect(),b=chosen.getBoundingClientRect()
    if(b.right>p.right||b.left<p.left)stream.scrollLeft+=b.left-p.left-(p.width-b.width)/2
  }
  if(hasFocus)focusCall(call)
}
function drawStream(plot,samples,zero){
  const make=(name,attrs={})=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',name)
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value)
    return node
  }
  const svg=make('svg',{role:'img','aria-labelledby':'streamTitle streamDesc',
    viewBox:'0 0 100 100',preserveAspectRatio:'none'})
  const title=make('title',{id:'streamTitle'}),desc=make('desc',{id:'streamDesc'})
  title.textContent='Input values in call order'
  desc.textContent=samples.map(s=>'Call '+s.n+' receives '+s.v+(s.n===call?' (selected)':'')).join('. ')
  svg.append(title,desc)
  for(const y of [30,57,84]){
    svg.append(make('path',{d:'M0 '+y+'H100',class:'gridline'}))
  }
  // A gap in a long series must not draw a line across omitted calls.
  let run=[]
  function segment(){
    if(run.length<2)return
    const d='M'+run.map(s=>s.x+','+s.y).join(' L')
    svg.append(make('path',{class:'area',d:d+'V'+zero+'H'+run[0].x+'Z'}),
      make('path',{class:'series',d}))
  }
  for(const item of samples){
    if(item.skipped){segment();run=[]}
    run.push(item)
  }
  segment()
  plot.append(svg)
}
function identify(f) {
  if(!f)return 'Preview'
  if(f.kind==='pause')return 'Before line '+f.line
  if(f.kind==='error')return 'Stopped on error'
  if(f.kind==='enter')return 'Entering '+f.method
  if(f.kind==='return')return 'Returned '+limited(f.ret,25)
  return 'After line '+f.line
}
function renderControls(){
  const list=frameList()
  debugControls()
  syncCases()
  $('prev').disabled=!list.length||idx===0
  $('next').disabled=!list.length||idx===list.length-1
  $('home').disabled=$('prev').disabled
  $('end').disabled=$('next').disabled
  $('counter').textContent=busy?'Running':list.length?(idx+1)+' / '+list.length:result?.error?'Run failed':'Ready'
  $('slider').max=Math.max(0,list.length-1)
  $('slider').value=idx;$('slider').disabled=list.length<2
  $('jump').disabled=!list.some((f,i)=>i!==idx&&bps.includes(f.line))
  $('jump').textContent=bps.length?'Next breakpoint ('+bps.length+')':'Next breakpoint'
  $('ask').disabled=busy&&!paused
  $('ask').setAttribute('aria-expanded',String(tipOpen))
}
function bindValue(container,key,val,prev,domain,objects) {
  const change=!same(val,prev)
  const field=domain==='fields',name=field?'self.'+key:key
  const alias=val.id?objects.get(val.id):null
  if(val.id&&!alias)objects.set(val.id,name)
  const parts=alias?null:val.items
  const btn=action('',()=>{watch=domain+':'+key;switchTab('history');$('history').scrollIntoView({block:'nearest'})},'binding'+(change?' changed':'')+(parts?' sequence':''))
  btn.setAttribute('aria-label',name+' = '+val.text+'. View variable history')
  btn.append(create('span','name',name),create('span','','='))
  if(alias)btn.append(create('span','',alias+' (same object)'))
  else if(!parts)btn.append(create('span','',val.text))
  btn.append(create('small','',parts?val.type+' ['+val.length+']':val.type))
  if(change)btn.append(create('span','mark',prev?'Changed':'New'))
  if(current()?.references?.includes(name)){
    btn.classList.add('referenced')
    btn.title='The highlighted line references '+name+'. Click to view its history.'
    btn.append(create('span','refLabel','In use'))
  }
  if(parts){
    const cells=create('span','items')
    const indexed=['list','tuple','deque'].includes(val.type)
    if(!parts.length)cells.append(create('small','','Empty'))
    parts.forEach((piece,i)=>{
      const cell=create('span','node'+(change&&prev?.items?.[i]!==piece?' delta':''))
      if(indexed)cell.append(create('em','',i))
      cell.append(create('span','',piece));cells.append(cell)
    })
    if(parts.length<val.length)cells.append(create('small','',(val.length-parts.length)+' more'))
    btn.append(cells)
  }
  container.append(btn)
}
function previousLocals(f) {
  if(f.kind==='enter')return {}
  for(let i=idx-1;i>=0&&frameList()[i].call===f.call;i--){
    const candidate=frameList()[i]
    if(candidate.method===f.method)return candidate.locals
  }
  return {}
}
function changes(f) {
  const before={fields:frameList()[idx-1]?.fields||{},locals:previousLocals(f)}
  const delta=[]
  for(const type of ['fields','locals']){
    for(const key of new Set([...Object.keys(f[type]),...Object.keys(before[type])])){
      const old=Object.hasOwn(before[type],key)?before[type][key]:undefined
      const next=Object.hasOwn(f[type],key)?f[type][key]:undefined
      if(!same(old,next))delta.push({name:(type==='fields'?'self.':'')+key,old,next,type})
    }
  }
  return {before,delta}
}
function valuePath(frame) {
  if(frame.kind==='pause'||frame.kind==='error'||frame.kind==='enter')return null
  const name='((?:self\\.)?[a-zA-Z_]\\w*)'
  const assign=new RegExp('^'+name+'\\s*=\\s*'+name+'\\s*$')
  const ret=new RegExp('^return\\s+'+name+'\\s*$')
  const clean=f=>(lines[f.line-1]||'').split('#')[0].trim()
  const valueOf=(f,label)=>label.startsWith('self.')?f.fields[label.slice(5)]:f.locals[label]
  const end=ret.exec(clean(frame)),pair=assign.exec(clean(frame))
  if(!end&&!pair)return null
  let read=end?end[1]:pair[2]
  const last=end?frame.ret:valueOf(frame,pair[1])?.text
  if(last===undefined||last.length>16)return null
  const nodes=[{label:end?'return':pair[1],text:last,index:idx}]
  for(let i=idx-1;i>=0&&nodes.length<4;i--){
    const f=result.frames[i]
    if(f.call!==frame.call||f.method!==frame.method)break
    const v=valueOf(f,read)
    if(!v||v.text!==last||v.items)break
    const a=assign.exec(clean(f))
    if(a?.[1]===read){
      nodes.unshift({label:read,text:v.text,index:i});read=a[2]
    }else if(f.kind==='enter'||i===0||!same(v,valueOf(result.frames[i-1],read))){
      nodes.unshift({label:read,text:v.text,index:i});break
    }
  }
  if(nodes.length<2)return null
  const block=create('div','flow')
  block.append(create('h3','','Value flow'))
  const track=create('div','flowTrack')
  for(const node of nodes){
    if(track.childElementCount)track.append(create('span','flowArrow','→'))
    const button=action('',()=>go(node.index),'flowNode')
    button.title='Jump to line '+result.frames[node.index].line
    button.append(create('code','',node.label),create('strong','',node.text))
    track.append(button)
  }
  block.append(track);return block
}
function updateState(){
  const root=$('state'), f=current()
  const y=root.scrollTop
  root.replaceChildren()
  $('position').textContent=call?'Call '+call:'Setup'
  $('invocation').textContent=callLabel(call)
  $('event').textContent=busy&&!paused?'Running':identify(f)
  if(result?.error?.setup){
    const fault=result.error
    $('position').textContent='Setup';$('invocation').textContent=fault.type
    $('event').textContent='No calls yet'
    root.append(create('p','muted','Python stopped before the first call. No variables are available.'))
    $('line').textContent=fault.line?'L'+fault.line+'   '+(lines[fault.line-1]||''):fault.type
    $('description').textContent=fault.message
    return
  }
  if(!f){
    const picture=create('div','preview')
    for(const [key,val] of [['Argument',call?data.values[call-1]:data.size],['Parameter',call?'val':'size']]){
      const box=create('div')
      box.append(create('small','',key),create('code',key==='Parameter'?'param':'',val))
      if(picture.childElementCount)picture.append(create('span','arrow'))
      picture.append(box)
    }
    root.append(picture)
    $('line').textContent=busy?'Python':'Input preview'
    $('description').textContent=busy?'Running your code…':result?.error?result.error.message:'Select a point to inspect a call. Debug to see variables change line by line.'
    return
  }
  const {before,delta}=changes(f)
  const objects=new Map()
  for(const domain of ['fields','locals']){
    const part=create('div','scope')
    const isField=domain==='fields'
    const heading=create('h3','',isField?'Attributes':'Locals')
    heading.append(create('code','',isField?'self':f.method+'()'))
    const bindings=create('div','bindings')
    for(const [key,v] of Object.entries(f[domain]))bindValue(bindings,key,v,before[domain][key],domain,objects)
    if(!bindings.children.length)bindings.append(create('small','',isField?'No visible attributes yet':'No local variables yet'))
    part.append(heading,bindings);root.append(part)
  }
  const path=valuePath(f)
  if(path)root.append(path)
  root.scrollTop=path?0:y
  const change=root.querySelector('.referenced')||root.querySelector('.changed')
  if(change){
    const box=change.getBoundingClientRect(),area=root.getBoundingClientRect()
    if(box.top<area.top||box.bottom>area.bottom)root.scrollTop+=box.top-area.top-12
  }
  const source=lines[f.line-1]?.trim()||''
  $('line').textContent='L'+f.line+'   '+limited(source)
  $('description').textContent=explain(f,delta,source)
  if(result.error&&!result.error.line&&idx===frameList().length-1){
    $('description').textContent+=' A later call failed. '+result.error.message
    $('event').textContent='Last successful step'
  }
}
function explain(f,delta,source){
  if(f.kind==='error')return result.error.type+'  '+result.error.message
  if(f.kind==='enter'){
    if(f.method==='__init__')return 'Python is setting up a new object. These parameters belong to this call.'
    if(f.method==='next')return 'This call receives '+data.values[call-1]+'. It uses the same object and gets its own local variables.'
    return 'You entered '+f.method+'(). Locals now shows the variables in this function.'
  }
  const summary=delta.map(d=>{
    if(!d.next)return 'Removed '+d.name
    if(!d.old)return d.name+' = '+d.next.text
    if(d.old.id&&d.old.id===d.next.id)return d.name+' changed in place from '+d.old.text+' to '+d.next.text
    return d.name+' changed from '+d.old.text+' to '+d.next.text
  })
  if(f.kind==='pause'){
    const prefix=idx===0?'First pause. ':summary.length?'Since the last pause, ':'No visible variables changed. '
    const details=summary.length?summary.slice(0,3).join('. ')+'. ':''
    return limited(prefix+details+'The highlighted line runs next.',230)
  }
  if(f.kind==='return'){
    if(f.method==='__init__')summary.push('Setup finished')
    else if(f.ret==='None'&&!/^return\b/.test(source))summary.push('The method reached its end and returned None by default')
    else summary.push(f.method+'() returned '+f.ret)
  }
  if(summary.length)return limited(summary.slice(0,3).join('. ')+'.',210)
  if(/^(if|elif|while)\s/.test(source))return 'Python evaluated the condition. The next step shows which line ran.'
  return 'This line ran without changing any visible variables.'
}
function updateCoach() {
  const panel=$('coach'),f=current()
  panel.hidden=!tipOpen;panel.replaceChildren()
  if(!tipOpen)return
  let hint='The constructor runs once. Compare its argument with the values passed to each next() call.'
  if(result?.error?.setup)hint='Python stopped before calling the constructor. Check the marked line and the line above for missing punctuation, typos or indentation errors.'
  else if(result?.error&&!result.error.line)hint='Check that your class name, method names and parameters match the problem description.'
  else if(f){
    const {delta}=changes(f)
    const source=lines[f.line-1]?.trim()||''
    const attr=delta.find(d=>d.type==='fields'),local=delta.find(d=>d.type==='locals')
    if(f.kind==='pause'){
      const refs=f.references.flatMap(name=>{
        const value=name.startsWith('self.')?f.fields[name.slice(5)]:f.locals[name]
        return typeof value?.text==='string'?[name+' = '+limited(value.text,28)]:[]
      })
      const context=refs.length?'This line references '+refs.slice(0,3).join(', ')+'. ':'The highlighted line runs next. '
      const prompt=/^(if|elif|while)\b/.test(source)?'Is the condition true? Step forward and see which line runs next.':
        /^return\b/.test(source)?'Predict the return value. Check Results or see what the caller receives.':
        'Which variables will change? Select Step over to check.'
      hint=context+prompt
    }else if(f.kind==='error'){
      const types={
        IndentationError:'Compare the indentation of the highlighted line with other lines in the same block.',
        SyntaxError:'Check the highlighted line and the line above for missing brackets, colons or incomplete expressions.',
        NameError:'Look for the missing name in the current scope. Check its spelling and when it gets a value.',
        AttributeError:'Compare the attribute name in your code with the names under self.',
        IndexError:'Compare the index you used with the current length of the sequence.',
        ZeroDivisionError:'Check the value on the right of the division sign. Python cannot divide by zero.',
        TypeError:'Check the types of the values in this operation and the arguments passed to the method.',
        ExecutionLimit:'The run hit the step limit. Look for an operation that keeps repeating.'
      }
      hint=Object.hasOwn(types,result.error.type)?types[result.error.type]:'Check the exception and the highlighted line. Go back one step to inspect the values before the error.'
    }else if(f.kind==='enter'){
      hint='Each call gets fresh local variables. Attributes on the same object persist across calls. Check History to see how they changed.'
    }else if(f.kind==='return'&&f.method==='next'){
      hint=f.ret==='None'?'This call returned None. Printing to the Console and returning a value are separate operations.':'The caller received '+f.ret+'. The next call gets fresh local variables and can still read attributes on the same object.'
    }else if(attr){
      hint=attr.name+' belongs to the object. '+(attr.next?.id&&attr.next.id===attr.old?.id?'The contents changed in place. The name still points to the same container.':'Attributes you keep on the object remain available to later calls.')
    }else if(local){
      hint=local.name+' is local to this call to '+f.method+'(). Does it change at the same time as the attributes on self?'
    }else if(/^(if|elif|while)\s/.test(source)){
      const next=frameList()[idx+1]
      hint=next?'Python went to line '+next.line+'. Do the values in the condition explain why?':'Check the values Python used to evaluate this condition.'
    }else hint='Select a variable to view its history and jump to the first time it changed.'
  }
  if(!showRule||call===0)panel.append(create('p','',hint))
  if(call>0&&!result?.error?.setup){
    const button=action(showRule?'Hide comparison':'Check this call',()=>{
      showRule=!showRule;renderCalls();updateCoach();$('coach').querySelector('button')?.focus({preventScroll:true})
    })
    panel.append(button)
    if(showRule){
      const selected=data.values.slice(Math.max(0,call-data.size),call)
      const sum=selected.reduce((a,b)=>a+b,0)
      const context=call<data.size
        ?call===1?'The stream has only one value so far.':'The stream has only '+call+' values so far.'
        :data.size===1?'Only the latest value counts.':'Only the latest '+data.size+' values count.'
      panel.append(create('span','',context))
      const parts=selected.length>6?'Sum '+sum:'('+selected.map(x=>x<0?'('+x+')':String(x)).join(' + ')+')'
      panel.append(create('div','math',parts+' ÷ '+selected.length+' = '+format(sum/selected.length)))
      if(result?.results.length>=call&&f?.kind==='return'&&f.method==='next'){
        const actual=result.results[call-1]
        const ok=typeof actual==='number'&&Math.abs(actual-sum/selected.length)<=1e-5
        const chain=Array.from($('state').querySelectorAll('.flowNode code'),element=>element.textContent)
        const where=chain[0]==='val'&&chain.length>=2?' This value came directly from val.':''
        panel.append(create('p',ok?'pass':'error','Your method returned '+format(actual)+(ok?', which matches.':', which differs from the expected value.'+where)))
      }
    }
  }
}
