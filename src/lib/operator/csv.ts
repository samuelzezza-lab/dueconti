export function parseCsvDate(value:string):string|null{
 const v=value.trim();
 if(v.length===10&&v[4]==="-"&&v[7]==="-"){
  const [y,m,day]=v.split("-").map(Number);
  const d=new Date(y,m-1,day);
  return d.getFullYear()===y&&d.getMonth()+1===m&&d.getDate()===day?v:null;
 }
 const match=v.match(/^(\d{1,2})[\/. -](\d{1,2})[\/. -](\d{4})$/);
 if(!match)return null;
 const day=match[1].padStart(2,"0"),month=match[2].padStart(2,"0"),year=match[3];
 const iso=year+"-"+month+"-"+day;
 const d=new Date(Number(year),Number(month)-1,Number(day));
 return d.getFullYear()===Number(year)&&d.getMonth()+1===Number(month)&&d.getDate()===Number(day)?iso:null;
}
export function parseCsvMoney(value:string):number{
 let v=value.trim().replace(/[€\s]/g,"").replace(/−/g,"-");
 if(v.includes(",")&&v.includes(".")){
  if(v.lastIndexOf(",")>v.lastIndexOf("."))v=v.replace(/\./g,"").replace(",",".");
  else v=v.replace(/,/g,"");
 }else if(v.includes(","))v=v.replace(",",".");else if(v.includes(".")){const groups=v.split(".");if(groups[0].length>=1&&groups[0].length<=3&&groups.slice(1).every(part=>part.length===3&&Number.isInteger(Number(part))))v=groups.join("");}
 const n=Number(v);
 return Number.isFinite(n)?Math.round(n*100):0;
}
export function parseCsvRows(text:string):string[][]{
 const clean=text.replace(/^\uFEFF/,"");
 const sample=clean.split(/\r?\n/,1)[0]||"";
 const delimiter=[";",",","\t"].sort((a,b)=>sample.split(b).length-sample.split(a).length)[0];
 const rows:string[][]=[];let row:string[]=[];let cell="";let quoted=false;
 for(let i=0;i<clean.length;i++){
  const ch=clean[i];
  if(ch==='"'){
   if(quoted&&clean[i+1]==='"'){cell+='"';i++;}
   else quoted=!quoted;
  }else if(ch===delimiter&&!quoted){row.push(cell.trim());cell="";}
  else if((ch==="\n"||ch==="\r")&&!quoted){
   if(ch==="\r"&&clean[i+1]==="\n")i++;
   row.push(cell.trim());cell="";
   if(row.some(x=>x!==""))rows.push(row);
   row=[];
  }else cell+=ch;
 }
 if(quoted)throw new Error("CSV non valido: controlla le virgolette.");
 row.push(cell.trim());if(row.some(x=>x!==""))rows.push(row);
 return rows;
}
