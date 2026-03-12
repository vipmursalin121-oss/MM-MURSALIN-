// ============================================================
//  HUNTER ISLAMIC BOT V7.0 — by MM MURSALIN
// ============================================================
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys')
const qrcode = require('qrcode-terminal')
const pino = require('pino')
const adhan = require('adhan')
const fs = require('fs')

// ===== FILES =====
const USERS_FILE='users.json', BLOCKED_FILE='blocked.json', AMAL_FILE='amal.json'
const TASBIH_FILE='tasbih.json', POINTS_FILE='points.json', STREAK_FILE='streak.json'
const REMINDER_FILE='reminder.json', NOTES_FILE='notes.json', SCHEDULE_FILE='schedule.json'

let savedUsers={}, blockedUsers={}, amalData={}, tasbihData={}
let pointsData={}, streakData={}, reminderData={}, notesData={}, scheduleData={}
let quizSessions={}, notifiedPrayers={}, dailyMission={}, quizBattle={}

function loadData(){
  const files=[[USERS_FILE,v=>savedUsers=v],[BLOCKED_FILE,v=>blockedUsers=v],[AMAL_FILE,v=>amalData=v],
    [TASBIH_FILE,v=>tasbihData=v],[POINTS_FILE,v=>pointsData=v],[STREAK_FILE,v=>streakData=v],
    [REMINDER_FILE,v=>reminderData=v],[NOTES_FILE,v=>notesData=v],[SCHEDULE_FILE,v=>scheduleData=v]]
  for(const [f,s] of files){ try{ if(fs.existsSync(f)) s(JSON.parse(fs.readFileSync(f,'utf8'))) }catch(e){} }
}
const sv=(f,d)=>{ try{ fs.writeFileSync(f,JSON.stringify(d,null,2)) }catch(e){} }
const saveUsers=()=>sv(USERS_FILE,savedUsers)
const saveBlocked=()=>sv(BLOCKED_FILE,blockedUsers)
const saveAmal=()=>sv(AMAL_FILE,amalData)
const saveTasbih=()=>sv(TASBIH_FILE,tasbihData)
const savePoints=()=>sv(POINTS_FILE,pointsData)
const saveStreak=()=>sv(STREAK_FILE,streakData)
const saveNotes=()=>sv(NOTES_FILE,notesData)
const saveSchedule=()=>sv(SCHEDULE_FILE,scheduleData)
loadData()

// ===== ADMINS =====
const ADMINS=['12473155510487@lid','8801607232497@s.whatsapp.net','8801607232497@lid']
const isAdmin=jid=>ADMINS.includes(jid)

// ===== HELPERS =====
const getRandom=arr=>arr[Math.floor(Math.random()*arr.length)]
const getTodayKey=()=>{ const n=new Date(); return n.getFullYear()+'-'+(n.getMonth()+1)+'-'+n.getDate() }
function fmt(d){ let h=d.getHours(); const m=String(d.getMinutes()).padStart(2,'0'),ap=h>=12?'PM':'AM'; h=h%12||12; return String(h).padStart(2,'0')+':'+m+' '+ap }
function getTime(){ const n=new Date(); return String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0')+':'+String(n.getSeconds()).padStart(2,'0') }
function getDate(){
  const n=new Date()
  const days=['রবিবার','সোমবার','মঙ্গলবার','বুধবার','বৃহস্পতিবার','শুক্রবার','শনিবার']
  const months=['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর']
  return days[n.getDay()]+', '+n.getDate()+' '+months[n.getMonth()]+' '+n.getFullYear()
}
function getGreeting(){ const h=new Date().getHours(); if(h>=5&&h<12)return 'শুভ সকাল! ☀️'; if(h>=12&&h<17)return 'শুভ দুপুর! 🌤️'; if(h>=17&&h<21)return 'শুভ বিকাল! 🌅'; return 'শুভ রাত্রি! 🌙' }
function getUptime(){ const s=Math.floor(process.uptime()); return Math.floor(s/3600)+'ঘন্টা '+Math.floor((s%3600)/60)+'মিনিট' }
function getHijri(){
  const n=new Date(); const jd=Math.floor((n.getTime()/86400000)+2440587.5)
  let l=jd-1948440+10632; const nn=Math.floor((l-1)/10631); l=l-10631*nn+354
  const j=Math.floor((10985-l)/5316)*Math.floor(50*l/17719)+Math.floor(l/5670)*Math.floor(43*l/15238)
  l=l-Math.floor((30-j)/15)*Math.floor(17719*j/50)-Math.floor(j/16)*Math.floor(15238*j/43)+29
  const hM=Math.floor(24*(l-1)/709); const hD=l-Math.floor(709*hM/24); const hY=30*nn+j-30
  const hMs=['মুহাররম','সফর','রবিউল আউয়াল','রবিউস সানি','জমাদিউল আউয়াল','জমাদিউস সানি','রজব','শাবান','রমজান','শাওয়াল','জিলক্বদ','জিলহজ্জ']
  return hD+' '+hMs[hM-1]+' '+hY+' হিজরি'
}
function getPT(lat,lng){
  const c=new adhan.Coordinates(lat,lng), p=adhan.CalculationMethod.MoonsightingCommittee()
  p.madhab=adhan.Madhab.Hanafi
  return new adhan.PrayerTimes(c,new Date(),p)
}

// ===== BAD WORDS =====
const badWords=['শালা','মাদার','হারামি','কুত্তা','বেশ্যা','খানকি','চোদ','মাগি','শুয়ার','fuck','shit','bitch','bastard','asshole','রান্ডি','বাল','ভোদা','চুদ','হারামজাদা','নষ্টা','পতিতা','ছিনাল','fucker','crap','slut','whore','dick','pussy']
const hasBadWord=t=>{ const l=t.toLowerCase(); return badWords.some(w=>l.includes(w.toLowerCase())) }

// ===== USER =====
function addUser(jid,name){
  if(!savedUsers[jid]){ savedUsers[jid]={name:name||'বন্ধু',joinedAt:new Date().toISOString(),msgCount:0,lastSeen:new Date().toISOString()}; saveUsers() }
  else{ if(name&&savedUsers[jid].name!==name) savedUsers[jid].name=name; savedUsers[jid].lastSeen=new Date().toISOString(); saveUsers() }
}
function countMsg(jid){ if(savedUsers[jid]){ savedUsers[jid].msgCount=(savedUsers[jid].msgCount||0)+1; saveUsers() } }
function isBlocked(jid){
  if(!blockedUsers[jid]) return false
  if(blockedUsers[jid].until&&new Date()>new Date(blockedUsers[jid].until)){ delete blockedUsers[jid]; saveBlocked(); return false }
  return true
}

// ===== POINTS =====
const TITLES=[{min:0,t:'নতুন মুমিন 🌱'},{min:100,t:'মুমিন ⭐'},{min:300,t:'মুসলিম 🌿'},{min:600,t:'মুত্তাকি 💫'},{min:1000,t:'আবেদ 🌟'},{min:2000,t:'জাহিদ 💎'},{min:3500,t:'আরিফ 👑'},{min:5000,t:'ওলি 🕌'},{min:10000,t:'মুজাদ্দিদ ✨'}]
function getPoints(jid){ if(!pointsData[jid]) pointsData[jid]={xp:0,level:1,title:'নতুন মুমিন 🌱'}; return pointsData[jid] }
function addXP(jid,xp){
  if(!pointsData[jid]) pointsData[jid]={xp:0,level:1,title:'নতুন মুমিন 🌱'}
  pointsData[jid].xp+=xp
  const pts=pointsData[jid].xp; let title='নতুন মুমিন 🌱',level=1
  for(let i=0;i<TITLES.length;i++){ if(pts>=TITLES[i].min){ title=TITLES[i].t; level=i+1 } }
  pointsData[jid].title=title; pointsData[jid].level=level; savePoints()
  return pointsData[jid]
}

// ===== STREAK =====
function getStreak(jid){
  const today=getTodayKey()
  if(!streakData[jid]) streakData[jid]={count:0,lastDate:'',max:0}
  const s=streakData[jid]
  if(s.lastDate===today) return s
  const yesterday=new Date(); yesterday.setDate(yesterday.getDate()-1)
  const yk=yesterday.getFullYear()+'-'+(yesterday.getMonth()+1)+'-'+yesterday.getDate()
  if(s.lastDate===yk){ s.count++; s.lastDate=today } else{ s.count=1; s.lastDate=today }
  if(s.count>s.max) s.max=s.count
  saveStreak(); return s
}

// ===== AMAL =====
function getAmal(jid){ const k=jid+'_'+getTodayKey(); if(!amalData[k]) amalData[k]={istighfar:0,darood:0,tahlil:0}; return amalData[k] }
function addIstighfar(jid){ const k=jid+'_'+getTodayKey(); if(!amalData[k]) amalData[k]={istighfar:0,darood:0,tahlil:0}; amalData[k].istighfar++; saveAmal(); addXP(jid,3); return amalData[k].istighfar }
function addDarood(jid){ const k=jid+'_'+getTodayKey(); if(!amalData[k]) amalData[k]={istighfar:0,darood:0,tahlil:0}; amalData[k].darood++; saveAmal(); addXP(jid,3); return amalData[k].darood }
function addTahlil(jid){ const k=jid+'_'+getTodayKey(); if(!amalData[k]) amalData[k]={istighfar:0,darood:0,tahlil:0}; amalData[k].tahlil++; saveAmal(); addXP(jid,2); return amalData[k].tahlil }

// ===== TASBIH =====
function getTasbih(jid){ if(!tasbihData[jid]) tasbihData[jid]={subhan:0,alham:0,akbar:0}; return tasbihData[jid] }
function addTasbih(jid,type){ if(!tasbihData[jid]) tasbihData[jid]={subhan:0,alham:0,akbar:0}; tasbihData[jid][type]++; saveTasbih(); addXP(jid,2); return tasbihData[jid][type] }
function resetTasbih(jid){ tasbihData[jid]={subhan:0,alham:0,akbar:0}; saveTasbih() }

// ===== DISTRICTS =====
const districts={
  'ঢাকা':{lat:23.8103,lng:90.4125},'চট্টগ্রাম':{lat:22.3569,lng:91.7832},'রাজশাহী':{lat:24.3745,lng:88.6042},
  'খুলনা':{lat:22.8456,lng:89.5403},'বরিশাল':{lat:22.7010,lng:90.3535},'সিলেট':{lat:24.8949,lng:91.8687},
  'রংপুর':{lat:25.7439,lng:89.2752},'ময়মনসিংহ':{lat:24.7471,lng:90.4203},'কুমিল্লা':{lat:23.4607,lng:91.1809},
  'নারায়ণগঞ্জ':{lat:23.6238,lng:90.5000},'গাজীপুর':{lat:23.9999,lng:90.4203},'টাঙ্গাইল':{lat:24.2513,lng:89.9167},
  'কিশোরগঞ্জ':{lat:24.4449,lng:90.7766},'মানিকগঞ্জ':{lat:23.8618,lng:90.0042},'মুন্সিগঞ্জ':{lat:23.5422,lng:90.5302},
  'রাজবাড়ী':{lat:23.7574,lng:89.6444},'মাদারীপুর':{lat:23.1641,lng:90.2021},'গোপালগঞ্জ':{lat:23.0050,lng:89.8265},
  'ফরিদপুর':{lat:23.6070,lng:89.8429},'শরীয়তপুর':{lat:23.2223,lng:90.4350},'নরসিংদী':{lat:23.9318,lng:90.7150},
  'কক্সবাজার':{lat:21.4272,lng:92.0058},'ফেনী':{lat:23.0230,lng:91.3976},'নোয়াখালী':{lat:22.8696,lng:91.0995},
  'লক্ষ্মীপুর':{lat:22.9424,lng:90.8281},'চাঁদপুর':{lat:23.2513,lng:90.8402},'ব্রাহ্মণবাড়িয়া':{lat:23.9608,lng:91.1115},
  'হবিগঞ্জ':{lat:24.3745,lng:91.4157},'মৌলভীবাজার':{lat:24.4829,lng:91.7774},'সুনামগঞ্জ':{lat:25.0658,lng:91.3950},
  'নেত্রকোনা':{lat:24.8710,lng:90.7270},'জামালপুর':{lat:24.9372,lng:89.9378},'শেরপুর':{lat:25.0186,lng:90.0152},
  'পাবনা':{lat:24.0064,lng:89.2372},'নাটোর':{lat:24.4104,lng:88.9990},'নওগাঁ':{lat:24.7936,lng:88.9312},
  'চাঁপাইনবাবগঞ্জ':{lat:24.5966,lng:88.2757},'বগুড়া':{lat:24.8465,lng:89.3720},'জয়পুরহাট':{lat:25.0966,lng:89.0217},
  'সিরাজগঞ্জ':{lat:24.4531,lng:89.7006},'কুষ্টিয়া':{lat:23.9014,lng:89.1199},'মেহেরপুর':{lat:23.7621,lng:88.6317},
  'চুয়াডাঙ্গা':{lat:23.6401,lng:88.8411},'ঝিনাইদহ':{lat:23.5445,lng:89.1521},'মাগুরা':{lat:23.4871,lng:89.4199},
  'নড়াইল':{lat:23.1724,lng:89.5124},'যশোর':{lat:23.1664,lng:89.2083},'সাতক্ষীরা':{lat:22.7185,lng:89.0705},
  'বাগেরহাট':{lat:22.6602,lng:89.7854},'পটুয়াখালী':{lat:22.3596,lng:90.3298},'পিরোজপুর':{lat:22.5841,lng:89.9758},
  'ঝালকাঠি':{lat:22.6418,lng:90.1983},'ভোলা':{lat:22.6855,lng:90.6448},'বরগুনা':{lat:22.1541,lng:90.1185},
  'দিনাজপুর':{lat:25.6279,lng:88.6338},'ঠাকুরগাঁও':{lat:26.0336,lng:88.4586},'পঞ্চগড়':{lat:26.3411,lng:88.5542},
  'নীলফামারী':{lat:25.9316,lng:88.8563},'লালমনিরহাট':{lat:25.9923,lng:89.2847},'কুড়িগ্রাম':{lat:25.8074,lng:89.6363},
  'গাইবান্ধা':{lat:25.3288,lng:89.5278},'বান্দরবান':{lat:22.1953,lng:92.2184},'রাঙামাটি':{lat:22.7324,lng:92.2985},
  'খাগড়াছড়ি':{lat:23.1193,lng:91.9847}
}

// ===== WORLD ZONES — 195 দেশ =====
const worldZones=[
  // দক্ষিণ এশিয়া
  {n:'বাংলাদেশ',f:'🇧🇩',tz:'Asia/Dhaka',lat:23.8103,lng:90.4125},
  {n:'ভারত',f:'🇮🇳',tz:'Asia/Kolkata',lat:28.6139,lng:77.2090},
  {n:'পাকিস্তান',f:'🇵🇰',tz:'Asia/Karachi',lat:33.6844,lng:73.0479},
  {n:'আফগানিস্তান',f:'🇦🇫',tz:'Asia/Kabul',lat:34.5553,lng:69.2075},
  {n:'নেপাল',f:'🇳🇵',tz:'Asia/Kathmandu',lat:27.7172,lng:85.3240},
  {n:'শ্রীলংকা',f:'🇱🇰',tz:'Asia/Colombo',lat:6.9271,lng:79.8612},
  {n:'মিয়ানমার',f:'🇲🇲',tz:'Asia/Rangoon',lat:16.8661,lng:96.1951},
  {n:'ভুটান',f:'🇧🇹',tz:'Asia/Thimphu',lat:27.4728,lng:89.6390},
  {n:'মালদ্বীপ',f:'🇲🇻',tz:'Indian/Maldives',lat:4.1755,lng:73.5093},
  // মধ্যপ্রাচ্য
  {n:'সৌদি আরব',f:'🇸🇦',tz:'Asia/Riyadh',lat:24.6877,lng:46.7219},
  {n:'মক্কা',f:'🇸🇦',tz:'Asia/Riyadh',lat:21.3891,lng:39.8579},
  {n:'মদিনা',f:'🇸🇦',tz:'Asia/Riyadh',lat:24.5247,lng:39.5692},
  {n:'দুবাই',f:'🇦🇪',tz:'Asia/Dubai',lat:25.2048,lng:55.2708},
  {n:'UAE',f:'🇦🇪',tz:'Asia/Dubai',lat:24.4539,lng:54.3773},
  {n:'আমিরাত',f:'🇦🇪',tz:'Asia/Dubai',lat:24.4539,lng:54.3773},
  {n:'কুয়েত',f:'🇰🇼',tz:'Asia/Kuwait',lat:29.3759,lng:47.9774},
  {n:'কাতার',f:'🇶🇦',tz:'Asia/Qatar',lat:25.2854,lng:51.5310},
  {n:'বাহরাইন',f:'🇧🇭',tz:'Asia/Bahrain',lat:26.0667,lng:50.5577},
  {n:'ওমান',f:'🇴🇲',tz:'Asia/Muscat',lat:23.5859,lng:58.4059},
  {n:'ইয়েমেন',f:'🇾🇪',tz:'Asia/Aden',lat:15.3694,lng:44.1910},
  {n:'ইরাক',f:'🇮🇶',tz:'Asia/Baghdad',lat:33.3152,lng:44.3661},
  {n:'ইরান',f:'🇮🇷',tz:'Asia/Tehran',lat:35.6892,lng:51.3890},
  {n:'জর্ডান',f:'🇯🇴',tz:'Asia/Amman',lat:31.9566,lng:35.9458},
  {n:'সিরিয়া',f:'🇸🇾',tz:'Asia/Damascus',lat:33.5138,lng:36.2765},
  {n:'লেবানন',f:'🇱🇧',tz:'Asia/Beirut',lat:33.8886,lng:35.4955},
  {n:'ফিলিস্তিন',f:'🇵🇸',tz:'Asia/Gaza',lat:31.5017,lng:34.4668},
  {n:'ইসরায়েল',f:'🇮🇱',tz:'Asia/Jerusalem',lat:31.7683,lng:35.2137},
  {n:'তুরস্ক',f:'🇹🇷',tz:'Europe/Istanbul',lat:39.9334,lng:32.8597},
  // মধ্য এশিয়া
  {n:'কাজাখস্তান',f:'🇰🇿',tz:'Asia/Almaty',lat:43.2220,lng:76.8512},
  {n:'উজবেকিস্তান',f:'🇺🇿',tz:'Asia/Tashkent',lat:41.2995,lng:69.2401},
  {n:'তাজিকিস্তান',f:'🇹🇯',tz:'Asia/Dushanbe',lat:38.5598,lng:68.7738},
  {n:'তুর্কমেনিস্তান',f:'🇹🇲',tz:'Asia/Ashgabat',lat:37.9601,lng:58.3261},
  {n:'কিরগিজস্তান',f:'🇰🇬',tz:'Asia/Bishkek',lat:42.8746,lng:74.5698},
  {n:'আজারবাইজান',f:'🇦🇿',tz:'Asia/Baku',lat:40.4093,lng:49.8671},
  {n:'আর্মেনিয়া',f:'🇦🇲',tz:'Asia/Yerevan',lat:40.1792,lng:44.4991},
  {n:'জর্জিয়া',f:'🇬🇪',tz:'Asia/Tbilisi',lat:41.6938,lng:44.8015},
  // দক্ষিণ-পূর্ব এশিয়া
  {n:'মালয়েশিয়া',f:'🇲🇾',tz:'Asia/Kuala_Lumpur',lat:3.1390,lng:101.6869},
  {n:'সিঙ্গাপুর',f:'🇸🇬',tz:'Asia/Singapore',lat:1.3521,lng:103.8198},
  {n:'ইন্দোনেশিয়া',f:'🇮🇩',tz:'Asia/Jakarta',lat:-6.2088,lng:106.8456},
  {n:'থাইল্যান্ড',f:'🇹🇭',tz:'Asia/Bangkok',lat:13.7563,lng:100.5018},
  {n:'ফিলিপাইন',f:'🇵🇭',tz:'Asia/Manila',lat:14.5995,lng:120.9842},
  {n:'ভিয়েতনাম',f:'🇻🇳',tz:'Asia/Ho_Chi_Minh',lat:10.8231,lng:106.6297},
  {n:'কম্বোডিয়া',f:'🇰🇭',tz:'Asia/Phnom_Penh',lat:11.5564,lng:104.9282},
  {n:'লাওস',f:'🇱🇦',tz:'Asia/Vientiane',lat:17.9757,lng:102.6331},
  {n:'ব্রুনাই',f:'🇧🇳',tz:'Asia/Brunei',lat:4.5353,lng:114.7277},
  {n:'পূর্ব তিমুর',f:'🇹🇱',tz:'Asia/Dili',lat:-8.5569,lng:125.5603},
  // পূর্ব এশিয়া
  {n:'চীন',f:'🇨🇳',tz:'Asia/Shanghai',lat:31.2304,lng:121.4737},
  {n:'জাপান',f:'🇯🇵',tz:'Asia/Tokyo',lat:35.6762,lng:139.6503},
  {n:'দক্ষিণ কোরিয়া',f:'🇰🇷',tz:'Asia/Seoul',lat:37.5665,lng:126.9780},
  {n:'উত্তর কোরিয়া',f:'🇰🇵',tz:'Asia/Pyongyang',lat:39.0392,lng:125.7625},
  {n:'হংকং',f:'🇭🇰',tz:'Asia/Hong_Kong',lat:22.3193,lng:114.1694},
  {n:'তাইওয়ান',f:'🇹🇼',tz:'Asia/Taipei',lat:25.0330,lng:121.5654},
  {n:'মঙ্গোলিয়া',f:'🇲🇳',tz:'Asia/Ulaanbaatar',lat:47.8864,lng:106.9057},
  // ইউরোপ
  {n:'রাশিয়া',f:'🇷🇺',tz:'Europe/Moscow',lat:55.7558,lng:37.6173},
  {n:'যুক্তরাজ্য',f:'🇬🇧',tz:'Europe/London',lat:51.5074,lng:-0.1278},
  {n:'ইংল্যান্ড',f:'🇬🇧',tz:'Europe/London',lat:51.5074,lng:-0.1278},
  {n:'ফ্রান্স',f:'🇫🇷',tz:'Europe/Paris',lat:48.8566,lng:2.3522},
  {n:'জার্মানি',f:'🇩🇪',tz:'Europe/Berlin',lat:52.5200,lng:13.4050},
  {n:'ইতালি',f:'🇮🇹',tz:'Europe/Rome',lat:41.9028,lng:12.4964},
  {n:'স্পেন',f:'🇪🇸',tz:'Europe/Madrid',lat:40.4168,lng:-3.7038},
  {n:'পর্তুগাল',f:'🇵🇹',tz:'Europe/Lisbon',lat:38.7223,lng:-9.1393},
  {n:'নেদারল্যান্ডস',f:'🇳🇱',tz:'Europe/Amsterdam',lat:52.3676,lng:4.9041},
  {n:'বেলজিয়াম',f:'🇧🇪',tz:'Europe/Brussels',lat:50.8503,lng:4.3517},
  {n:'সুইজারল্যান্ড',f:'🇨🇭',tz:'Europe/Zurich',lat:47.3769,lng:8.5417},
  {n:'অস্ট্রিয়া',f:'🇦🇹',tz:'Europe/Vienna',lat:48.2082,lng:16.3738},
  {n:'সুইডেন',f:'🇸🇪',tz:'Europe/Stockholm',lat:59.3293,lng:18.0686},
  {n:'নরওয়ে',f:'🇳🇴',tz:'Europe/Oslo',lat:59.9139,lng:10.7522},
  {n:'ডেনমার্ক',f:'🇩🇰',tz:'Europe/Copenhagen',lat:55.6761,lng:12.5683},
  {n:'ফিনল্যান্ড',f:'🇫🇮',tz:'Europe/Helsinki',lat:60.1699,lng:24.9384},
  {n:'পোল্যান্ড',f:'🇵🇱',tz:'Europe/Warsaw',lat:52.2297,lng:21.0122},
  {n:'চেক রিপাবলিক',f:'🇨🇿',tz:'Europe/Prague',lat:50.0755,lng:14.4378},
  {n:'হাঙ্গেরি',f:'🇭🇺',tz:'Europe/Budapest',lat:47.4979,lng:19.0402},
  {n:'রোমানিয়া',f:'🇷🇴',tz:'Europe/Bucharest',lat:44.4268,lng:26.1025},
  {n:'বুলগেরিয়া',f:'🇧🇬',tz:'Europe/Sofia',lat:42.6977,lng:23.3219},
  {n:'সার্বিয়া',f:'🇷🇸',tz:'Europe/Belgrade',lat:44.7866,lng:20.4489},
  {n:'ক্রোয়েশিয়া',f:'🇭🇷',tz:'Europe/Zagreb',lat:45.8150,lng:15.9819},
  {n:'গ্রিস',f:'🇬🇷',tz:'Europe/Athens',lat:37.9838,lng:23.7275},
  {n:'আলবেনিয়া',f:'🇦🇱',tz:'Europe/Tirane',lat:41.3275,lng:19.8187},
  {n:'বসনিয়া',f:'🇧🇦',tz:'Europe/Sarajevo',lat:43.8563,lng:18.4131},
  {n:'কসোভো',f:'🇽🇰',tz:'Europe/Belgrade',lat:42.6629,lng:21.1655},
  {n:'উত্তর মেসিডোনিয়া',f:'🇲🇰',tz:'Europe/Skopje',lat:41.9981,lng:21.4254},
  {n:'মন্টিনিগ্রো',f:'🇲🇪',tz:'Europe/Podgorica',lat:42.4304,lng:19.2594},
  {n:'স্লোভেনিয়া',f:'🇸🇮',tz:'Europe/Ljubljana',lat:46.0569,lng:14.5058},
  {n:'স্লোভাকিয়া',f:'🇸🇰',tz:'Europe/Bratislava',lat:48.1486,lng:17.1077},
  {n:'ইউক্রেন',f:'🇺🇦',tz:'Europe/Kiev',lat:50.4501,lng:30.5234},
  {n:'বেলারুশ',f:'🇧🇾',tz:'Europe/Minsk',lat:53.9045,lng:27.5615},
  {n:'মোল্দোভা',f:'🇲🇩',tz:'Europe/Chisinau',lat:47.0105,lng:28.8638},
  {n:'লাটভিয়া',f:'🇱🇻',tz:'Europe/Riga',lat:56.9460,lng:24.1059},
  {n:'লিথুয়ানিয়া',f:'🇱🇹',tz:'Europe/Vilnius',lat:54.6872,lng:25.2797},
  {n:'এস্তোনিয়া',f:'🇪🇪',tz:'Europe/Tallinn',lat:59.4370,lng:24.7536},
  {n:'আইসল্যান্ড',f:'🇮🇸',tz:'Atlantic/Reykjavik',lat:64.1355,lng:-21.8954},
  {n:'আয়ারল্যান্ড',f:'🇮🇪',tz:'Europe/Dublin',lat:53.3498,lng:-6.2603},
  {n:'লুক্সেমবার্গ',f:'🇱🇺',tz:'Europe/Luxembourg',lat:49.6117,lng:6.1319},
  {n:'মাল্টা',f:'🇲🇹',tz:'Europe/Malta',lat:35.9375,lng:14.3754},
  {n:'সাইপ্রাস',f:'🇨🇾',tz:'Asia/Nicosia',lat:35.1264,lng:33.4299},
  // আফ্রিকা
  {n:'মিশর',f:'🇪🇬',tz:'Africa/Cairo',lat:30.0444,lng:31.2357},
  {n:'মরক্কো',f:'🇲🇦',tz:'Africa/Casablanca',lat:33.9716,lng:-6.8498},
  {n:'আলজেরিয়া',f:'🇩🇿',tz:'Africa/Algiers',lat:36.7372,lng:3.0865},
  {n:'তিউনিসিয়া',f:'🇹🇳',tz:'Africa/Tunis',lat:36.8190,lng:10.1658},
  {n:'লিবিয়া',f:'🇱🇾',tz:'Africa/Tripoli',lat:32.8872,lng:13.1913},
  {n:'সুদান',f:'🇸🇩',tz:'Africa/Khartoum',lat:15.5007,lng:32.5599},
  {n:'ইথিওপিয়া',f:'🇪🇹',tz:'Africa/Addis_Ababa',lat:8.9806,lng:38.7578},
  {n:'সোমালিয়া',f:'🇸🇴',tz:'Africa/Mogadishu',lat:2.0469,lng:45.3182},
  {n:'কেনিয়া',f:'🇰🇪',tz:'Africa/Nairobi',lat:-1.2864,lng:36.8172},
  {n:'তানজানিয়া',f:'🇹🇿',tz:'Africa/Dar_es_Salaam',lat:-6.7924,lng:39.2083},
  {n:'উগান্ডা',f:'🇺🇬',tz:'Africa/Kampala',lat:0.3476,lng:32.5825},
  {n:'নাইজেরিয়া',f:'🇳🇬',tz:'Africa/Lagos',lat:6.5244,lng:3.3792},
  {n:'ঘানা',f:'🇬🇭',tz:'Africa/Accra',lat:5.6037,lng:-0.1870},
  {n:'সেনেগাল',f:'🇸🇳',tz:'Africa/Dakar',lat:14.7167,lng:-17.4677},
  {n:'মালি',f:'🇲🇱',tz:'Africa/Bamako',lat:12.6392,lng:-8.0029},
  {n:'নাইজার',f:'🇳🇪',tz:'Africa/Niamey',lat:13.5137,lng:2.1098},
  {n:'চাদ',f:'🇹🇩',tz:'Africa/Ndjamena',lat:12.1048,lng:15.0444},
  {n:'দক্ষিণ আফ্রিকা',f:'🇿🇦',tz:'Africa/Johannesburg',lat:-25.7479,lng:28.2293},
  {n:'জিম্বাবুয়ে',f:'🇿🇼',tz:'Africa/Harare',lat:-17.8292,lng:31.0522},
  {n:'জাম্বিয়া',f:'🇿🇲',tz:'Africa/Lusaka',lat:-15.4167,lng:28.2833},
  {n:'মোজাম্বিক',f:'🇲🇿',tz:'Africa/Maputo',lat:-25.9692,lng:32.5732},
  {n:'মাদাগাস্কার',f:'🇲🇬',tz:'Indian/Antananarivo',lat:-18.8792,lng:47.5079},
  {n:'ক্যামেরুন',f:'🇨🇲',tz:'Africa/Douala',lat:3.8480,lng:11.5021},
  {n:'কোত দিভোয়ার',f:'🇨🇮',tz:'Africa/Abidjan',lat:5.3600,lng:-4.0083},
  {n:'গিনি',f:'🇬🇳',tz:'Africa/Conakry',lat:9.6412,lng:-13.5784},
  {n:'মৌরিতানিয়া',f:'🇲🇷',tz:'Africa/Nouakchott',lat:18.0735,lng:-15.9582},
  {n:'সিয়েরা লিওন',f:'🇸🇱',tz:'Africa/Freetown',lat:8.4657,lng:-13.2317},
  {n:'লাইবেরিয়া',f:'🇱🇷',tz:'Africa/Monrovia',lat:6.3005,lng:-10.7969},
  {n:'বুর্কিনা ফাসো',f:'🇧🇫',tz:'Africa/Ouagadougou',lat:12.3647,lng:-1.5353},
  {n:'বেনিন',f:'🇧🇯',tz:'Africa/Porto-Novo',lat:6.3654,lng:2.4183},
  {n:'টোগো',f:'🇹🇬',tz:'Africa/Lome',lat:6.1375,lng:1.2123},
  {n:'রুয়ান্ডা',f:'🇷🇼',tz:'Africa/Kigali',lat:-1.9403,lng:29.8739},
  {n:'বুরুন্ডি',f:'🇧🇮',tz:'Africa/Bujumbura',lat:-3.3822,lng:29.3644},
  {n:'দক্ষিণ সুদান',f:'🇸🇸',tz:'Africa/Juba',lat:4.8594,lng:31.5713},
  {n:'জিবুতি',f:'🇩🇯',tz:'Africa/Djibouti',lat:11.5720,lng:43.1450},
  {n:'ইরিত্রিয়া',f:'🇪🇷',tz:'Africa/Asmara',lat:15.3229,lng:38.9251},
  {n:'কমোরোস',f:'🇰🇲',tz:'Indian/Comoro',lat:-11.6455,lng:43.3333},
  // আমেরিকা
  {n:'আমেরিকা',f:'🇺🇸',tz:'America/New_York',lat:40.7128,lng:-74.0060},
  {n:'যুক্তরাষ্ট্র',f:'🇺🇸',tz:'America/New_York',lat:40.7128,lng:-74.0060},
  {n:'নিউইয়র্ক',f:'🇺🇸',tz:'America/New_York',lat:40.7128,lng:-74.0060},
  {n:'কানাডা',f:'🇨🇦',tz:'America/Toronto',lat:43.6532,lng:-79.3832},
  {n:'মেক্সিকো',f:'🇲🇽',tz:'America/Mexico_City',lat:19.4326,lng:-99.1332},
  {n:'ব্রাজিল',f:'🇧🇷',tz:'America/Sao_Paulo',lat:-23.5505,lng:-46.6333},
  {n:'আর্জেন্টিনা',f:'🇦🇷',tz:'America/Argentina/Buenos_Aires',lat:-34.6118,lng:-58.3960},
  {n:'চিলি',f:'🇨🇱',tz:'America/Santiago',lat:-33.4489,lng:-70.6693},
  {n:'কলম্বিয়া',f:'🇨🇴',tz:'America/Bogota',lat:4.7110,lng:-74.0721},
  {n:'পেরু',f:'🇵🇪',tz:'America/Lima',lat:-12.0464,lng:-77.0428},
  {n:'ভেনেজুয়েলা',f:'🇻🇪',tz:'America/Caracas',lat:10.4806,lng:-66.9036},
  {n:'বলিভিয়া',f:'🇧🇴',tz:'America/La_Paz',lat:-16.5000,lng:-68.1500},
  {n:'প্যারাগুয়ে',f:'🇵🇾',tz:'America/Asuncion',lat:-25.2637,lng:-57.5759},
  {n:'উরুগুয়ে',f:'🇺🇾',tz:'America/Montevideo',lat:-34.9011,lng:-56.1645},
  {n:'ইকুয়েডর',f:'🇪🇨',tz:'America/Guayaquil',lat:-2.1894,lng:-79.8891},
  {n:'কিউবা',f:'🇨🇺',tz:'America/Havana',lat:23.1136,lng:-82.3666},
  {n:'জ্যামাইকা',f:'🇯🇲',tz:'America/Jamaica',lat:17.9971,lng:-76.7936},
  {n:'হাইতি',f:'🇭🇹',tz:'America/Port-au-Prince',lat:18.5944,lng:-72.3074},
  {n:'ডোমিনিকান রিপাবলিক',f:'🇩🇴',tz:'America/Santo_Domingo',lat:18.4861,lng:-69.9312},
  {n:'পানামা',f:'🇵🇦',tz:'America/Panama',lat:8.9824,lng:-79.5199},
  {n:'কোস্টারিকা',f:'🇨🇷',tz:'America/Costa_Rica',lat:9.9281,lng:-84.0907},
  {n:'গুয়াতেমালা',f:'🇬🇹',tz:'America/Guatemala',lat:14.6349,lng:-90.5069},
  {n:'হন্ডুরাস',f:'🇭🇳',tz:'America/Tegucigalpa',lat:14.0723,lng:-87.2023},
  {n:'এল সালভাদর',f:'🇸🇻',tz:'America/El_Salvador',lat:13.6929,lng:-89.2182},
  {n:'নিকারাগুয়া',f:'🇳🇮',tz:'America/Managua',lat:12.1328,lng:-86.2926},
  {n:'ত্রিনিদাদ',f:'🇹🇹',tz:'America/Port_of_Spain',lat:10.6918,lng:-61.2225},
  {n:'গায়ানা',f:'🇬🇾',tz:'America/Guyana',lat:6.8013,lng:-58.1551},
  {n:'সুরিনাম',f:'🇸🇷',tz:'America/Paramaribo',lat:5.8520,lng:-55.2038},
  // ওশেনিয়া
  {n:'অস্ট্রেলিয়া',f:'🇦🇺',tz:'Australia/Sydney',lat:-33.8688,lng:151.2093},
  {n:'নিউজিল্যান্ড',f:'🇳🇿',tz:'Pacific/Auckland',lat:-36.8485,lng:174.7633},
  {n:'পাপুয়া নিউ গিনি',f:'🇵🇬',tz:'Pacific/Port_Moresby',lat:-9.4438,lng:147.1803},
  {n:'ফিজি',f:'🇫🇯',tz:'Pacific/Fiji',lat:-18.1416,lng:178.4419},
  {n:'সামোয়া',f:'🇼🇸',tz:'Pacific/Apia',lat:-13.8506,lng:-171.7514},
  {n:'টোঙ্গা',f:'🇹🇴',tz:'Pacific/Tongatapu',lat:-21.1789,lng:-175.1982},
  {n:'বানুয়াতু',f:'🇻🇺',tz:'Pacific/Efate',lat:-17.7334,lng:168.3210},
  {n:'সলোমন দ্বীপপুঞ্জ',f:'🇸🇧',tz:'Pacific/Guadalcanal',lat:-9.4456,lng:160.0030},
]


function detectDistrict(text){
  const t=text.toLowerCase()
  for(const name of Object.keys(districts)){ if(t.includes(name.toLowerCase())) return name }
  return null
}
function detectCountry(text){
  const t=text.toLowerCase()
  const sorted=[...worldZones].sort((a,b)=>b.n.length-a.n.length)
  for(const z of sorted){ if(t.includes(z.n.toLowerCase())) return z }
  return null
}

// ===== WORLD TIME =====
function getWorldTime(){
  const now=new Date()
  let msg='╔══════════════════════════╗\n║  🌍 *বিশ্বের সময়* 🌍   ║\n╚══════════════════════════╝\n\n'
  const groups=[
    {t:'🌏 *দক্ষিণ এশিয়া*',ns:['বাংলাদেশ','ভারত','পাকিস্তান','নেপাল','শ্রীলংকা','মালদ্বীপ','ভুটান','আফগানিস্তান','মিয়ানমার']},
    {t:'🕌 *মধ্যপ্রাচ্য*',ns:['সৌদি আরব','দুবাই','কুয়েত','কাতার','বাহরাইন','ওমান','ইরাক','ইরান','জর্ডান','সিরিয়া','লেবানন','ফিলিস্তিন','তুরস্ক','ইয়েমেন']},
    {t:'🌏 *এশিয়া*',ns:['মালয়েশিয়া','সিঙ্গাপুর','ইন্দোনেশিয়া','থাইল্যান্ড','ফিলিপাইন','চীন','জাপান','দক্ষিণ কোরিয়া','হংকং','কাজাখস্তান','উজবেকিস্তান']},
    {t:'🌍 *ইউরোপ*',ns:['রাশিয়া','যুক্তরাজ্য','ফ্রান্স','জার্মানি','ইতালি','স্পেন','নেদারল্যান্ডস','সুইডেন','নরওয়ে','পোল্যান্ড','তুরস্ক']},
    {t:'🌍 *আফ্রিকা*',ns:['মিশর','মরক্কো','নাইজেরিয়া','কেনিয়া','দক্ষিণ আফ্রিকা','ইথিওপিয়া','সুদান','আলজেরিয়া']},
    {t:'🌎 *আমেরিকা ও ওশেনিয়া*',ns:['আমেরিকা','কানাডা','ব্রাজিল','আর্জেন্টিনা','অস্ট্রেলিয়া','নিউজিল্যান্ড']}
  ]
  for(const g of groups){
    msg+='\n'+g.t+'\n'+'─'.repeat(24)+'\n'
    for(const name of g.ns){
      const z=worldZones.find(z=>z.n===name); if(!z) continue
      try{
        const tm=now.toLocaleString('en-US',{timeZone:z.tz,hour:'2-digit',minute:'2-digit',hour12:true})
        const wd=now.toLocaleString('en-US',{timeZone:z.tz,weekday:'short'})
        msg+=z.f+' *'+z.n+'*: '+tm+' ('+wd+')\n'
      }catch(e){}
    }
  }
  return msg+'\n💡 যেকোনো দেশের নাম লিখুন সেই দেশের সময় পেতে\n🕌 _Hunter Bot V7.0 | MM MURSALIN_'
}

function getCountryTime(z){
  const now=new Date()
  try{
    const tm=now.toLocaleString('en-US',{timeZone:z.tz,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true})
    const wd=now.toLocaleString('en-US',{timeZone:z.tz,weekday:'long'})
    const dy=now.toLocaleString('en-US',{timeZone:z.tz,day:'2-digit'})
    const mo=now.toLocaleString('en-US',{timeZone:z.tz,month:'long'})
    const yr=now.toLocaleString('en-US',{timeZone:z.tz,year:'numeric'})
    let prayerLine=''
    if(z.lat&&z.lng){
      try{
        const pt=getPT(z.lat,z.lng)
        prayerLine='\n\n🕌 *নামাজের সময়:*\n🌅 ফজর: '+fmt(pt.fajr)+'\n☀️ যোহর: '+fmt(pt.dhuhr)+'\n🌤️ আসর: '+fmt(pt.asr)+'\n🌇 মাগরিব: '+fmt(pt.maghrib)+'\n🌙 ইশা: '+fmt(pt.isha)
      }catch(e){}
    }
    return '╭──────────────────────╮\n│  '+z.f+' *'+z.n+'* এর সময়  │\n╰──────────────────────╯\n\n🕐 *সময়:* '+tm+'\n📅 *তারিখ:* '+dy+' '+mo+' '+yr+'\n📆 *বার:* '+wd+'\n🗓️ *হিজরি:* '+getHijri()+prayerLine+'\n\n🕌 _Hunter Bot V7.0_'
  }catch(e){ return null }
}

// ===== KIBLA =====
function getKibla(name){
  const d=districts[name]||districts['ঢাকা']
  const lat=d.lat, lng=d.lng, mLat=21.4225, mLng=39.8262
  const dLng=(mLng-lng)*Math.PI/180, lat1=lat*Math.PI/180, lat2=mLat*Math.PI/180
  const y=Math.sin(dLng)*Math.cos(lat2), x=Math.cos(lat1)*Math.sin(lat2)-Math.sin(lat1)*Math.cos(lat2)*Math.cos(dLng)
  let b=Math.atan2(y,x)*180/Math.PI; b=(b+360)%360
  const dirs=['উত্তর ⬆️','উত্তর-পূর্ব ↗️','পূর্ব ➡️','দক্ষিণ-পূর্ব ↘️','দক্ষিণ ⬇️','দক্ষিণ-পশ্চিম ↙️','পশ্চিম ⬅️','উত্তর-পশ্চিম ↖️']
  const dir=dirs[Math.round(b/45)%8]
  return '╭──────────────────────╮\n│  🧭 *'+name+' কিবলা* 🧭  │\n╰──────────────────────╯\n\n🕋 *কিবলার দিক:* '+dir+'\n📐 *কোণ:* '+Math.round(b)+'° (উত্তর থেকে)\n\n🧭 কম্পাসে উত্তর ধরে '+Math.round(b)+'° ঘুরুন\n💡 লিখুন ( কিবলা [জেলার নাম] )\n🕌 _Hunter Bot V7.0_'
}

// ===== PRAYER INFO =====
function getDistrictAll(name){
  const d=districts[name]; if(!d) return null
  const pt=getPT(d.lat,d.lng), now=new Date()
  let next='',nextTime=null
  const ps=[{n:'ফজর',t:pt.fajr},{n:'যোহর',t:pt.dhuhr},{n:'আসর',t:pt.asr},{n:'মাগরিব',t:pt.maghrib},{n:'ইশা',t:pt.isha}]
  for(const p of ps){ if(now<p.t){ next=p.n; nextTime=p.t; break } }
  if(!nextTime){ next='ফজর (আগামীকাল)'; nextTime=new Date(pt.fajr.getTime()+86400000) }
  const pDiff=nextTime-now, ph=Math.floor(pDiff/3600000), pm=Math.floor((pDiff%3600000)/60000), ps2=Math.floor((pDiff%60000)/1000)
  const iDiff=pt.maghrib-now, ih=Math.floor(Math.max(0,iDiff)/3600000), im=Math.floor((Math.max(0,iDiff)%3600000)/60000)
  const fDiff=pt.fajr-now, fh=Math.floor(Math.max(0,fDiff)/3600000), fm=Math.floor((Math.max(0,fDiff)%3600000)/60000)
  let msg='╔════════════════════════════╗\n║  🕌 *'+name+'* সম্পূর্ণ তথ্য  ║\n╚════════════════════════════╝\n\n'
  msg+='📅 *'+getDate()+'*\n🗓️ *'+getHijri()+'*\n🕐 এখন: *'+getTime()+'*\n\n'
  msg+='━━━ 🕌 নামাজের সময় ━━━\n'
  msg+='🌅 ফজর:    *'+fmt(pt.fajr)+'*\n☀️ যোহর:   *'+fmt(pt.dhuhr)+'*\n🌤️ আসর:    *'+fmt(pt.asr)+'*\n🌇 মাগরিব: *'+fmt(pt.maghrib)+'*\n🌙 ইশা:    *'+fmt(pt.isha)+'*\n'
  msg+='⏳ পরবর্তী: *'+next+'* — '+ph+'ঘ '+pm+'মি '+ps2+'সে\n\n'
  msg+='━━━ 🌙 রোজা ━━━\n'
  msg+='🍽️ ইফতার: *'+fmt(pt.maghrib)+'*\n'
  if(iDiff>0) msg+='⏳ বাকি: *'+ih+'ঘ '+im+'মি*\n\n'
  else msg+='✅ ইফতার হয়ে গেছে!\n\n'
  msg+='🌙 সেহরি শেষ: *'+fmt(pt.fajr)+'*\n'
  if(fDiff>0) msg+='⏳ বাকি: *'+fh+'ঘ '+fm+'মি*\n\n'
  else msg+='⚠️ সেহরির সময় শেষ!\n\n'
  msg+='🧭 কিবলা: লিখুন ( কিবলা '+name+' )\n━━━━━━━━━━━━━━━━━━━━━━━━\n🕌 _Hunter Islamic Bot V7.0_'
  return msg
}

function getIftarInfo(name){
  const d=districts[name]; if(!d) return null
  const pt=getPT(d.lat,d.lng), now=new Date(), diff=pt.maghrib-now
  if(diff<=0) return '╭──────────────────────╮\n│  🌙 *'+name+' ইফতার*  │\n╰──────────────────────╯\n\n✅ *ইফতারের সময় হয়ে গেছে!*\nআলহামদুলিল্লাহ! 🤲\n\n🍽️ দোয়া:\nআল্লাহুম্মা ইন্নি লাকা সুমতু...'
  const h=Math.floor(diff/3600000), m=Math.floor((diff%3600000)/60000), s=Math.floor((diff%60000)/1000)
  return '╭──────────────────────╮\n│  🌙 *'+name+' ইফতার* 🌙  │\n╰──────────────────────╯\n\n⏰ *ইফতার:* *'+fmt(pt.maghrib)+'*\n⏳ *বাকি:* '+h+'ঘ '+m+'মি '+s+'সে\n\n📅 '+getDate()+'\n🗓️ '+getHijri()+'\n\n🍽️ ইফতারের দোয়া:\nআল্লাহুম্মা ইন্নি লাকা সুমতু...\n\n🤲 আল্লাহ রোজা কবুল করুন!\n🕌 _Hunter Bot V7.0_'
}

function getSehriInfo(name){
  const dname=name||'ঢাকা', d=districts[dname]||districts['ঢাকা']
  const pt=getPT(d.lat,d.lng), now=new Date(), diff=pt.fajr-now
  if(diff<=0) return '⚠️ *'+dname+'* সেহরির সময় শেষ!\n\n🤲 আল্লাহ রোজা কবুল করুন।'
  const h=Math.floor(diff/3600000), m=Math.floor((diff%3600000)/60000), s=Math.floor((diff%60000)/1000)
  return '╭──────────────────────╮\n│  🌙 *'+dname+' সেহরি* 🌙  │\n╰──────────────────────╯\n\n⏰ *শেষ সময়:* *'+fmt(pt.fajr)+'*\n⏳ *বাকি:* '+h+'ঘ '+m+'মি '+s+'সে\n\n🌙 নিয়ত:\nনাওয়াইতু আন আসুমা গাদান...\n\n🤲 রোজা কবুল হোক!\n🕌 _Hunter Bot V7.0_'
}

function getMakkahTime(){
  const now=new Date(), pt=getPT(21.3891,39.8579)
  const makkah=now.toLocaleString('en-US',{timeZone:'Asia/Riyadh',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true})
  return '╭──────────────────────╮\n│  🕋 *মক্কা-মদিনার সময়*  │\n╰──────────────────────╯\n\n🕋 *মক্কা ও মদিনা:* '+makkah+'\n\n🕌 *মক্কার নামাজের সময়:*\n🌅 ফজর: '+fmt(pt.fajr)+'\n☀️ যোহর: '+fmt(pt.dhuhr)+'\n🌤️ আসর: '+fmt(pt.asr)+'\n🌇 মাগরিব: '+fmt(pt.maghrib)+'\n🌙 ইশা: '+fmt(pt.isha)+'\n\n🕌 _Hunter Bot V7.0_'
}

// ===== CONTENT =====
const hadiths=[
  '📚 *হাদিস*\n\nযে আল্লাহ ও পরকালের উপর ঈমান রাখে সে যেন ভালো কথা বলে অথবা চুপ থাকে।\n_(বুখারি ও মুসলিম)_',
  '📚 *হাদিস*\n\nমুসলমান সে যার হাত ও মুখ থেকে অন্য মুসলমান নিরাপদ থাকে।\n_(বুখারি)_',
  '📚 *হাদিস*\n\nনামাজ জান্নাতের চাবিকাঠি।\n_(তিরমিযি)_',
  '📚 *হাদিস*\n\nজ্ঞান অর্জন করা প্রত্যেক মুসলমানের উপর ফরজ।\n_(ইবনে মাজাহ)_',
  '📚 *হাদিস*\n\nতোমাদের মধ্যে সে-ই উত্তম যে কুরআন শেখে এবং শেখায়।\n_(বুখারি)_',
  '📚 *হাদিস*\n\nসর্বোত্তম জিকির হলো লা ইলাহা ইল্লাল্লাহ।\n_(তিরমিযি)_',
  '📚 *হাদিস*\n\nদুনিয়া মুমিনের জন্য কারাগার আর কাফেরের জন্য জান্নাত।\n_(মুসলিম)_',
  '📚 *হাদিস*\n\nসুবহানাল্লাহি ওয়া বিহামদিহি — মিজানে ভারী, জিহ্বায় হালকা।\n_(বুখারি)_',
  '📚 *হাদিস*\n\nহাসিমুখে কথা বলাও সদকা।\n_(তিরমিযি)_',
  '📚 *হাদিস*\n\nযে ফজর ও আসরের নামাজ পড়বে সে জান্নাতে যাবে।\n_(বুখারি)_'
]

const quranAyats=[
  '📖 *আয়াত*\n\nঅর্থ: নিশ্চয়ই কষ্টের সাথে স্বস্তি আছে।\n_(সূরা আল-ইনশিরাহ: ৬)_',
  '📖 *আয়াত*\n\nঅর্থ: যে আল্লাহর উপর ভরসা করে, আল্লাহই তার জন্য যথেষ্ট।\n_(সূরা আত-তালাক: ৩)_',
  '📖 *আয়াত*\n\nঅর্থ: আল্লাহর রহমত থেকে নিরাশ হয়ো না।\n_(সূরা ইউসুফ: ৮৭)_',
  '📖 *আয়াত*\n\nঅর্থ: নিশ্চয়ই আল্লাহ ধৈর্যশীলদের সাথে আছেন।\n_(সূরা আল-বাকারা: ১৫৩)_',
  '📖 *আয়াত*\n\nঅর্থ: তোমরা আমাকে ডাকো, আমি সাড়া দেব।\n_(সূরা গাফির: ৬০)_'
]

const motivations=[
  '💫 *অনুপ্রেরণা*\n\n"নিশ্চয়ই কষ্টের সাথে স্বস্তি আছে।"\n_(সূরা আল-ইনশিরাহ: ৬)_\n\n🌟 প্রতিটি কষ্টের পরে আল্লাহর রহমত আসে!',
  '💫 *অনুপ্রেরণা*\n\n"যে আল্লাহর উপর ভরসা করে, আল্লাহই তার জন্য যথেষ্ট।"\n_(সূরা আত-তালাক: ৩)_',
  '💫 *অনুপ্রেরণা*\n\n"আল্লাহর রহমত থেকে নিরাশ হয়ো না।"\n_(সূরা ইউসুফ: ৮৭)_',
  '💫 *অনুপ্রেরণা*\n\n"নিশ্চয়ই আল্লাহ ধৈর্যশীলদের সাথে আছেন।"\n_(সূরা আল-বাকারা: ১৫৩)_',
  '💫 *অনুপ্রেরণা*\n\n"তোমরা আমাকে ডাকো, আমি সাড়া দেব।"\n_(সূরা গাফির: ৬০)_'
]

const dhikrList=[
  '📿 *জিকির*\n\nসুবহানাল্লাহ\nনামাজের পর ৩৩ বার\n\n💡 লিখুন ( সুবহানাল্লাহ ) গণনা করতে',
  '📿 *জিকির*\n\nআলহামদুলিল্লাহ\nনামাজের পর ৩৩ বার',
  '📿 *জিকির*\n\nআল্লাহু আকবার\nনামাজের পর ৩৪ বার',
  '📿 *জিকির*\n\nলা ইলাহা ইল্লাল্লাহ — সর্বশ্রেষ্ঠ জিকির\n💡 লিখুন ( তাহলিল ) গণনা করতে',
  '📿 *জিকির*\n\nসুবহানাল্লাহি ওয়া বিহামদিহি সুবহানাল্লাহিল আযিম\n🌟 মিজানে ভারী, জিহ্বায় হালকা'
]

const islamicFacts=[
  '🔥 *ইসলামিক ফ্যাক্ট*\n\nকুরআনে "আল্লাহ" শব্দটি ২৬৯৮ বার উল্লেখ আছে! 😱',
  '🔥 *ইসলামিক ফ্যাক্ট*\n\nআজান বিশ্বের কোথাও না কোথাও প্রতি মুহূর্তে চলছে!',
  '🔥 *ইসলামিক ফ্যাক্ট*\n\nকুরআনের সূরা ইখলাস পুরো কুরআনের এক তৃতীয়াংশের সমান সওয়াব দেয়!',
  '🔥 *ইসলামিক ফ্যাক্ট*\n\nপ্রতিদিন ৫ ওয়াক্ত নামাজ পড়লে শরীরে ১৫টি ব্যায়ামের ক্রিয়া সম্পন্ন হয়!',
  '🔥 *ইসলামিক ফ্যাক্ট*\n\nকুরআনে বিজ্ঞানের ১৪ শতাব্দী আগের অনেক তথ্য রয়েছে যা আজ প্রমাণিত!'
]

const islamicHistory=[
  '🕌 *ইসলামিক ইতিহাস*\n\n📅 *বদর যুদ্ধ (২ হিজরি)*\nমাত্র ৩১৩ জন মুসলমান ১০০০ কুরাইশকে পরাজিত করেন। আল্লাহ ফেরেশতা পাঠিয়ে সাহায্য করেন।',
  '🕌 *ইসলামিক ইতিহাস*\n\n📅 *হিজরত (১৩ নববী)*\nনবীজি ﷺ মক্কা থেকে মদিনায় হিজরত করেন। এই ঘটনা থেকেই হিজরি সাল গণনা শুরু।',
  '🕌 *ইসলামিক ইতিহাস*\n\n📅 *মক্কা বিজয় (৮ হিজরি)*\nনবীজি ﷺ ১০,০০০ সাহাবা নিয়ে মক্কা জয় করেন।',
  '🕌 *ইসলামিক ইতিহাস*\n\n📅 *উসমানি খিলাফত*\n১২৯৯ থেকে ১৯২৪ সাল পর্যন্ত ৬০০ বছর। তিন মহাদেশ জুড়ে বিস্তৃত।',
  '🕌 *ইসলামিক ইতিহাস*\n\n📅 *আব্বাসি খিলাফত*\n৭৫০ থেকে ১২৫৮ সাল। বাগদাদে জ্ঞানের কেন্দ্র গড়ে ওঠে।'
]

const sahabaStories=[
  '🌟 *সাহাবিদের গল্প*\n\n👤 *হযরত আবু বকর রাঃ*\nনবীজির সবচেয়ে প্রিয় সঙ্গী। হিজরতের সময় গুহায় সঙ্গ দেন। ইসলামের প্রথম খলিফা।',
  '🌟 *সাহাবিদের গল্প*\n\n👤 *হযরত উমর রাঃ*\nইসলামের দ্বিতীয় খলিফা। ন্যায়বিচারের জন্য বিখ্যাত। রাতে ছদ্মবেশে প্রজাদের খোঁজ নিতেন।',
  '🌟 *সাহাবিদের গল্প*\n\n👤 *হযরত উসমান রাঃ*\nদুই নূরের অধিকারী। কুরআন গ্রন্থাকারে লিপিবদ্ধ করান।',
  '🌟 *সাহাবিদের গল্প*\n\n👤 *হযরত আলী রাঃ*\nইসলামের চতুর্থ খলিফা। সবচেয়ে জ্ঞানী সাহাবি।',
  '🌟 *সাহাবিদের গল্প*\n\n👤 *হযরত খাদিজা রাঃ*\nনবীজির প্রথম স্ত্রী। প্রথম ঈমান আনেন।'
]

const khalifaHistory=[
  '👑 *খলিফাদের ইতিহাস*\n\n📅 *হযরত আবু বকর রাঃ (৬৩২-৬৩৪)*\nইসলামের প্রথম খলিফা। ভণ্ড নবীদের দমন করেন। কুরআন সংকলন শুরু।',
  '👑 *খলিফাদের ইতিহাস*\n\n📅 *হযরত উমর রাঃ (৬৩৪-৬৪৪)*\nইসলামের দ্বিতীয় খলিফা। ইরান ও মিশর বিজয়।',
  '👑 *খলিফাদের ইতিহাস*\n\n📅 *হযরত উসমান রাঃ (৬৪৪-৬৫৬)*\nকুরআন চূড়ান্তভাবে সংকলন করেন।',
  '👑 *খলিফাদের ইতিহাস*\n\n📅 *হযরত আলী রাঃ (৬৫৬-৬৬১)*\nইসলামের চতুর্থ খলিফা। জ্ঞান ও বীরত্বে অতুলনীয়।'
]

const nabijiInfo=[
  '🌹 *নবীজির গুণাবলী ﷺ*\n\n✨ সবচেয়ে সুন্দর চরিত্রের অধিকারী\n✨ কখনো মিথ্যা বলেননি — আল-আমিন\n✨ দুর্বল ও গরিবদের সাহায্য করতেন\n✨ শত্রুকেও ক্ষমা করে দিতেন\n✨ সবসময় হাসিমুখে থাকতেন',
  '🌹 *নবীজির সুন্নত ﷺ*\n\n✨ ডান হাতে খাওয়া ও পান করা\n✨ ঘুমানোর আগে মিসওয়াক\n✨ হাঁচি দিলে আলহামদুলিল্লাহ\n✨ খাবার আগে বিসমিল্লাহ'
]

const mosqueHistory=[
  '🕌 *বিশ্বের বিখ্যাত মসজিদ*\n\n🕋 *মসজিদুল হারাম — মক্কা*\nবিশ্বের সবচেয়ে বড়। ৯০ লাখ মানুষ একসাথে নামাজ পড়তে পারেন।',
  '🕌 *বিশ্বের বিখ্যাত মসজিদ*\n\n🌙 *মসজিদে নববী — মদিনা*\nনবীজি ﷺ নিজে নির্মাণ করেন। এখানে নামাজের সওয়াব ৫০,০০০ গুণ।',
  '🕌 *বিশ্বের বিখ্যাত মসজিদ*\n\n✨ *মসজিদুল আকসা — জেরুজালেম*\nইসলামের তৃতীয় পবিত্র স্থান। মিরাজের রাতে নবীজি এখান থেকে আসমানে গিয়েছিলেন।'
]

const nofol=[
  '🕌 *নফল নামাজ গাইড*\n\n🌙 *তাহাজ্জুদ*\nসময়: রাত ১/৩ থেকে ফজরের আগে\nরাকাত: ২-৮ রাকাত\nফজিলত: সর্বশ্রেষ্ঠ নফল নামাজ',
  '🕌 *নফল নামাজ গাইড*\n\n☀️ *ইশরাক*\nসময়: সূর্যোদয়ের ১৫-২০ মিনিট পর\nরাকাত: ২-৪ রাকাত\nফজিলত: হজ ও উমরার সওয়াব',
  '🕌 *নফল নামাজ গাইড*\n\n🌤️ *চাশত (দুহা)*\nসময়: সকাল ৯-১১টা\nরাকাত: ২-১২ রাকাত\nফজিলত: শরীরের ৩৬০ জোড়ার সদকা'
]

const sunnatAmal=[
  '🌿 *সুন্নতি আমল*\n\n☀️ *সকালের সুন্নত:*\n• ঘুম থেকে উঠে দোয়া পড়া\n• মিসওয়াক করা\n• ফজর পড়া\n• সূরা ইখলাস, ফালাক, নাস ৩ বার\n• আয়াতুল কুরসি পড়া',
  '🌿 *সুন্নতি আমল*\n\n🌙 *রাতের সুন্নত:*\n• ঘুমানোর আগে ওযু করা\n• সূরা মুলক পড়া\n• আয়াতুল কুরসি পড়া\n• ঘুমের দোয়া পড়া\n• ডান কাতে শোওয়া'
]

const muslimCountries=[
  '🌍 *মুসলিম দেশ তথ্য*\n\n🇮🇩 *ইন্দোনেশিয়া*\nসর্বাধিক মুসলিম জনসংখ্যা\nমুসলিম: ২৩ কোটি\nরাজধানী: জাকার্তা',
  '🌍 *মুসলিম দেশ তথ্য*\n\n🇵🇰 *পাকিস্তান*\nদ্বিতীয় সর্বোচ্চ মুসলিম\nমুসলিম: ২২ কোটি\nরাজধানী: ইসলামাবাদ',
  '🌍 *মুসলিম দেশ তথ্য*\n\n🇧🇩 *বাংলাদেশ*\nতৃতীয় সর্বোচ্চ মুসলিম\nমুসলিম: ১৫ কোটি+\nরাজধানী: ঢাকা'
]

function getRuqyah(){
  return '🌿 *রুকইয়া শরিয়া*\n\n📖 *বদনজর ও জাদু থেকে বাঁচার আমল:*\n\n১. সকাল-সন্ধ্যা আয়াতুল কুরসি পড়ুন\n২. সূরা ফালাক ও নাস ৩ বার পড়ুন\n৩. সূরা বাকারার শেষ ২ আয়াত পড়ুন\n৪. বিসমিল্লাহ বলে পানিতে ফুঁ দিয়ে পান করুন\n৫. কালো জিরা ব্যবহার করুন (এটা সুন্নত)\n\n⚠️ *মনে রাখুন:*\nরুকইয়া শুধু কুরআন ও হাদিস থেকে করতে হবে\n\n🤲 আল্লাহর উপর ভরসা রাখুন!\n🕌 _Hunter Bot V7.0_'
}

function getIslamicCalendar(){
  return '╭──────────────────────╮\n│  📅 *ইসলামিক ক্যালেন্ডার*  │\n╰──────────────────────╯\n\n🗓️ *'+getHijri()+'*\n\n━━━ মুহাররম ━━━\n📌 ১ মুহাররম — হিজরি নববর্ষ\n📌 ১০ মুহাররম — আশুরা (রোজা সুন্নত)\n\n━━━ রজব ━━━\n📌 ২৭ রজব — শবে মিরাজ\n\n━━━ শাবান ━━━\n📌 ১৫ শাবান — শবে বরাত\n\n━━━ রমজান ━━━\n📌 ১ রমজান — রোজা শুরু\n📌 ২১-২৯ (বিজোড়) — লাইলাতুল কদর\n📌 শেষ ১০ রাত — ইতিকাফ\n\n━━━ শাওয়াল ━━━\n📌 ১ শাওয়াল — ঈদুল ফিতর\n📌 ১-৬ শাওয়াল — ৬ রোজা\n\n━━━ জিলহজ্জ ━━━\n📌 ৯ জিলহজ — আরাফার দিন\n📌 ১০ জিলহজ — ঈদুল আযহা\n📌 ১-১৩ জিলহজ — হজ\n\n🕌 _Hunter Bot V7.0_'
}

function getShabe(){
  return '🌙 *বিশেষ রাতের তথ্য*\n\n✨ *শবে বরাত (১৫ শাবান):*\n• ভাগ্যের রাত\n• সারারাত ইবাদত করুন\n• বেশি বেশি নফল নামাজ\n\n✨ *লাইলাতুল কদর (বিজোড় রাত):*\n• হাজার মাসের চেয়ে উত্তম\n• ফেরেশতারা নেমে আসেন\n\n✨ *শবে মিরাজ (২৭ রজব):*\n• নবীজির আসমানে ভ্রমণ\n• ৫ ওয়াক্ত নামাজ ফরজ হয়\n\n🕌 _Hunter Bot V7.0_'
}

function getHajjCountdown(){
  return '🕋 *হজ কাউন্টডাউন*\n\n🗓️ হিজরি: *'+getHijri()+'*\n\n📅 হজ হয় জিলহজ মাসে\n🕋 আরাফার দিন: ৯ জিলহজ\n🎊 ঈদুল আযহা: ১০ জিলহজ\n\n🕌 *হজের মূল ধাপ:*\n১. ইহরাম বাঁধা\n২. তাওয়াফ করা\n৩. সাফা-মারওয়া সায়ী\n৪. আরাফায় অবস্থান\n৫. মুজদালিফায় রাত\n৬. শয়তানকে পাথর মারা\n৭. কোরবানি\n\n🤲 আল্লাহ সবাইকে হজ নসিব করুন!\n🕌 _Hunter Bot V7.0_'
}

// ===== EID =====
function getEidMsg(name){
  return '🌸🎀✨ ঈদ মোবারক ✨🎀🌸\n\nপ্রিয় *'+name+'*,\n\n🎊 *ঈদ মুবারক!* 🎊\n\n🌺 এই পবিত্র ঈদ হোক —\n✨ আনন্দ ও খুশিতে পরিপূর্ণ!\n💚 রহমত ও বরকতে ভরপুর!\n🌹 ভালোবাসা ও শান্তিময়!\n\n🤲 *আমিন ইয়া রাব্বুল আলামিন!*\n\n🕌 _Hunter Islamic Bot V7.0 | MM MURSALIN_'
}

// ===== JUMMA =====
const jummaMsg='╭───────────────────────╮\n│  🌟 *জুমআ মুবারক* 🌟  │\n╰───────────────────────╯\n\n🕌 *আজ পবিত্র জুমার দিন!*\n\n✦ *বিশেষ আমল:*\n📖 সূরা কাহফ তিলাওয়াত করুন\n☀️ বেশি বেশি দরুদ পড়ুন\n💧 বেশি ইস্তেগফার করুন\n🕌 জুমার নামাজ আদায় করুন\n🤲 আসর থেকে মাগরিব — দোয়া কবুলের সময়!\n\n🤲 _আল্লাহ সবার জুমা কবুল করুন। আমিন!_ 💚\n\n🕌 _Hunter Islamic Bot V7.0_'

// ===== MENU =====
function getMenu(){
  return '╔══════════════════════════════╗\n║  🕌 *HUNTER ISLAMIC BOT V7.0* 🕌 ║\n║     ✨ by MM MURSALIN ✨      ║\n╚══════════════════════════════╝\n\n💡 *যেকোনো বাক্যে লিখলেই কাজ করবে!*\n\n━━━ 🕌 নামাজ ও রোজা ━━━\n🕌 ( ঢাকা ) — সব তথ্য একসাথে\n🌙 ( ইফতার ঢাকা ) — ইফতারের সময়\n🌙 ( সেহরি ঢাকা ) — সেহরির সময়\n🧭 ( কিবলা ঢাকা ) — কিবলার দিক\n🕋 ( মক্কার সময় ) — মক্কা-মদিনা\n\n━━━ 🌍 বিশ্ব সময় ━━━\n🌍 ( বিশ্ব ) — সব দেশের সময়\n🏳️ যেকোনো দেশের নাম লিখুন\n\n━━━ 📅 তারিখ ━━━\n( আজ ) | ( সময় ) | ( হিজরি )\n( ইসলামিক ক্যালেন্ডার )\n( শবে বরাত ) | ( হজ কাউন্টডাউন )\n\n━━━ 📖 কুরআন ও হাদিস ━━━\n( হাদিস ) | ( আয়াত ) | ( জিকির )\n( আল্লাহর নাম ) — আসমাউল হুসনা\n( আয়াত পূরণ ) — গেম\n( আরবি শিখি )\n\n━━━ 🤲 দোয়া ━━━\n( ঘুমের দোয়া ) | ( খাওয়ার দোয়া )\n( বিপদের দোয়া ) | ( তওবার গাইড )\n( দোয়া কবুল ) | ( ইস্তেখারা )\n( বদনজর ) | ( রুকইয়া )\n( মানসিক কষ্ট ) | ( সফরের দোয়া )\n\n━━━ 📿 তাসবিহ ও আমল ━━━\n( সুবহানাল্লাহ ) | ( আলহামদুলিল্লাহ )\n( আল্লাহু আকবার ) | ( তাহলিল )\n( ইস্তেগফার ) | ( দরুদ )\n( আমল ) | ( রিপোর্ট ) | ( রিসেট )\n\n━━━ 📚 ইসলামিক জ্ঞান ━━━\n( ইসলামিক ইতিহাস ) | ( সাহাবিদের গল্প )\n( খলিফাদের ইতিহাস ) | ( নবীজির গুণাবলী )\n( বিশ্বের মসজিদ ) | ( মুসলিম দেশ )\n( নফল নামাজ ) | ( সুন্নতি আমল )\n( ইসলামিক ফ্যাক্ট ) | ( স্বপ্নের তাবির )\n( অনুপ্রেরণা ) | ( জান্নাতের চাবি )\n\n━━━ 🏆 গেমিফিকেশন ━━━\n( লিডারবোর্ড ) | ( পয়েন্ট )\n( স্ট্রিক ) | ( মিশন ) | ( কুইজ )\n( সাহাবি কুইজ ) | ( আয়াত পূরণ )\n( পার্সোনালিটি ) | ( ইমান চেকআপ )\n( মুড ) | ( রিপোর্ট )\n\n━━━ 🎉 বিশেষ ━━━\n( বিবাহ শুভেচ্ছা [নাম] )\n( জন্মদিন [নাম] )\n\n━━━ 🎮 মজা ━━━\n( কয়েন ) | ( ডাইস ) | ( নম্বর )\n( হিসাব ) — যেকোনো অংক\n\n━━━ 👑 Admin ━━━\n( ব্যবহারকারী ) | ( ব্লক লিস্ট )\n( ব্রডকাস্ট [বার্তা] )\n( শিডিউল [ঘন্টা]:[মিনিট] [বার্তা] )\n( বেজ [নম্বর] [ব্যাজ নাম] )\n( নোট [নম্বর] [টেক্সট] )\n( ব্লক [নম্বর] ) | ( আনব্লক [নম্বর] )\n( ঈদ সবাই ) | ( একটিভ রিপোর্ট )\n\n━━━━━━━━━━━━━━━━━━━━━━━━\n👑 Admin: MM MURSALIN\n📞 01607232497\n🕌 Hunter Islamic Bot V7.0'
}

// ===== CALCULATOR =====
// ===== SAFE CALCULATOR (বাগ ফিক্স: Function() এ strict mode, token validation যোগ) =====
function tryCalc(expr){
  const bn={'০':'0','১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9'}
  let c=expr.trim()
  Object.keys(bn).forEach(k=>{ c=c.split(k).join(bn[k]) })
  if(!c.match(/[\+\-\*\/×÷]/)) return null
  c=c.replace(/×/g,'*').replace(/÷/g,'/').replace(/x/gi,'*').replace(/X/g,'*')
  let safe=''
  for(let i=0;i<c.length;i++){
    if('0123456789+-*/.() '.indexOf(c[i])>=0) safe+=c[i]
  }
  safe=safe.trim()
  if(!safe||safe.length<3) return null
  try{
    if(!/^[\d\s\+\-\*\/\.\(\)]+$/.test(safe)) return null
    const result=new Function('"use strict"; return ('+safe+')')()
    if(typeof result!=='number'||isNaN(result)||!isFinite(result)) return null
    return {expr:expr.trim(), result:Math.round(result*10000)/10000}
  }catch(e){ return null }
}

// ===== MAIN HANDLER =====
async function handleMessage(sock, msg){
  try{
    const jid=msg.key.remoteJid
    if(!jid||jid==='status@broadcast') return
    const sender=msg.key.participant||msg.key.remoteJid
    const isGroup=jid.endsWith('@g.us')
    const msgText=(msg.message?.conversation||msg.message?.extendedTextMessage?.text||msg.message?.imageMessage?.caption||'').trim()
    if(!msgText) return
    const name=msg.pushName||'বন্ধু'
    const reply=async(text)=>{ await sock.sendMessage(jid,{text:text},{quoted:msg}) }
    addUser(sender,name)
    countMsg(sender)
    getStreak(sender)

    // block check
    if(isBlocked(sender)&&!isAdmin(sender)){
      const bd=blockedUsers[sender]
      if(bd&&bd.pending==='warn') return
      return
    }

    // bad word
    if(hasBadWord(msgText)&&!isAdmin(sender)){
      if(!blockedUsers[sender]) blockedUsers[sender]={strikes:0,name:name}
      blockedUsers[sender].strikes=(blockedUsers[sender].strikes||0)+1
      const strikes=blockedUsers[sender].strikes
      if(strikes>=3){
        blockedUsers[sender].until=new Date(Date.now()+3600000).toISOString()
        blockedUsers[sender].name=name
        saveBlocked()
        return reply('🚫 *'+name+'* তুমি ৩ বার খারাপ ভাষা ব্যবহার করেছো!\n⏳ ১ ঘন্টার জন্য ব্লক করা হলো।')
      }
      saveBlocked()
      return reply('⚠️ *'+name+'*, খারাপ ভাষা ব্যবহার করবেন না!\n⚡ সতর্কতা: '+strikes+'/3')
    }

    const t=msgText.toLowerCase()

    // ===== CALCULATOR =====
    const calc=tryCalc(msgText)
    if(calc) return reply('🧮 *হিসাব*\n\n📝 '+calc.expr+'\n\n✅ *উত্তর: '+calc.result+'*\n\n🕌 _Hunter Bot V7.0_')

    // ===== DISTRICT ALL =====
    const dist=detectDistrict(msgText)
    if(dist){
      const intent=t.includes('ইফতার')?'iftar':t.includes('সেহরি')||t.includes('সেহেরি')?'sehri':t.includes('কিবলা')||t.includes('qibla')?'kibla':t.includes('নামাজ')||t.includes('সালাত')?'prayer':'all'
      if(intent==='iftar') return reply(getIftarInfo(dist)||'❌ তথ্য পাওয়া যায়নি!')
      if(intent==='sehri') return reply(getSehriInfo(dist))
      if(intent==='kibla') return reply(getKibla(dist))
      if(intent==='prayer'){
        const d=districts[dist]; if(!d) return reply('❌ জেলা পাওয়া যায়নি!')
        const pt=getPT(d.lat,d.lng), now=new Date()
        let next='',nextTime=null
        const ps=[{n:'ফজর',t:pt.fajr},{n:'যোহর',t:pt.dhuhr},{n:'আসর',t:pt.asr},{n:'মাগরিব',t:pt.maghrib},{n:'ইশা',t:pt.isha}]
        for(const p of ps){ if(now<p.t){ next=p.n; nextTime=p.t; break } }
        if(!nextTime){ next='ফজর (আগামীকাল)'; nextTime=new Date(pt.fajr.getTime()+86400000) }
        const diff=nextTime-now, h=Math.floor(diff/3600000), m=Math.floor((diff%3600000)/60000)
        return reply('╭──────────────────────╮\n│  🕌 *'+dist+' নামাজ* 🕌  │\n╰──────────────────────╯\n\n📅 '+getDate()+'\n🗓️ '+getHijri()+'\n\n🌅 ফজর:    *'+fmt(pt.fajr)+'*\n☀️ যোহর:   *'+fmt(pt.dhuhr)+'*\n🌤️ আসর:    *'+fmt(pt.asr)+'*\n🌇 মাগরিব: *'+fmt(pt.maghrib)+'*\n🌙 ইশা:    *'+fmt(pt.isha)+'*\n\n⏳ পরবর্তী: *'+next+'* — '+h+'ঘ '+m+'মি\n🕌 _Hunter Bot V7.0_')
      }
      return reply(getDistrictAll(dist)||'❌ তথ্য পাওয়া যায়নি!')
    }

    // ===== COUNTRY TIME =====
    const country=detectCountry(msgText)
    if(country&&(t.includes('সময়')||t.includes('time')||t.includes('কটা')||t.includes('কয়টা')||t.includes('বিশ্ব'))){
      const ct=getCountryTime(country)
      if(ct) return reply(ct)
    }

    // ===== TASBIH =====
    if(t.includes('সুবহানাল্লাহ')||t==='sv'){ const c=addTasbih(sender,'subhan'); return reply('📿 *সুবহানাল্লাহ*\n\nسبحان الله\n\n🔢 গণনা: *'+c+'*\n🎯 লক্ষ্য: ৩৩ বার\n⭐ XP পেয়েছেন: +2\n\n💡 রিসেট: লিখুন ( রিসেট )\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('আলহামদুলিল্লাহ')||t==='alh'){ const c=addTasbih(sender,'alham'); return reply('📿 *আলহামদুলিল্লাহ*\n\nالحمد لله\n\n🔢 গণনা: *'+c+'*\n🎯 লক্ষ্য: ৩৩ বার\n⭐ XP: +2\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('আল্লাহু আকবার')||t==='aak'){ const c=addTasbih(sender,'akbar'); return reply('📿 *আল্লাহু আকবার*\n\nالله أكبر\n\n🔢 গণনা: *'+c+'*\n🎯 লক্ষ্য: ৩৪ বার\n⭐ XP: +2\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('রিসেট')&&!isAdmin(sender)){ resetTasbih(sender); return reply('🔄 তাসবিহ রিসেট হয়েছে!\n🕌 _Hunter Bot V7.0_') }

    // ===== ISTIGHFAR =====
    if(t.includes('ইস্তেগফার')||t.includes('আস্তাগফিরুল্লাহ')||t.includes('istighfar')){
      const c=addIstighfar(sender)
      return reply('🤲 *আস্তাগফিরুল্লাহ*\n\nأستغفر الله\n\n📊 আজকের গণনা: *'+c+'/১০০*\n⭐ XP: +3\n\n'+getDailyMissions(sender).split('\n')[0]+'\n🕌 _Hunter Bot V7.0_')
    }

    // ===== DAROOD =====
    if(t.includes('দরুদ')||t.includes('সাল্লাল্লাহু')||t.includes('darud')){
      const c=addDarood(sender)
      return reply('🌹 *দরুদ শরীফ*\n\nআল্লাহুম্মা সাল্লি আলা মুহাম্মাদ...\n\n📊 আজকের গণনা: *'+c+'/১০০*\n⭐ XP: +3\n🕌 _Hunter Bot V7.0_')
    }

    // ===== TAHLIL =====
    if(t.includes('তাহলিল')||t.includes('লা ইলাহা')||t.includes('tahlil')){
      const c=addTahlil(sender)
      return reply('📿 *লা ইলাহা ইল্লাল্লাহ*\n\nلا إله إلا الله\n\n📊 গণনা: *'+c+'*\n⭐ XP: +2\n🕌 _Hunter Bot V7.0_')
    }

    // ===== AMAL =====
    if(t.includes('আমল')&&!t.includes('সুন্নতি')){
      const aml=getAmal(sender), tsb=getTasbih(sender)
      return reply('╭──────────────────────╮\n│  📊 *আজকের আমল* 📊  │\n╰──────────────────────╯\n\n📅 '+getDate()+'\n\n📿 *তাসবিহ:*\nসুবহানাল্লাহ: '+tsb.subhan+'/৩৩\nআলহামদুলিল্লাহ: '+tsb.alham+'/৩৩\nআল্লাহু আকবার: '+tsb.akbar+'/৩৪\n\n🤲 *জিকির:*\nইস্তেগফার: '+aml.istighfar+'/১০০\nদরুদ: '+aml.darood+'/১০০\nতাহলিল: '+(aml.tahlil||0)+'\n\n🕌 _Hunter Bot V7.0_')
    }

    // ===== DATE/TIME =====
    if(t==='আজ'||t==='আজকে'||t==='today'||t.includes('আজকের তারিখ')){ return reply('📅 *'+getDate()+'*\n🗓️ *'+getHijri()+'*\n🕐 *এখন: '+getTime()+'*\n\n'+getGreeting()+'\n🕌 _Hunter Bot V7.0_') }
    if(t==='সময়'||t==='time'||t.includes('কয়টা বাজে')||t.includes('কটা বাজে')){ return reply('🕐 *এখন: '+getTime()+'*\n📅 *'+getDate()+'*\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('হিজরি')){ return reply('🗓️ *হিজরি তারিখ:* '+getHijri()+'\n📅 ইংরেজি: '+new Date().toLocaleDateString('en-GB')+'\n🕌 _Hunter Bot V7.0_') }

    // ===== WORLD TIME =====
    if(t.includes('বিশ্ব')||t.includes('world')||t.includes('সব দেশ')){ return reply(getWorldTime()) }
    if(country){ const ct=getCountryTime(country); if(ct) return reply(ct) }
    if(t.includes('মক্কার সময়')||t.includes('মক্কা মদিনা')||t.includes('মক্কার সময়')){ return reply(getMakkahTime()) }

    // ===== KIBLA =====
    if(t.includes('কিবলা')||t.includes('qibla')){ const d=detectDistrict(msgText)||'ঢাকা'; return reply(getKibla(d)) }

    // ===== QUIZ =====
    if(t.includes('কুইজ')||t==='quiz'){
      const q=getRandom(islamicQuiz)
      quizSessions[sender]={q:q,time:Date.now()}
      const opts=q.opts.map((o,i)=>String.fromCharCode(65+i)+') '+o).join('\n')
      return reply('╭──────────────────────╮\n│  ❓ *ইসলামিক কুইজ* ❓  │\n╰──────────────────────╯\n\n❓ *প্রশ্ন:*\n'+q.q+'\n\n'+opts+'\n\n⏳ ৩০ সেকেন্ডের মধ্যে উত্তর দিন!\n🕌 _Hunter Bot V7.0_')
    }

    // quiz answer
    if(quizSessions[sender]){
      const qs=quizSessions[sender]
      if(Date.now()-qs.time<30000){
        const ans=msgText.trim().toUpperCase()
        const idx=ans.charCodeAt(0)-65
        if(idx>=0&&idx<qs.q.opts.length){
          const chosen=qs.q.opts[idx]
          delete quizSessions[sender]
          if(chosen===qs.q.a){ addXP(sender,20); return reply('✅ *সঠিক উত্তর!*\n\n🎯 '+qs.q.q+'\n✨ উত্তর: *'+qs.q.a+'*\n\n🏆 +20 XP পেয়েছেন!\n\n💡 আরো কুইজ: লিখুন ( কুইজ )\n🕌 _Hunter Bot V7.0_') }
          else return reply('❌ *ভুল উত্তর!*\n\n🎯 সঠিক উত্তর: *'+qs.q.a+'*\n\n💡 আবার চেষ্টা: লিখুন ( কুইজ )\n🕌 _Hunter Bot V7.0_')
        }
      } else delete quizSessions[sender]
    }

    // ===== SAHABI QUIZ =====
    if(t.includes('সাহাবি কুইজ')){
      const q=getRandom(islamicQuiz.filter(q=>q.q.includes('সাহাবি')||q.q.includes('রাঃ')))
      if(!q) return reply('❓ সাহাবি কুইজ: লিখুন ( কুইজ ) সাধারণ কুইজ খেলতে')
      quizSessions[sender]={q:q,time:Date.now()}
      const opts=q.opts.map((o,i)=>String.fromCharCode(65+i)+') '+o).join('\n')
      return reply('╭──────────────────────╮\n│  🌟 *সাহাবি কুইজ* 🌟  │\n╰──────────────────────╯\n\n❓ '+q.q+'\n\n'+opts+'\n\n⏳ ৩০ সেকেন্ডে উত্তর দিন!\n🕌 _Hunter Bot V7.0_')
    }

    // ===== VERSE GAME =====
    if(t.includes('আয়াত পূরণ')){
      const vg=getRandom(verseGames)
      quizSessions[sender+'_verse']={v:vg,time:Date.now()}
      return reply('╭──────────────────────╮\n│  📖 *আয়াত পূরণ* 📖  │\n╰──────────────────────╯\n\n📖 আয়াত সম্পূর্ণ করুন:\n\n*"'+vg.start+' ____"*\n\n💡 힌트: '+vg.hint+'\n\n⏳ ৩০ সেকেন্ডে উত্তর দিন!\n🕌 _Hunter Bot V7.0_')
    }
    if(quizSessions[sender+'_verse']){
      const vs=quizSessions[sender+'_verse']
      if(Date.now()-vs.time<30000&&msgText.toLowerCase().includes(vs.v.answer.toLowerCase())){
        delete quizSessions[sender+'_verse']
        addXP(sender,15)
        return reply('✅ *সঠিক!*\n\n📖 *"'+vs.v.start+' '+vs.v.answer+'"*\n\n🏆 +15 XP!\n\n💡 আরো: লিখুন ( আয়াত পূরণ )\n🕌 _Hunter Bot V7.0_')
      }
    }

    // ===== HADITH/AYAT/DHIKR =====
    if(t.includes('হাদিস')||t==='hadith'){ addXP(sender,5); return reply(getRandom(hadiths)+'\n\n⭐ +5 XP\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('আয়াত')&&!t.includes('পূরণ')){ return reply(getRandom(quranAyats)+'\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('জিকির')||t==='dhikr'){ return reply(getRandom(dhikrList)+'\n\n🕌 _Hunter Bot V7.0_') }

    // ===== DOAS =====
    for(const [key,val] of duaMap){
      if(t.includes(key.toLowerCase())){ addXP(sender,5); return reply(val+'\n\n⭐ +5 XP\n🕌 _Hunter Bot V7.0_') }
    }

    // ===== KNOWLEDGE =====
    if(t.includes('ইসলামিক ইতিহাস')||t.includes('ইতিহাস')){ return reply(getRandom(islamicHistory)+'\n\n💡 আরো: লিখুন ( ইসলামিক ইতিহাস )\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('অনুপ্রেরণা')||t.includes('motivation')){ return reply(getRandom(motivations)+'\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('সাহাবিদের গল্প')||t.includes('সাহাবি')){ return reply(getRandom(sahabaStories)+'\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('খলিফাদের ইতিহাস')||t.includes('খলিফা')){ return reply(getRandom(khalifaHistory)+'\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('নবীজির গুণ')||t.includes('নবীজি')||t.includes('সিরাত')){ return reply(getRandom(nabijiInfo)+'\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('বিশ্বের মসজিদ')||t.includes('বিখ্যাত মসজিদ')){ return reply(getRandom(mosqueHistory)+'\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('মুসলিম দেশ')){ return reply(getRandom(muslimCountries)+'\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('নফল নামাজ')){ return reply(getRandom(nofol)+'\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('সুন্নতি আমল')||t.includes('সুন্নত')){ return reply(getRandom(sunnatAmal)+'\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('ইসলামিক ফ্যাক্ট')||t.includes('fact')){ return reply(getRandom(islamicFacts)+'\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('স্বপ্নের তাবির')||t.includes('স্বপ্ন')){ return reply(getRandom(dreamTafsir)+'\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('আল্লাহর নাম')||t.includes('আসমাউল')){ return reply('╭──────────────────────╮\n│  📿 *আসমাউল হুসনা*  │\n╰──────────────────────╯\n\n'+getRandom(asmaul.map(a=>'✨ *'+a.n+'*\n🔤 '+a.a+'\n💎 '+a.m))+'\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('আরবি শিখি')||t.includes('arabic')){ const w=arabicWords[arabicIndex%arabicWords.length]; arabicIndex++; return reply('📚 *আজকের আরবি*\n\n🔤 *'+w.w+'*\n🔊 *'+w.b+'*\n💎 *'+w.m+'*\n\n💡 আরো: লিখুন ( আরবি শিখি )\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('জান্নাতের চাবি')){ return reply(getJannatKey()) }
    if(t.includes('দোয়া কবুল')){ return reply(getDuaKabul()) }
    if(t.includes('তওবার গাইড')||t.includes('তওবা')){ return reply(getTawbaGuide()) }
    if(t.includes('রুকইয়া')){ return reply(getRuqyah()) }
    if(t.includes('ইসলামিক ক্যালেন্ডার')||t.includes('calendar')){ return reply(getIslamicCalendar()) }
    if(t.includes('শবে বরাত')||t.includes('শবে কদর')||t.includes('লাইলাতুল')){ return reply(getShabe()) }
    if(t.includes('হজ কাউন্টডাউন')||t.includes('হজ')){ return reply(getHajjCountdown()) }

    // ===== GAMIFICATION =====
    if(t.includes('লিডারবোর্ড')||t.includes('top')||t.includes('সেরা')){ return reply(getLeaderboard()) }
    if(t.includes('পয়েন্ট')||t.includes('xp')||t.includes('লেভেল')){ const p=getPoints(sender); return reply('╭──────────────────────╮\n│  🏆 *আমার পয়েন্ট* 🏆  │\n╰──────────────────────╯\n\n🏆 *XP:* '+p.xp+'\n📊 *লেভেল:* '+p.level+'\n🎖️ *উপাধি:* '+p.title+'\n\n💡 লিখুন ( লিডারবোর্ড )\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('স্ট্রিক')||t.includes('streak')){ const s=getStreak(sender); return reply('🔥 *স্ট্রিক: '+s.count+' দিন*\n\n📊 সর্বোচ্চ: *'+s.max+' দিন*\n\n💡 প্রতিদিন মেসেজ করলে স্ট্রিক বাড়ে!\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('মিশন')||t.includes('mission')){ return reply(getDailyMissions(sender)) }
    if(t.includes('প্রোফাইল')||t==='profile'||t.includes('আমার তথ্য')){ return reply(getProfile(sender)) }
    if(t.includes('রিপোর্ট')||t.includes('report')){ return reply(getWeeklyReport(sender)) }
    if(t.includes('পার্সোনালিটি')||t.includes('personality')){ return reply(getPersonalityTest(sender)) }
    if(t.includes('ইমান চেকআপ')||t.includes('iman')){ return reply(getImanCheckup(sender)) }
    if(t.includes('মুড')||t.includes('mood')){
      return reply('🌈 *মুড ট্র্যাকার*\n\nআজ কেমন লাগছে?\n\nমন ভালো থাকলে: আলহামদুলিল্লাহ!\nমন খারাপ থাকলে: আল্লাহর কাছে দোয়া করুন।\n\n🤲 *দোয়া:*\nআল্লাহুম্মা আন্তা রাব্বি লা ইলাহা ইল্লা আন্তা...\n\n🌟 আল্লাহ সবসময় আপনার সাথে আছেন!\n🕌 _Hunter Bot V7.0_')
    }

    // ===== SPECIAL =====
    if(t.includes('বিবাহ শুভেচ্ছা')){
      const parts=msgText.split(' '); const nm=parts.slice(2).join(' ')||'বন্ধু'
      return reply(getMarriageMsg(nm))
    }
    if(t.includes('জন্মদিন')){
      const parts=msgText.split(' '); const nm=parts.slice(1).join(' ')||'বন্ধু'
      return reply(getBirthdayMsg(nm))
    }

    // ===== FUN =====
    if(t.includes('কয়েন')){ return reply('🪙 *কয়েন টস!*\n\n'+(Math.random()<0.5?'✅ *হেড!*':'❌ *টেইল!*')+'\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('ডাইস')){ return reply('🎲 *ডাইস রোল!*\n\n🔢 *'+Math.floor(Math.random()*6+1)+'*\n\n🕌 _Hunter Bot V7.0_') }
    if(t.includes('নম্বর')){ return reply('🔢 *র‍্যান্ডম নম্বর:*\n\n*'+Math.floor(Math.random()*100+1)+'*\n\n🕌 _Hunter Bot V7.0_') }

    // ===== ADMIN COMMANDS =====
    if(isAdmin(sender)){

      // broadcast
      if(t.startsWith('ব্রডকাস্ট ')){
        const bMsg=msgText.slice('ব্রডকাস্ট '.length)
        let count=0
        for(const jid of Object.keys(savedUsers)){
          try{ await sock.sendMessage(jid,{text:'📢 *ব্রডকাস্ট:*\n\n'+bMsg+'\n\n🕌 _Hunter Bot V7.0_'}); count++ }catch(e){}
          await new Promise(r=>setTimeout(r,500))
        }
        return reply('✅ ব্রডকাস্ট পাঠানো হয়েছে!\n📊 মোট: '+count+' জনকে')
      }

      // schedule
      if(t.startsWith('শিডিউল ')){
        const parts=msgText.slice('শিডিউল '.length).split(' ')
        const timePart=parts[0], schMsg=parts.slice(1).join(' ')
        const [hh,mm]=timePart.split(':').map(Number)
        if(!isNaN(hh)&&!isNaN(mm)&&schMsg){
          const key='sch_'+Date.now()
          scheduleData[key]={hour:hh,minute:mm,message:schMsg,sent:false}
          saveSchedule()
          return reply('✅ শিডিউল সেট হয়েছে!\n⏰ সময়: '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+'\n📝 বার্তা: '+schMsg)
        }
        return reply('❌ ফরম্যাট: শিডিউল ঘন্টা:মিনিট বার্তা\nযেমন: শিডিউল 08:00 সুপ্রভাত')
      }

      // eid
      if(t.includes('ঈদ সবাই')){
        let count=0
        for(const [jid,u] of Object.entries(savedUsers)){
          try{ await sock.sendMessage(jid,{text:getEidMsg(u.name)}); count++ }catch(e){}
          await new Promise(r=>setTimeout(r,600))
        }
        return reply('🎉 ঈদের বার্তা পাঠানো হয়েছে!\n📊 মোট: '+count+' জনকে')
      }

      // block
      if(t.startsWith('ব্লক ')){
        const num=msgText.slice('ব্লক '.length).trim().replace(/[^0-9]/g,'')
        let targetJid=null
        for(const jid of Object.keys(savedUsers)){ if(jid.includes(num)){ targetJid=jid; break } }
        if(targetJid){
          blockedUsers[targetJid]={name:savedUsers[targetJid]?.name||'Unknown',until:new Date(Date.now()+86400000).toISOString(),strikes:3}
          saveBlocked()
          return reply('🚫 ব্লক করা হয়েছে!\n👤 '+savedUsers[targetJid]?.name+' ('+num+')')
        }
        return reply('❌ ইউজার পাওয়া যায়নি!')
      }

      // unblock
      if(t.startsWith('আনব্লক ')){
        const num=msgText.slice('আনব্লক '.length).trim().replace(/[^0-9]/g,'')
        let targetJid=null
        for(const jid of Object.keys(blockedUsers)){ if(jid.includes(num)){ targetJid=jid; break } }
        if(targetJid){
          delete blockedUsers[targetJid]; saveBlocked()
          return reply('✅ আনব্লক করা হয়েছে!')
        }
        return reply('❌ ব্লক লিস্টে নেই!')
      }

      // block list
      if(t.includes('ব্লক লিস্ট')){
        const list=Object.entries(blockedUsers)
        if(list.length===0) return reply('✅ এখন কেউ ব্লক নেই!')
        const lines=list.map((b,i)=>(i+1)+'. *'+b[1].name+'* | '+b[0].replace('@s.whatsapp.net','').replace('@lid','')).join('\n')
        return reply('🚫 *ব্লক লিস্ট* ('+list.length+' জন)\n\n'+lines)
      }

      // badge
      if(t.startsWith('বেজ ')){
        const parts=msgText.slice('বেজ '.length).split(' ')
        const num=parts[0].replace(/[^0-9]/g,''), badge=parts.slice(1).join(' ')
        let targetJid=null
        for(const jid of Object.keys(savedUsers)){ if(jid.includes(num)){ targetJid=jid; break } }
        if(targetJid&&badge){ savedUsers[targetJid].customBadge=badge; saveUsers(); return reply('✅ ব্যাজ সেট হয়েছে!\n👤 '+savedUsers[targetJid].name+'\n🎖️ '+badge) }
        return reply('❌ ফরম্যাট: বেজ [নম্বর] [ব্যাজ নাম]')
      }

      // note
      if(t.startsWith('নোট ')){
        const parts=msgText.slice('নোট '.length).split(' ')
        const num=parts[0].replace(/[^0-9]/g,''), noteText=parts.slice(1).join(' ')
        let targetJid=null
        for(const jid of Object.keys(savedUsers)){ if(jid.includes(num)){ targetJid=jid; break } }
        if(targetJid&&noteText){
          if(!notesData[targetJid]) notesData[targetJid]=[]
          notesData[targetJid].push({text:noteText,date:new Date().toISOString()})
          saveNotes()
          return reply('📋 নোট যোগ হয়েছে!\n👤 '+savedUsers[targetJid].name+'\n📝 '+noteText)
        }
        return reply('❌ ফরম্যাট: নোট [নম্বর] [টেক্সট]')
      }

      // active report
      if(t.includes('একটিভ রিপোর্ট')){
        const total=Object.keys(savedUsers).length
        const blocked=Object.keys(blockedUsers).length
        const now=new Date()
        const active=Object.values(savedUsers).filter(u=>{ const ls=new Date(u.lastSeen||0); return (now-ls)<86400000 }).length
        return reply('╭──────────────────────╮\n│  📊 *Admin রিপোর্ট*  │\n╰──────────────────────╯\n\n👥 মোট ইউজার: '+total+'\n✅ আজ একটিভ: '+active+'\n🚫 ব্লক: '+blocked+'\n⏱️ আপটাইম: '+getUptime()+'\n\n🕌 _Hunter Bot V7.0_')
      }

      // users
      if(t.includes('ব্যবহারকারী')){
        const list=Object.entries(savedUsers).slice(-10)
        const lines=list.map((u,i)=>(i+1)+'. *'+u[1].name+'* | '+u[0].replace('@s.whatsapp.net','').replace('@lid','')+' | মেসেজ: '+(u[1].msgCount||0)).join('\n')
        return reply('👥 *শেষ ১০ ইউজার*\n\n'+lines+'\n\n📊 মোট: '+Object.keys(savedUsers).length+' জন')
      }

      // reset tasbih (admin)
      if(t.startsWith('রিসেট ')&&isAdmin(sender)){
        const num=msgText.slice('রিসেট '.length).trim().replace(/[^0-9]/g,'')
        let targetJid=null
        for(const jid of Object.keys(savedUsers)){ if(jid.includes(num)){ targetJid=jid; break } }
        if(targetJid){ resetTasbih(targetJid); return reply('✅ '+savedUsers[targetJid].name+' এর তাসবিহ রিসেট হয়েছে!') }
      }
    }

    // ===== MENU =====
    if(t.includes('মেনু')||t.includes('menu')||t==='help'||t==='হেল্প'||t.includes('হেলপ')||t.includes('কি কি')||t.includes('কমান্ড')){ return reply(getMenu()) }

    // ===== BOT INFO =====
    if(t.includes('বট')||t.includes('bot')){
      return reply('╭──────────────────────╮\n│  🤖 *Hunter Bot Info*  │\n╰──────────────────────╯\n\n🏷️ *নাম:* Hunter Islamic Bot\n📦 *ভার্সন:* V7.0\n👑 *Developer:* MM MURSALIN\n📞 *Contact:* 01607232497\n\n👥 মোট ইউজার: '+Object.keys(savedUsers).length+'\n⏱️ আপটাইম: '+getUptime()+'\n📅 '+getDate()+'\n\n💡 লিখুন ( মেনু ) সব ফিচার দেখতে\n🕌 _Hunter Bot V7.0_')
    }

    // ===== GREETING =====
    if(t.includes('সালাম')||t.includes('assalamu')||t.startsWith('আস-সালাম')){
      return reply('ওয়ালাইকুমুস সালাম ওয়া রাহমাতুল্লাহি ওয়া বারাকাতুহ! 🤲\n\n'+getGreeting()+'\n\n💡 লিখুন ( মেনু ) সব ফিচার দেখতে\n🕌 _Hunter Bot V7.0_')
    }

    // no match — if not admin, don't respond to random messages

  }catch(err){ console.error('Message handler error:',err) }
}

// ===== REMINDERS =====
function startReminder(sock){
  let jummaGreet={}, morningMsg={}, nightMsg={}, tahajjudMsg={}
  setInterval(async()=>{
    try{
      const now=new Date(), h=now.getHours(), m=now.getMinutes(), day=now.getDay()
      const dk=now.toDateString()

      // Jumma
      if(day===5&&h===8&&m===0&&!jummaGreet[dk]){
        jummaGreet[dk]=true
        for(const jid of Object.keys(savedUsers)){ try{ await sock.sendMessage(jid,{text:jummaMsg}) }catch(e){} await new Promise(r=>setTimeout(r,500)) }
      }

      // Morning motivation 7am
      if(h===7&&m===0&&!morningMsg[dk]){
        morningMsg[dk]=true
        const mot=getRandom(motivations)
        for(const jid of Object.keys(savedUsers)){ try{ await sock.sendMessage(jid,{text:'🌅 *সুপ্রভাত!*\n\n'+mot+'\n\n🕌 _Hunter Bot V7.0_'}) }catch(e){} await new Promise(r=>setTimeout(r,500)) }
      }

      // Night reminder 10pm
      if(h===22&&m===0&&!nightMsg[dk]){
        nightMsg[dk]=true
        const nm='🌙 *রাতের রিমাইন্ডার*\n\nঘুমানোর আগে পড়ুন:\n\n🤲 আয়াতুল কুরসি\n🤲 সূরা ইখলাস ৩ বার\n🤲 সূরা ফালাক ৩ বার\n🤲 সূরা নাস ৩ বার\n🤲 ঘুমের দোয়া\n\n_শুভ রাত্রি!_ 🌙\n\n🕌 _Hunter Bot V7.0_'
        for(const jid of Object.keys(savedUsers)){ try{ await sock.sendMessage(jid,{text:nm}) }catch(e){} await new Promise(r=>setTimeout(r,500)) }
      }

      // Tahajjud 3am
      if(h===3&&m===0&&!tahajjudMsg[dk]){
        tahajjudMsg[dk]=true
        const tm='🌅 *তাহাজ্জুদের সময়!*\n\n🤲 উঠুন, ওযু করুন!\nআল্লাহর দরবারে হাত তুলুন!\n\n_এখন দোয়া কবুল হয়!_ ✨\n\n🕌 _Hunter Bot V7.0_'
        for(const jid of Object.keys(savedUsers)){ try{ await sock.sendMessage(jid,{text:tm}) }catch(e){} await new Promise(r=>setTimeout(r,500)) }
      }

      // Schedule — বাগ ফিক্স: প্রতিদিন রিসেট হবে
      for(const [key,sch] of Object.entries(scheduleData)){
        const sentToday=sch.sentDate===dk
        if(!sentToday&&sch.hour===h&&sch.minute===m){
          scheduleData[key].sentDate=dk; saveSchedule()
          for(const jid of Object.keys(savedUsers)){
            try{ await sock.sendMessage(jid,{text:'📅 *শিডিউল বার্তা:*\n\n'+sch.message+'\n\n🕌 _Hunter Bot V7.0_'}) }catch(e){}
            await new Promise(r=>setTimeout(r,500))
          }
        }
      }

      // Prayer notification — বাগ ফিক্স: প্রতিদিন রিসেট হবে
      const pKey=dk+':'+h+':'+m
      if(notifiedPrayers[pKey]) return
      const pt=getPT(23.8103,90.4125)
      const prayers=[{n:'ফজর',t:pt.fajr,e:'🌅'},{n:'যোহর',t:pt.dhuhr,e:'☀️'},{n:'আসর',t:pt.asr,e:'🌤️'},{n:'মাগরিব',t:pt.maghrib,e:'🌇'},{n:'ইশা',t:pt.isha,e:'🌙'}]
      for(const p of prayers){
        if(p.t.getHours()===h&&p.t.getMinutes()===m){
          notifiedPrayers[pKey]=true
          const pMsg=p.e+' *'+p.n+' নামাজের সময় হয়েছে!*\n\n🕐 সময়: '+fmt(p.t)+'\n\n🤲 আল্লাহ কবুল করুন। আমিন!\n\n💡 লিখুন ( ঢাকা ) সব ওয়াক্তের সময়\n🕌 _Hunter Bot V7.0_'
          for(const jid of Object.keys(savedUsers)){
            try{ await sock.sendMessage(jid,{text:pMsg}) }catch(e){}
            await new Promise(r=>setTimeout(r,500))
          }
        }
      }
    }catch(e){ console.error('Reminder error:',e) }
  }, 60000)
}

// ===== MAIN =====
async function startBot(){
  const { state, saveCreds } = await useMultiFileAuthState('auth_info')
  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    browser: ['Hunter Islamic Bot', 'Chrome', '1.0']
  })

  sock.ev.on('connection.update', async(update)=>{
    const { connection, lastDisconnect, qr } = update
    if(qr){ console.log('\n📱 QR স্ক্যান করুন:\n'); qrcode.generate(qr, { small: true }) }
    if(connection==='close'){
      const reason=lastDisconnect?.error?.output?.statusCode
      console.log('🔌 সংযোগ বিচ্ছিন্ন! কারণ:',reason)
      if(reason!==DisconnectReason.loggedOut){ console.log('🔄 পুনরায় সংযোগ হচ্ছে...'); setTimeout(startBot,3000) }
      else{ console.log('❌ লগ আউট হয়েছে! auth_info মুছুন।') }
    }
    if(connection==='open'){
      console.log('\n✅ Hunter Islamic Bot V7.0 চালু হয়েছে!')
      console.log('👑 Developer: MM MURSALIN')
      console.log('📞 Contact: 01607232497')
      console.log('👥 মোট ইউজার:',Object.keys(savedUsers).length)
      startReminder(sock)
    }
  })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('messages.upsert', async({ messages, type })=>{
    if(type!=='notify') return
    for(const msg of messages){
      if(!msg.message||msg.key.fromMe) continue
      await handleMessage(sock, msg)
    }
  })
}

startBot()
