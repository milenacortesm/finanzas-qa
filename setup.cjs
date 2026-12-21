const fs=require('node:fs'),path='apps/api/.env'
if(process.env.DATABASE_URL) throw Error('Usa una terminal sin DATABASE_URL')
if(!fs.existsSync(path)) fs.writeFileSync(path,fs.readFileSync(path+'.example','utf8').replace('replace-this-with-a-long-random-secret',require('node:crypto').randomBytes(32).toString('hex')))
if(!fs.readFileSync(path,'utf8').includes('DATABASE_URL="file:./sandbox-qa.db"')) throw Error('Base ajena a QA')
