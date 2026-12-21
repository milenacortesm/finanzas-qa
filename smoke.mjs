import assert from 'node:assert/strict'
const api = (path,options)=>fetch('http://127.0.0.1:5188/api/'+path,options)
const login=(email,password)=>api('auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})})
assert.equal((await login('ana@example.test','wrong-password')).status,401)
for(const name of ['Ana','Leo']){
 const res=await login(name.toLowerCase()+'@example.test',name+'Demo77!')
 assert.equal(res.status,200)
 const headers={Authorization:'Bearer '+(await res.json()).token}
 const months=await (await api('months',{headers})).json()
 assert.equal(months.length,3)
 for(const [i,m] of months.entries()){
  const data=await (await api('dashboard/'+m.id,{headers})).json()
  assert.deepEqual(data.family,{income:3400+i*100,household:1200,savings:500+i*100})
 }
}
console.log('OK · Login, rechazo de contraseña incorrecta y resúmenes de ambos usuarios')
