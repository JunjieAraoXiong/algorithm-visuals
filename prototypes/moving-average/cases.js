// Practice inputs are separate from source drafts. Results belong to a single revision.
const builtins=[original,...checks].map((input,i)=>({
  name:['Example','Size 1','Short stream','Mixed signs','Repeated values','Long stream','Large window'][i],input
}))
const userCases=savedList('cases').filter(item=>typeof item?.name==='string'&&
  Number.isInteger(item.input?.size)&&Array.isArray(item.input.values)&&item.input.values.length)
const testReports=new Map()
const caseKey=input=>JSON.stringify(input)
const library=()=>[...builtins,...userCases]
function caseList(){
  const all=library()
  if(!all.some(c=>same(c.input,data)))all.unshift({name:'Custom input',input:data})
  return all
}
function syncCases(){
  const all=caseList()
  const selector=$('preset')
  if(selector.options.length!==all.length||selector.options[0]?.text!==all[0].name){
    selector.replaceChildren(...all.map((c,i)=>new Option(c.name,String(i))))
  }
  selector.selectedIndex=all.findIndex(c=>same(c.input,data))
  selector.title=all[selector.selectedIndex].name
}
function saveCase(name,input,fail){
  if(library().some(c=>c.name===name)||name==='Custom input'){
    fail('This name is taken. Choose another.')
    return false
  }
  const twin=library().find(c=>same(c.input,input))
  if(twin){
    fail('“'+twin.name+'” already uses this input. Clear the name to use that case.')
    return false
  }
  const item={name,input}
  if(!storage.write('cases',JSON.stringify([...userCases,item]))){
    fail('Local storage is unavailable. Clear the name to run without saving.')
    return false
  }
  userCases.push(item)
  return true
}
$('preset').onchange=()=>resetInputs(caseList()[$('preset').selectedIndex].input)
function reportFor(run,input){
  const {first,want}=compare(run,input)
  const failed=!!run.error||first!==null
  // An earlier wrong return can precede a later exception. Missing results
  // after a crash don't count as returned values.
  const wrong=first!==null&&first<=run.results.length
  const target=wrong?first:run.error?.call
  const message=wrong?'Call '+first+' returned '+format(run.results[first-1])+', expected '+format(want[first-1])+'.':
    run.error?run.error.type+'  '+run.error.message:'Passed'
  testReports.set(caseKey(input),{failed,message,target})
  return {first,want,results:run.results,input,error:run.error,failed}
}
function checkCurrent(){
  if(busy||!result||result.error)return
  checkState={...reportFor(result,data),single:true}
  if(checkState.first){
    setStatus('Mismatch at call '+checkState.first,'error')
    visit(checkState.first)
  }else setStatus('Case passed','pass')
  render()
}
async function testSuite(token,running,src,run){
  const main=reportFor(run,data)
  if(run.error?.setup||run.error?.type==='ExecutionLimit')return main
  const rest=caseList().filter(c=>!same(c.input,data))
  for(const {input,name} of rest){
    if(job!==token)return
    setStatus('Testing '+name+'…')
    const more=await running.run(src,input.size,input.values,false)
    if(job!==token)return
    const report=reportFor(more,input)
    if(!main.extra&&report.failed)main.extra=report
    if(more.error?.type==='ExecutionLimit')break
  }
  return main
}
function debugCase(input){
  if(busy)return
  resetInputs(input)
  const report=testReports.get(caseKey(input))
  execute(false,false,true,report?.target?report:null)
  document.querySelector('.coding').scrollIntoView({block:'nearest'})
}
function showCases(){
  const root=$('cases')
  const intro=create('div','row')
  const add=action('Add case',()=>{openInputs(data);$('inputs').showModal()})
  add.disabled=busy
  intro.append(add,create('small','','Select a case to load it. Choose Test all to compare returns with expected values and flag the first mismatch in each case.'))
  root.replaceChildren(intro)
  const grid=create('div','caseList')
  for(const {name,input} of caseList()){
    const active=same(input,data)
    const report=testReports.get(caseKey(input))
    const row=create('div','caseRow')
    const choose=action('',()=>{resetInputs(input);switchTab('cases')},'chooseCase')
    choose.setAttribute('aria-pressed',String(active))
    choose.append(create('strong','',name),create('code','','size = '+input.size),
      create('code','stream','['+input.values.slice(0,12).join(', ')+(input.values.length>12?', …':'')+']'))
    choose.disabled=busy
    const jump=engine.canDebug&&report?.target
    const debugButton=action(jump?'Debug call '+report.target:engine.canDebug?'Debug':'Run',()=>debugCase(input))
    debugButton.disabled=busy
    debugButton.setAttribute('aria-label',debugButton.textContent+(jump?' in ':' ')+name)
    if(jump)debugButton.title='Run earlier calls and pause at the first failing call'
    const outcome=create('span',!report?'muted':report.failed?'error':'pass',report?.message||'Not run')
    row.append(choose,outcome,debugButton)
    grid.append(row)
  }
  root.append(grid)
}
