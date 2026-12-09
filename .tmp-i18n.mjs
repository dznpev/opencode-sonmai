import fs from "node:fs"
const files = []
function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=d+"/"+e.name; if(e.isDirectory())walk(p); else if(/\.(ts|tsx)$/.test(e.name)&&!e.name.endsWith(".test.ts"))files.push(p)}}
walk("src")
const keys = new Set()
for (const f of files) {
  const t = fs.readFileSync(f,"utf8")
  const re = /ctx\.t\(\s*"([^"]+)"/g
  let m
  while((m=re.exec(t))) keys.add(m[1])
  const re2 = /ctx\.t\(\s*`([^`]+)`/g
  while((m=re2.exec(t))) keys.add(m[1])
}
const en = fs.readFileSync("src/gui/i18n/en.ts","utf8")
const vi = fs.readFileSync("src/gui/i18n/vi.ts","utf8")
const enKeys = new Set([...en.matchAll(/^\s*(?:"([^"]+)"|([a-zA-Z]+)):/gm)].map(m=>m[1]??m[2]))
const viKeys = new Set([...vi.matchAll(/^\s*(?:"([^"]+)"|([a-zA-Z]+)):/gm)].map(m=>m[1]??m[2]))
console.log("used keys:", keys.size)
console.log("MISSING in en:", [...keys].filter(k=>!enKeys.has(k)))
console.log("MISSING in vi:", [...keys].filter(k=>!viKeys.has(k)))
console.log("unused en keys:", [...enKeys].filter(k=>!keys.has(k)))
