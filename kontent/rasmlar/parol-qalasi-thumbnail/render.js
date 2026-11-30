const fs=require('fs');const {chromium}=require('playwright');
const T={uz:{T1:'Parol',T2:"qal'asi",TAG:"Qal'angni qur — boshqalarnikini buz! 🏹",SUB:"Kamon bilan parol topish o'yini. O'ynab, kuchli parol tuzishni o'rganasiz.",CHIPS:['🎮 Bepul','🌐 Brauzerda','🏆 Reyting','UZ · RU · EN']},
en:{T1:'Password',T2:'Castle',TAG:'Build your castle — break the others! 🏹',SUB:'A bow-and-arrow password guessing game. Play and learn to make strong passwords.',CHIPS:['🎮 Free','🌐 Browser','🏆 Leaderboard','UZ · RU · EN']}};
(async()=>{const b=await chromium.launch();const src=fs.readFileSync(__dirname+'/thumb.html','utf8');
for(const [k,t] of Object.entries(T)){const h=src.replace('<h1>',k=='en'?'<h1 style="font-size:70px">':'<h1>').replace('<div class="tag">',k=='en'?'<div class="tag" style="font-size:28px">':'<div class="tag">').replace('{L}',k).replace('{T1}',t.T1).replace('{T2}',t.T2).replace('{TAG}',t.TAG).replace('{SUB}',t.SUB).replace('{CHIPS}',t.CHIPS.map(c=>`<span>${c}</span>`).join(''));
fs.writeFileSync(__dirname+'/_'+k+'.html',h);
for(const [s,n] of [[1,''],[2,'@2x']]){const p=await b.newPage({viewport:{width:1200,height:630},deviceScaleFactor:s});await p.goto('file://'+__dirname+'/_'+k+'.html');await p.waitForTimeout(300);await p.screenshot({path:`${__dirname}/parol-qalasi-thumbnail-${k}${n}.png`});await p.close()}
fs.unlinkSync(__dirname+'/_'+k+'.html')}
await b.close()})();
