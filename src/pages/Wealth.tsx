import { useState } from "react";
import { calcZakatMaal, getNisabGrams, hargaWajar, type NisabType } from "@/lib/zakat";
import { Input } from "@/components/ui/input";
import { useSeo } from "@/lib/seo";
import { Button } from "@/components/ui/button";

const labels = ["Savings", "Gold (g)", "Silver (g)", "Investments", "Eligible property", "Eligible debts", "Gold price per gram", "Silver price per gram"];
const example = ["150000000","20","500","10000000","0","10000000","2000000","20000"];
const money = (value:number) => "IDR " + value.toLocaleString("en-US",{maximumFractionDigits:2});

export default function Wealth(){
 useSeo({
   path: "/en",
   title: "Wealth Zakat Calculator in Indonesian Rupiah | ZakatCal",
   description: "Enter savings, gold, silver, investments and debts in Indonesian rupiah to see a breakdown of your zakat maal estimate.",
 });
 const [mine,setMine]=useState(labels.map(()=>""));
 const [demo,setDemo]=useState(false);
 const [basis,setBasis]=useState<NisabType>("gold");
 const values=demo?example:mine;
 const [cash,g,s,invest,property,debt,gp,sp]=values.map(Number);
 const invalid=values.map((v,i)=>{
   if(i===6)return (g>0||basis==="gold"||!!v)&&(!/^\d+$/.test(v)||!hargaWajar(gp,"gold"));
   if(i===7)return (s>0||basis==="silver"||!!v)&&(!/^\d+$/.test(v)||!hargaWajar(sp,"silver"));
   if(!v)return false;
   return i===1||i===2?!/^\d{1,6}(\.\d{1,3})?$/.test(v):!/^\d{1,14}$/.test(v);
 });
 const ready=!invalid.some(Boolean)&&values.slice(0,5).some(v=>Number(v)>0);
 const r=ready?calcZakatMaal(cash,g,s,invest,property,debt,gp,sp,basis):null;
 const rows:[string,number][]=r?[
 ["Savings",cash],["Gold · "+g+" g",r.emasValue],["Silver · "+s+" g",r.perakValue],
 ["Investments",invest],["Eligible property",property],["Total assets",r.totalHarta],
 ["Less debts",debt],["Net assets",r.hartaBersih],
 ["Nisab · "+getNisabGrams(basis)+" g "+basis,r.nisab]
 ]:[];
 return <main lang="en" className="mx-auto max-w-5xl px-5 py-8">
 <div className="flex items-center justify-between"><strong className="text-xl text-primary">ZakatCal</strong><a href="/" className="underline">Bahasa Indonesia</a></div>
 <h1 className="mt-8 text-3xl font-bold">Wealth zakat calculator</h1>
 <p className="my-3 text-muted-foreground">Estimate zakat maal in Indonesian rupiah after one lunar year of ownership. Confirm eligibility with a qualified adviser.</p>
 <div className="grid items-start gap-5 md:grid-cols-2">
 <section className="space-y-4 rounded-2xl border bg-card p-5">
 <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">{demo?"Example only":"Your figures"}</h2>
 <Button variant="outline" onClick={()=>setDemo(!demo)}>{demo?"Use my figures":"Try example"}</Button></div>
 <p className="text-sm">{demo?"Fictional amounts and metal prices. Your entries are preserved.":"Enter whole IDR without separators. Use a decimal point for grams. Enter current prices for the threshold and metals you own."}</p>
 <label className="block text-sm font-medium">Nisab basis<select className="ml-3 rounded-md border bg-background p-2" value={basis} onChange={e=>setBasis(e.target.value as NisabType)}><option value="gold">Gold</option><option value="silver">Silver</option></select></label>
 <div className="grid gap-4 sm:grid-cols-2">{labels.map((label,i)=><div key={label}>
 <label htmlFor={"wealth-"+i} className="text-sm font-medium">{label}</label>
 <Input id={"wealth-"+i} readOnly={demo} inputMode={i===1||i===2?"decimal":"numeric"} value={values[i]} aria-invalid={!!values[i]&&invalid[i]} onChange={e=>setMine(mine.map((v,j)=>j===i?e.target.value:v))}/>
 {invalid[i]&&<p className="text-sm text-destructive">{i===6?"Enter 200,000 to 50,000,000 IDR.":i===7?"Enter 2,000 to 2,000,000 IDR.":"Check the amount and decimal places."}</p>}</div>)}</div>
 </section>
 <section className="rounded-2xl border bg-primary/5 p-5">
 <h2 className="font-bold">{demo?"Example estimate":"Estimated zakat"}</h2>
 <div role="status" className="my-4">{r?<><strong className="block break-words text-2xl text-primary">{money(r.zakatAmount)}</strong>{r.isWajib?"Net assets × 2.5%":"Below nisab"}</>:"Enter at least one asset and check the required prices."}</div>
 {r&&<dl>{rows.map(([key,val])=><div key={key} className="flex flex-wrap justify-between gap-1 border-t py-2 text-sm"><dt>{key}</dt><dd className="font-medium tabular-nums">{money(val)}</dd></div>)}</dl>}
 <p className="mt-4 text-sm">Estimates only. Net assets cannot fall below zero. Prices are entered manually. Reloading clears your figures.</p>
 </section></div></main>
}
