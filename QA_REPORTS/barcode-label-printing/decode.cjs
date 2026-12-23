const {PNG}=require('pngjs'), {MultiFormatReader,BinaryBitmap,HybridBinarizer,RGBLuminanceSource}=require('@zxing/library');
for(const file of process.argv.slice(2)){
 const {data,width,height}=PNG.sync.read(require('fs').readFileSync(file));
 const pixels=new Uint8ClampedArray(width*height);
 for(let i=0;i<pixels.length;i++)pixels[i]=data[4*i];
 try{const result=new MultiFormatReader().decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(pixels,width,height))),new Map());
 console.log(file,result.getText())}catch(e){console.log(e.message);console.log('FAIL',file);process.exitCode=1}
}
