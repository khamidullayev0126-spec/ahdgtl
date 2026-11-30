const fs=require('fs');const {chromium}=require('playwright');
const T={
uz:{TAG:'Firibgarlardan <em>bir bosishda</em> himoya',SUB:'Shubhali SMS, havola, APK fayl, skrinshot va QR kodni tekshiring. Bepul.',
CHIPS:['🤖 Telegram bot','📱 Android','🧩 Brauzer','🍏 iPhone','👪 Oila himoyasi'],LBL:'MISOL',
MSG:'Kartangiz bloklandi! Ochish uchun SMS kodni shu yerga yuboring: <u>c1ick-karta.top</u>',DANGER:'XAVFLI',
WHY:['Havola rasmiy Click sayti emas','Bank hech qachon SMS kod so\'ramaydi','Shoshiltiryapti: «bloklandi»']},
en:{TAG:'Scam protection <em>in one tap</em>',SUB:'Check suspicious SMS, links, APK files, screenshots and QR codes. Free.',
CHIPS:['🤖 Telegram bot','📱 Android','🧩 Browser','🍏 iPhone','👪 Family protection'],LBL:'EXAMPLE',
MSG:'Your card is blocked! To unlock it, send the SMS code here: <u>c1ick-karta.top</u>',DANGER:'DANGEROUS',
WHY:['The link is not the official Click site','Banks never ask for SMS codes','It rushes you: “blocked”']}};
(async()=>{const b=await chromium.launch();const src=fs.readFileSync(__dirname+'/thumb.html','utf8');
for(const [k,t] of Object.entries(T)){let h=src.replace('{TAG}',t.TAG).replace('{SUB}',t.SUB).replace('{LBL}',t.LBL).replace('{MSG}',t.MSG).replace('{DANGER}',t.DANGER)
.replace('{CHIPS}',t.CHIPS.map(c=>`<span>${c}</span>`).join('')).replace('{WHY}',t.WHY.map(w=>`<li>${w}</li>`).join(''));
fs.writeFileSync(__dirname+'/_'+k+'.html',h);
for(const [s,n] of [[1,''],[2,'@2x']]){const p=await b.newPage({viewport:{width:1200,height:630},deviceScaleFactor:s});await p.goto('file://'+__dirname+'/_'+k+'.html');await p.waitForTimeout(300);await p.screenshot({path:`${__dirname}/tekshir-thumbnail-${k}${n}.png`});await p.close();}}
await b.close()})();
