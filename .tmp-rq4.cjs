const fs=require("fs");
const p=fs.readFileSync("dist/gui-experimental.cjs","utf8");
for (const needle of ["data-sonmai", "setAttribute"]) {
  let i=0, c=0;
  while((i=p.indexOf(needle,i))>=0 && c<12){
    const s=p.slice(Math.max(0,i-600), i+900);
    if (s.includes("setAttribute") || s.includes("removeAttribute") || s.includes("createPointerLayer") || s.includes("documentElement")) {
      console.log("=== "+needle+" @"+i+" ===");
      console.log(JSON.stringify(s));
      console.log();
    }
    i+=needle.length; c++;
  }
}
