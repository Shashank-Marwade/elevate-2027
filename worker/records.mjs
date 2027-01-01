// Shared validation for original Elevate JSON exports and individual edits.
// No schema conversion is needed because the portable app preserves the record keys.
export const MAX_RECORD_BYTES = 65_000;
export const MAX_BACKUP_BYTES = 8_000_000;
const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
const validDate = value => /^2027-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value + "T00:00:00Z").toISOString().slice(0,10) === value;
export function validKey(key){
  if(typeof key!=="string" || key.length>130)return false;
  if(key.startsWith("day:"))return validDate(key.slice(4));
  return /^(month:2027-(0[1-9]|1[0-2])|goal:[\w-]+|savings:[\w-]+|settings)$/.test(key);
}
export function validateRecord(key,value){
  if(!validKey(key)||!isObject(value)||new TextEncoder().encode(JSON.stringify(value)).length>MAX_RECORD_BYTES)return false;
  if(key.startsWith("day:")){
    if(value.habits!==undefined&&!isObject(value.habits))return false;
    for(const k of ["careerMinutes","englishMinutes","activityMinutes","applications","contacts","mood"])if(value[k]!==undefined&&(!Number.isFinite(value[k])||value[k]<0))return false;
    for(const k of ["notes","wins","tomorrow"])if(value[k]!==undefined&&typeof value[k]!=="string")return false;
    if(value.affirmations!==undefined&&!isObject(value.affirmations))return false;
  }
  if(key.startsWith("month:")&&(!Array.isArray(value.scores)||value.scores.length!==7||value.scores.some(n=>!Number.isFinite(n)||n<1||n>10)))return false;
  if(key.startsWith("savings:")&&(!validDate(value.date)||typeof value.amount!=="number"||!Number.isFinite(value.amount)))return false;
  if(key.startsWith("goal:custom-")&&(typeof value.title!=="string"||typeof value.id!=="string"||key!=="goal:custom-"+value.id||!["Goal","Need","Want"].includes(value.type)||!Number.isFinite(value.progress)||value.progress<0||value.progress>100))return false;
  if(key.startsWith("goal:plan-")&&(!Array.isArray(value.steps)||value.steps.some(s=>!isObject(s)||typeof s.id!=="string"||typeof s.text!=="string")||typeof value.name!=="string"||typeof value.desc!=="string"))return false;
  if(key==="settings"){
    if(value.monthlyFocus!==undefined&&(!Array.isArray(value.monthlyFocus)||value.monthlyFocus.length!==12||value.monthlyFocus.some(x=>typeof x!=="string")))return false;
    if(value.affirmations!==undefined){
      const a=value.affirmations;
      if(!isObject(a)||!Array.isArray(a.morning)||!Array.isArray(a.night)||[...a.morning,...a.night].some(s=>typeof s!=="string")||typeof a.morningEnabled!=="boolean"||typeof a.nightEnabled!=="boolean")return false;
    }
  }
  return true;
}
export function parseBackup(input){
 if(!isObject(input))throw new Error("Backup must be an object exported from Elevate.");
 const rows=Object.entries(input);
 if(rows.length>2000)throw new Error("Backup contains too many records.");
 if(new TextEncoder().encode(JSON.stringify(input)).length>MAX_BACKUP_BYTES)throw new Error("Backup exceeds 8 MB.");
 for(const [key,value] of rows)if(!validateRecord(key,value))throw new Error("Invalid record: "+key);
 return rows;
}
