import { expect, it } from 'vitest';
import { auditFolders } from './cloudinary-folders.mjs';

const application = {key:'test-app-key',secret:'test-app-secret'};
const administrator = {cloud:'example',key:'test-admin-key',secret:'test-admin-secret'};
const diagnostic = {cloud:'example',key:'test-probe-key',secret:'test-probe-secret'};

function fixture(existing = []) {
  const folders = existing.map((path,index)=>({path, external_id:'id-' + index}));
  const grants = new Map();
  const posts = [];
  const send = async (url, {method,body}) => {
    const path = decodeURIComponent(new URL(url).pathname.replace('/v1_1/example',''));
    if (path === '/config') return Response.json({settings:{folder_mode:'dynamic'}});
    if (path.startsWith('/resources/')) return Response.json({resources:[]});
    if (method === 'POST') posts.push({path, data:body && JSON.parse(body)});
    if (path.startsWith('/folders')) {
      const name = path.slice('/folders/'.length);
      if (method === 'POST') throw new Error('Folder creation is forbidden');
      return Response.json({folders:folders.filter((item) =>
        item.path.split('/').slice(0,-1).join('/') === name)});
    }
    if (method === 'POST') {
      const {principal,roles} = JSON.parse(body);
      grants.set(path,[...(grants.get(path) ?? []),{...principal,roles:roles.map((id)=>({id,inherited:false}))}]);
      return Response.json({success:true});
    }
    return Response.json({shared_with:grants.get(path) ?? []});
  };
  return {posts,send};
}

it('defaults to a read-only audit and needs distinct administrator credentials to apply', async () => {
  const f = fixture();
  const messages = [];
  await auditFolders({cloud:'example',application,send:f.send,log:(line)=>messages.push(line)});
  expect(f.posts).toHaveLength(0);
  expect(messages.some((line)=>line.includes('absence unconfirmed'))).toBe(true);
  await expect(auditFolders({cloud:'example',application,apply:true,send:f.send})).rejects.toThrow('separate administrator');
  await expect(auditFolders({cloud:'example',application,administrator:{...administrator,key:application.key},apply:true,send:f.send})).rejects.toThrow('distinct administrator');
});

it('uses existing case-sensitive folders and verifies scoped grants without duplicate writes', async () => {
  const f = fixture(['gunam-mobile','gunam-mobile/branding','gunam-mobile/branding/logos',
    'gunam-mobile/branding/backgrounds','gunam-mobile/products','gunam-mobile/invoices','gunam-mobile/integration-tests']);
  const inputs = {cloud:'example',application,administrator,diagnostic,apply:true,send:f.send,log:()=>{}};
  await auditFolders(inputs);
  expect(f.posts.every(({path})=>path.startsWith('/folder_operations/invite/'))).toBe(true);
  const grants = f.posts.filter(({data})=>data);
  expect(grants.filter(({data})=>data.principal.id === application.key)).toHaveLength(4);
  expect(grants.filter(({data})=>data.roles.includes('cld::role::folder::manager'))).toEqual([
    {path:'/folder_operations/invite/id-6',data:{principal:{id:diagnostic.key,type:'apiKey'},operation:'add',roles:['cld::role::folder::manager']}},
  ]);
  const count = f.posts.length;
  await auditFolders(inputs);
  expect(f.posts).toHaveLength(count);
});

it('refuses to apply any grant if the exact existing folders cannot all be verified', async () => {
  const f = fixture(['gunam-mobile','gunam-mobile/branding','gunam-mobile/branding/logos',
    'gunam-mobile/branding/backgrounds','gunam-mobile/products','gunam-mobile/Invoices','gunam-mobile/integration-tests']);
  await expect(auditFolders({cloud:'example',application,administrator,diagnostic,apply:true,send:f.send,log:()=>{}}))
    .rejects.toThrow('Every required existing folder');
  expect(f.posts).toHaveLength(0);
});

it('requires a direct diagnostic Manager assignment to authorize cleanup', async () => {
  const { verifyDiagnosticCleanup } = await import('./cloudinary-folders.mjs');
  const env = { CLOUDINARY_CLOUD_NAME:'example', CLOUDINARY_API_KEY:'test-api-key', CLOUDINARY_API_SECRET:'test-api-secret' };
  for (const [role, inherited, expected] of [['manager',false,true],['manager',true,false],['contributor',false,false]]) {
    const send = async (url) => url.includes('/folders/')
      ? Response.json({folders:[{path:'gunam-mobile/integration-tests',external_id:'folder-id'}]})
      : Response.json({shared_with:[{type:'apiKey',id:env.CLOUDINARY_API_KEY,
        roles:[{id:'cld::role::folder::'+role,inherited}]}]});
    expect(await verifyDiagnosticCleanup(env,send)).toBe(expected);
  }
});

it('reports inherited equivalent grants and skips duplicate Contributor assignments', async () => {
  const f = fixture(['gunam-mobile','gunam-mobile/branding','gunam-mobile/branding/logos',
    'gunam-mobile/branding/backgrounds','gunam-mobile/products','gunam-mobile/invoices','gunam-mobile/integration-tests']);
  const messages = [];
  const send = async (url, options) => {
    if (url.includes('/folder_operations/') && options.method === 'GET') return Response.json({shared_with:[
      {type:'apiKey',id:application.key,roles:[{id:'cld::role::folder::editor',inherited:true}]},
    ]});
    return f.send(url,options);
  };
  await auditFolders({cloud:'example',application,administrator,apply:true,send,log:(line)=>messages.push(line)});
  expect(f.posts).toHaveLength(0);
  expect(messages.some((line)=>line.includes('editor (inherited)'))).toBe(true);
  expect(messages.join('\n')).not.toContain(application.key);
});

it('stops after an unconfirmed POST and logs only sanitized readback status', async () => {
  const f = fixture(['gunam-mobile','gunam-mobile/branding','gunam-mobile/branding/logos',
    'gunam-mobile/branding/backgrounds','gunam-mobile/products','gunam-mobile/invoices','gunam-mobile/integration-tests']);
  const messages = [];
  let writes = 0;
  const send = async (url, options) => {
    if (options.method === 'POST') {
      writes++;
      return Response.json({success:false,detail:'provider confidential detail'});
    }
    return f.send(url,options);
  };
  await expect(auditFolders({cloud:'example',application,administrator,apply:true,send,log:(line)=>messages.push(line)}))
    .rejects.toThrow('did not confirm');
  expect(writes).toBe(1);
  expect(messages.join('\n')).toContain('assignment HTTP 200, success=false');
  expect(messages.join('\n')).toContain('target role visible=false');
  expect(messages.join('\n')).not.toContain('provider confidential detail');
});
