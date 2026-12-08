import { cloudinaryDiagnosticFolder as folder } from '../shared/cloudinary-folders.mjs';
import { randomUUID } from 'node:crypto';
import { loadEnv } from 'vite';
import { connectAtlas, atlasConfig } from '../server/atlas/connection.mjs';
import { cloudinaryAccountStatus, signedCloudinaryForm } from '../server/cloudinary.mjs';
import { readProtected, verifyDiagnosticCleanup } from './cloudinary-folders.mjs';
import { readFileSync } from 'node:fs';

let env = { ...loadEnv('development',process.cwd(),['MONGODB_','CLOUDINARY_']), ...process.env };
const mode = process.argv[2] ?? 'health';
const localPort = process.argv.find((arg) => arg.startsWith('--local-port='))?.slice(13);
const safeFailures = new Set([
  'client_not_reused','invalid_asset_metadata','asset_missing','invalid_image_delivery','create_unacknowledged',
  'unexpected_record','update_unmatched','unexpected_update','temporary_record_still_exists',
  'cleanup_namespace_mismatch','destroy_unconfirmed','asset_still_exists','unexpected_http_status','request_not_rejected',
]);
const version = JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
const report = { version, timestamp: new Date().toISOString(), mode, checks: [] };
const id = 'audit-' + randomUUID();
const prefix = folder + '/' + id;
const pendingAssets = new Set();
let client;
let db;
let rows;
let first;
let second;
const cloud = env.CLOUDINARY_CLOUD_NAME;
let diagnosticBlock;
const diagnosticFile = process.argv.find((arg) => arg.startsWith('--diagnostic-env='))?.slice('--diagnostic-env='.length);
if (['cloudinary','integration'].includes(mode) && (diagnosticFile || process.env.CLOUDINARY_DIAGNOSTIC_API_KEY)) {
  try {
    const test = diagnosticFile ? readProtected(diagnosticFile) : process.env;
    if (test.CLOUDINARY_DIAGNOSTIC_CLOUD_NAME !== cloud || !test.CLOUDINARY_DIAGNOSTIC_API_KEY ||
        !test.CLOUDINARY_DIAGNOSTIC_API_SECRET || test.CLOUDINARY_DIAGNOSTIC_API_KEY === env.CLOUDINARY_API_KEY) throw new Error();
    env = { ...env, CLOUDINARY_API_KEY:test.CLOUDINARY_DIAGNOSTIC_API_KEY, CLOUDINARY_API_SECRET:test.CLOUDINARY_DIAGNOSTIC_API_SECRET };
  } catch { diagnosticBlock = 'Optional diagnostic credentials are invalid or do not match the application cloud.'; }
}
const missingCloudKeys = ['CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET']
  .filter((key) => !env[key]?.trim());
const cloudNameValid = /^[A-Za-z0-9_-]+$/.test(cloud ?? '');
const cloudReady = missingCloudKeys.length === 0 && cloudNameValid;
const root = `https://api.cloudinary.com/v1_1/${cloud}`;
const auth = () => 'Basic ' + Buffer.from(env.CLOUDINARY_API_KEY + ':' + env.CLOUDINARY_API_SECRET).toString('base64');
const edits = ['mongodb','cloudinary','integration'].includes(mode);
const mongo = mode !== 'cloudinary';
const images = mode !== 'mongodb';
const assert = (condition, code) => { if (!condition) throw new Error(code); };
const request = (url, options) => fetch(url,{...options, redirect:'error', signal:AbortSignal.timeout(15000)});
const record = (test,status,detail,ms=null)=>report.checks.push({test,status,detail,ms});
async function step(test, run) {
  const start = performance.now();
  try {
    const detail = await run();
    record(test,'PASS',detail,Math.round(performance.now()-start));
    return true;
  } catch (error) {
    const status = error.status;
    const code = error.code;
    const safe = typeof status === 'number' ? 'HTTP ' + status + (error.providerHint ? ' · ' + error.providerHint : '') :
      code === 18 || code === 8000 ? 'Database authentication rejected' :
      code === 13 ? 'Database permission rejected' :
      code === 'configuration' ? 'Missing or invalid database configuration' :
      error.name === 'MongoServerSelectionError' ? 'Database server selection timed out' :
      error.name === 'TimeoutError' ? 'Request timed out' :
      safeFailures.has(error.message) ? error.message.replaceAll('_',' ') : 'Request or verification failed';
    record(test,'FAIL',safe,Math.round(performance.now()-start));
    return false;
  }
}
const blocked = (test, detail) => record(test,'BLOCKED',detail);
function responseOk(response) {
  if (!response.ok) throw Object.assign(new Error('provider'),{status:response.status});
}
const timestamp = () => String(Math.floor(Date.now()/1000));
const adminAsset = (publicId) => request(root + '/resources/image/upload/' + encodeURIComponent(publicId),{headers:{Authorization:auth()}});
const pngs = [
  Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4UCECAAPYAX17rTskAAAAAElFTkSuQmCC','base64'),
  Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMQqfgAAAIgAX1qn7UmAAAAAElFTkSuQmCC','base64'),
];
async function upload(publicId,bytes) {
  pendingAssets.add(publicId); // A timeout can occur after the provider stores the asset.
  const form = signedCloudinaryForm(env,{public_id:publicId,asset_folder:folder,overwrite:'false',allowed_formats:'png',timestamp:timestamp()},
    {blob:new Blob([bytes],{type:'image/png'}),name:'audit.png'});
  const response=await request(root+'/image/upload',{method:'POST',body:form});
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = typeof body?.error?.message === 'string' ? body.error.message : '';
    const hints = [
      [/missing permissions?[^\r\n]*\bactions?\s*=\s*\[[^\]]*["']create["']/i,
        'Cloudinary key lacks the asset create permission'],
      [/untrusted/i,'Cloudinary marked the product environment untrusted'],
      [/disabled|suspended|blocked/i,'Cloudinary reports the product environment or operation is disabled'],
      [/unsigned|signed upload|upload preset/i,'Cloudinary reports an upload preset or signed-upload restriction'],
      [/permission|not allow|forbidden|access denied|unauthori[sz]ed/i,'Cloudinary reports an upload permission restriction'],
      [/signature|timestamp/i,'Cloudinary reports a signing or timestamp error'],
      [/quota|limit|credits/i,'Cloudinary reports a quota or limit'],
      [/asset.folder|dynamic folders/i,'Cloudinary reports a folder policy conflict'],
      [/invalid image|file format|decode/i,'Cloudinary reports invalid image content'],
    ];
    const providerHint = hints.find(([pattern])=>pattern.test(detail))?.[1] ??
      (body?.error ? 'Provider returned an unclassified upload error' : 'Upload response did not contain a Cloudinary JSON error');
    throw Object.assign(new Error('provider'),{status:response.status,providerHint});
  }
  const asset=await response.json();
  const url=new URL(asset.secure_url);
  assert(asset.public_id===publicId && url.origin==='https://res.cloudinary.com' &&
    url.pathname.startsWith('/'+cloud+'/image/upload/') && url.pathname.endsWith('/'+publicId+'.png'),'invalid_asset_metadata');
  return {publicId,secureUrl:url.href,bytes:asset.bytes};
}
async function retrieve(asset) {
  assert(asset,'asset_missing');
  const response=await request(asset.secureUrl);
  responseOk(response);
  const bytes=Buffer.from(await response.arrayBuffer());
  assert(response.headers.get('content-type')?.startsWith('image/png') &&
    bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) && bytes.length===asset.bytes,'invalid_image_delivery');
  return 'Verified PNG, '+bytes.length+' bytes';
}
try {
  if (!['health','mongodb','cloudinary','integration'].includes(mode)) throw new Error('invalid_mode');
  let mongoReady=false;
  let cloudConnected=false;
  if(mongo) {
    const configured=await step('MongoDB environment',()=>{atlasConfig(env);return 'URI and database name accepted';});
    if(configured) mongoReady=await step('MongoDB connect and ping',async()=>{
      const connection=await connectAtlas(env);client=connection.client;db=connection.db;
      await db.command({ping:1},{timeoutMS:8000});return 'DNS, network and database authentication verified';
    });
    else blocked('MongoDB connect and ping','Configuration check failed');
    if(mongoReady) await step('MongoDB pooled ping',async()=>{
      const pooled=await connectAtlas(env);assert(pooled.client===client,'client_not_reused');
      await pooled.db.command({ping:1},{timeoutMS:8000});return 'Same driver client reused';
    });
  }
  if(images) {
    if(cloudReady) cloudConnected=await step('Cloudinary authenticated API',async()=>{
      const status=await cloudinaryAccountStatus(env);
      if (status !== 200) throw Object.assign(new Error('provider'),{status});
      return 'Authenticated resource endpoint reachable';
    });
    else blocked('Cloudinary authenticated API',missingCloudKeys.length
      ? 'Missing configuration: '+missingCloudKeys.join(', ')
      : 'CLOUDINARY_CLOUD_NAME must be the product environment slug without spaces.');
  }
  if (localPort !== undefined) {
    if (!/^\d{1,5}$/.test(localPort) || Number(localPort) < 1 || Number(localPort) > 65535) {
      blocked('Local API guard', 'Supply a valid loopback Vite port');
    } else {
      const origin = 'http://127.0.0.1:' + localPort;
      for (const [name, headers] of [['atlas',{'X-Atlas-Action':'read'}],['cloudinary',{'X-Media-Action':'upload'}]]) {
        await step('Local ' + name + ' API authorization',async()=>{
          const response=await request(origin+'/api/'+name,{method:'POST',headers:{Origin:origin,...headers}});
          assert(response.status===401,'request_not_rejected');
          await response.body?.cancel();
          return 'Unauthenticated request rejected before provider access';
        });
      }
      if (env.CLOUDINARY_DEV_TOKEN) await step('Local Cloudinary provider authorization',async()=>{
        const response=await request(origin+'/api/cloudinary',{method:'POST',headers:{
          Origin:origin,Authorization:'Bearer '+env.CLOUDINARY_DEV_TOKEN,'X-Media-Action':'authorize',
        }});
        responseOk(response);
        const result=await response.json();
        assert(result.authorized===true,'unexpected_http_status');
        return 'Local token and provider credentials accepted';
      });
    }
  }
  if (!edits) {
    for (const test of ['MongoDB CRUD','Cloudinary signed upload','Cloudinary image retrieval','Combined lifecycle']) record(test,'NOT TESTED','Read-only health check');
  } else {
    if (images && cloudConnected && !diagnosticBlock && mode === 'integration' &&
        (!mongoReady || !/_(dev|staging|test)(?:_\w+)?$/.test(env.MONGODB_DB ?? ''))) {
      diagnosticBlock = 'A reachable, explicitly named development database is required for the combined test.';
    }
    if (images && cloudConnected && !diagnosticBlock) {
      if (await verifyDiagnosticCleanup(env)) record('Cloudinary cleanup authority','PASS','Explicit Manager role on the disposable folder verified');
      else diagnosticBlock = 'Could not verify an explicit Manager grant on the disposable folder. No upload was sent.';
    }
    if(images && cloudConnected && !diagnosticBlock) {
      await step('Cloudinary signed upload',async()=>{first=await upload(prefix+'-a',pngs[0]);return 'Isolated PNG and HTTPS reference received';});
      if(first) await step('Cloudinary image retrieval',()=>retrieve(first));
      else blocked('Cloudinary image retrieval','Initial upload failed');
      if(first) await step('Cloudinary replacement upload',async()=>{second=await upload(prefix+'-b',pngs[1]);return await retrieve(second);});
      else blocked('Cloudinary replacement upload','Initial upload failed');
    } else if(images) {
      blocked('Cloudinary signed upload', diagnosticBlock ?? 'Authenticated API check failed');
      blocked('Cloudinary image retrieval','No temporary image created');
      blocked('Cloudinary replacement upload','No temporary image created');
    }
    if(mongo && mongoReady && /_(dev|staging|test)(?:_\w+)?$/.test(env.MONGODB_DB ?? '')) {
      if(mode!=='integration' || first) {
        rows=db.collection('integration_test_records');
        const r={_id:id,run:id,name:'Audit product',unitPriceMinor:12550,...(first?{image:first}:{})};
        const inserted=await step('MongoDB temporary create',async()=>{assert((await rows.insertOne(r)).acknowledged,'create_unacknowledged');return 'One isolated audit record inserted';});
        if(inserted) {
          await step('MongoDB temporary retrieve',async()=>{
            const read=await rows.findOne({_id:id,run:id});
            assert(read?.unitPriceMinor===12550 && read.image?.publicId===first?.publicId,'unexpected_record');
            if(first) await retrieve(read.image);
            return first?'Product reference retrieved and live CDN image verified':'Temporary value verified';
          });
          if(mode!=='integration' || second) {
            await step('MongoDB temporary update and verify',async()=>{
              assert((await rows.updateOne({_id:id,run:id},{$set:{name:'Updated audit product',unitPriceMinor:13100,...(second?{image:second}:{})}})).matchedCount===1,'update_unmatched');
              const read=await rows.findOne({_id:id,run:id});
              assert(read?.name==='Updated audit product' && read.unitPriceMinor===13100 && read.image?.publicId===second?.publicId,'unexpected_update');
              if(second) await retrieve(read.image);
              return second?'Updated price and replacement cloud reference verified':'Updated value verified';
            });
          } else blocked('MongoDB temporary update and verify','Replacement image unavailable');
        } else blocked('MongoDB temporary update and verify','Temporary creation failed');
      } else blocked('Combined lifecycle','Cloudinary upload unavailable');
    } else if(mongo) blocked('MongoDB temporary CRUD','A reachable explicitly named development database is required');
  }
} catch { record('Diagnostics execution','FAIL','Invalid mode or diagnostics could not finish'); }
finally {
  if(rows) await step('MongoDB temporary cleanup',async()=>{
    await rows.deleteOne({_id:id,run:id});
    assert(await rows.countDocuments({_id:id})===0,'temporary_record_still_exists');
    return 'Temporary record absent';
  });
  for (const publicId of pendingAssets) {
    const cleaned = await step('Cloudinary temporary cleanup', async () => {
      // Only server-generated IDs from this invocation are eligible.
      assert(publicId === prefix+'-a' || publicId === prefix+'-b','cleanup_namespace_mismatch');
      const form = signedCloudinaryForm(env,{invalidate:'true',public_id:publicId,timestamp:timestamp()});
      const result = await request(root+'/image/destroy',{method:'POST',body:form});
      responseOk(result);
      const details = await result.json();
      assert(['ok','not found'].includes(details.result),'destroy_unconfirmed');
      const check = await adminAsset(publicId);
      await check.body?.cancel();
      assert(check.status===404,'asset_still_exists');
      return 'Admin API confirmed absence. CDN invalidation requested.';
    });
    if (!cleaned) record('Cloudinary cleanup recovery','WARNING','Review only this generated test ID: '+publicId);
  }
  await client?.close().catch(() => record('MongoDB pool close','WARNING','Connection close could not be confirmed'));
  if(report.checks.some(({status})=>status==='FAIL'||status==='BLOCKED')) process.exitCode=1;
  console.log(JSON.stringify(report,null,2));
}
