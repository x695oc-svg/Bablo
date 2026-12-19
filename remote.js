const markets=['EURUSD','GBPUSD','XAUUSD','USOIL','AUDUSD','NZDUSD','XAGUSD','UKOIL','BTCUSD','ETHUSD']
function factor(sym){return ['EURUSD','GBPUSD','AUDUSD','NZDUSD'].includes(sym)?100000:sym==='BTCUSD'?100:1000}
async function archive({sym,month}){
 let [year,m]=month.split('-'),sc=factor(sym)
 let url='https://ticks.ex2archive.com/ticks/'+sym+'/'+year+'/'+m+'/Exness_'+sym+'_'+year+'_'+m+'.zip'
 $('hint').textContent='Exness · '+sym+' '+month+' · загрузка ZIP…'
 let res=await fetch(url)
 if(!res.ok)throw Error('Exness HTTP '+res.status)
 let z=await res.arrayBuffer(),head=new DataView(z),off=30+head.getUint16(26,true)+head.getUint16(28,true)
 if(head.getUint32(0,true)!==0x04034b50||head.getUint16(8,true)!==8)throw Error('Неизвестный ZIP')
 let tail=z.byteLength-22
 while(tail>0&&head.getUint32(tail,true)!==0x06054b50)tail--
 let cd=head.getUint32(tail+16,true),size=head.getUint32(cd+20,true),raw=head.getUint32(cd+24,true)
 let stream=new Blob([new Uint8Array(z,off,size)]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
 let parts=[],part=new DataView(new ArrayBuffer(2000000)),j=0,last=-1,decoder=new TextDecoder(),rem='',bytes=0
 while(true){
 let {value,done}=await stream.read();if(done&&!rem)break
 bytes+=value?.length||0
 let rows=(rem+(done?'\n':decoder.decode(value))).split('\n');rem=rows.pop()
 for(let row of rows){
 let fields=row.split(','),t=fields[2];if(!t||t.slice(1,8)!==month)continue
 let time=(((+t.slice(9,11)-1)*24+(+t.slice(12,14)))*60+(+t.slice(15,17)))*60000+(+t.slice(18,20))*1000+(+t.slice(21,24))
 let bid=Math.round(fields[3]*sc),ask=Math.round(fields[4]*sc)
 if(time<last||!(bid>0&&ask>=bid&&ask-bid<=65535))continue
 if(j===part.byteLength){parts.push(part.buffer);part=new DataView(new ArrayBuffer(2000000));j=0}
 part.setUint32(j,time,true);part.setUint32(j+4,bid,true);part.setUint16(j+8,ask-bid,true);j+=10;last=time
 }
 $('hint').textContent='Обработка '+sym+' · '+Math.floor(100*bytes/raw)+'%'
 if(done)break
 }
 if(last<0||bytes!==raw)throw Error('Нет данных')
 parts.push(part.buffer.slice(0,j));return new Blob(parts).arrayBuffer()
}
