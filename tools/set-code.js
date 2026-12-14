// Change the access code: node tools/set-code.js NEWCODE   (then rebuild / republish)
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const code=String(process.argv[2]||'').trim().toUpperCase();if(code.length<4){console.log('Usage: node tools/set-code.js NEWCODE (at least 4 characters)');process.exit(1)}
const f=path.join(__dirname,'..','app','lock.js');const hash=crypto.createHash('sha256').update('chess-academy-v1:'+code).digest('hex');
fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(/HASH='[0-9a-f]{64}'/,`HASH='${hash}'`));console.log('Access code changed. Devices that unlocked with the old code will be asked for the new one.');
