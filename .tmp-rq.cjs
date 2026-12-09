const p=require("fs").readFileSync("dist/gui-experimental.cjs","utf8");
console.log("reads:", p.includes("readFile"), "client.rpc:", p.includes("client.rpc"), "pick:", p.includes("desktop.pick"), "maxBytes:", p.includes("maxBytes"));
const re = /require\((["'`])([^"'`]+)\1\)/g; let m, s=new Set();
while((m=re.exec(p))) s.add(m[2]);
console.log([...s]);
