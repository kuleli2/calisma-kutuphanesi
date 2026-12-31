#!/bin/sh
# Üretilen kayıtları ses/ klasörüne koyar ve listeyi yazar. Kullanım: sh araclar/ses-yerlestir.sh CIKTI
set -e; cd "$(dirname "$0")/.."; mkdir -p ses; cp "$1"/*.mp3 ses/
node -e "import('./araclar/ses-metin.mjs').then(({metinler})=>{const fs=require('fs'),g=new Set(metinler().map(x=>x.ad)),v=fs.readdirSync('ses').filter(x=>x.endsWith('.mp3')).map(x=>x.slice(0,-4));for(const x of v)if(!g.has(x))fs.unlinkSync('ses/'+x+'.mp3');const l=v.filter(x=>g.has(x)).sort();fs.writeFileSync('js/seslist.js','// araclar/ses-yerlestir.sh yazar\nexport const KAYIT = ['+l.map(x=>\"'\"+x+\"'\").join(',')+'];\n');console.log(l.length+' / '+g.size)})"
