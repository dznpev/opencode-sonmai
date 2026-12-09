const fs=require("fs");
const p=fs.readFileSync("dist/gui-experimental.cjs","utf8");
const i=p.indexOf("data-sonmai");
console.log(JSON.stringify(p.slice(Math.max(0,i-900), i+1500)));
