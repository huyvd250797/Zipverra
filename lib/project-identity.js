/** Bounded project identity signals. Strong conflicts block ZIP commits; names of generic files alone never establish identity. */
const IGNORED = /^(?:readme(?:\.[^/]*)?|license(?:\.[^/]*)?|\.gitignore|\.gitattributes|package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|\.editorconfig|\.prettierrc[^/]*|\.github\/.*|public\/.*|assets\/.*)$/i;
const GENERIC = /^(?:package\.json|vercel\.json|\.env\.example|(?:ts|js)config\.json|next\.config\.[^/]+|vite\.config\.[^/]+|eslint\.config\.[^/]+)$/i;
const NOISE = /(?:^|\/)(?:__tests__|__snapshots__|fixtures|snapshots|node_modules|dist|build)\//i;
export function significantPaths(files = []) {
  return new Set(files.filter(x => x && x.type !== 'commit' && typeof x.path === 'string')
    .map(x => x.path).filter(path => path && !IGNORED.test(path) && !GENERIC.test(path) && !NOISE.test(path)));
}
export function packageNameFromArchive(files = []) {
  const item = files.find(f => f.path === 'package.json' && (f.packageName !== undefined || f.data) && f.bytes <= 96000);
  if (!item) return '';
  try {const value = (item.packageName !== undefined ? { name: item.packageName } : JSON.parse(new TextDecoder().decode(item.data)));return typeof value.name === 'string' ? value.name.trim().toLowerCase() : '';}
  catch {return '';}
}
export function packageNameFromText(text) {
  if (typeof text !== 'string' || text.length > 96000) return '';
  try {const v=JSON.parse(text);return typeof v.name==='string'?v.name.trim().toLowerCase():'';}catch{return '';}
}
export function compareProjectIdentity({archiveFiles=[], remoteFiles=[], localName='', remoteName=''} = {}) {
  const local = significantPaths(archiveFiles), remote = significantPaths(remoteFiles);
  const common = [...local].filter(x => remote.has(x)).length;
  const min = Math.min(local.size, remote.size);
  const overlap = min ? common/min : 0;
  const remoteHashes = new Map(remoteFiles.filter(f => f && typeof f.path === 'string' && typeof f.sha === 'string').map(f => [f.path, f.sha]));
  const identicalContent = archiveFiles.filter(f => local.has(f.path) && typeof f.sha === 'string' && remoteHashes.get(f.path) === f.sha).length;
  const identicalContentShare = common ? identicalContent/common : 0;
  const differentNames=Boolean(localName && remoteName && localName!==remoteName);
  const sameNames=Boolean(localName && remoteName && localName===remoteName);
  if (differentNames && identicalContentShare < .50) return {severity:'critical',common,localCount:local.size,remoteCount:remote.size,overlap,differentNames,sameNames,identicalContent,identicalContentShare};
  // No deterministic detection for empty/new repositories, small patches or a few shared config files.
  if (remote.size < 8 || local.size < 8) return {severity:'unknown',common,localCount:local.size,remoteCount:remote.size,overlap,differentNames,sameNames,identicalContent,identicalContentShare};
  const disjoint=common<=Math.max(1,Math.floor(min*.10));
  const lowOverlap=overlap<.20;
  const stronglyDifferent=disjoint && (differentNames || (min>=14 && overlap<.08));
  // Rebrands with the same actual blobs are not mistaken for another codebase.
  const suspicious=stronglyDifferent || (differentNames && identicalContentShare < .50);
  return {
    severity:suspicious?'critical':(lowOverlap || (!sameNames && identicalContentShare < .25))?'uncertain':'matched',common,localCount:local.size,remoteCount:remote.size,
    overlap,differentNames,sameNames,identicalContent,identicalContentShare,
  };
}

// Only root/application manifests, never arbitrary files or secrets.
export const IDENTITY_PATHS = ['package.json','public/manifest.webmanifest','manifest.webmanifest','public/manifest.json','manifest.json','app/manifest.json','app/manifest.webmanifest','public/index.html','index.html','README.md'];
export const IDENTITY_BYTES = 96000;
export function normalizeIdentity(value) {
  if (typeof value !== 'string') return '';
  const name=value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/đ/g,'d').replace(/^@[^/]+\//,'').split(/\s+[—–|-]\s+|\s*:\s*/)[0].replace(/(?:[\s_-]+v?\d+(?:\.\d+)*.*)$/i,'').replace(/(?:[\s_-]+(?:app|application|pro|web|source|frontend|backend|hv))+$/i,'').replace(/[^a-z0-9]/g,'');
  return name.length >= 3 && !/^(app|application|frontend|backend|web|website|nextjs|react|vite|starter|template|demo|project|myapp|nextapp|reactapp|viteapp|createnextapp|unnamed|private|readme|documentation|home|index|welcome|dashboard|admin|next|starterkit|boilerplate)$/.test(name) ? name : '';
}
export function extractIdentity(path,text) {
  if (!IDENTITY_PATHS.includes(path) || typeof text!=='string' || text.length>IDENTITY_BYTES) return [];
  let pairs=[];
  try {
    if (path==='package.json') pairs=[['package',JSON.parse(text).name]];
    else if (/manifest\.(json|webmanifest)$/.test(path)) {const m=JSON.parse(text);pairs=[['manifest',m.short_name || m.name]];}
    else if (/index\.html$/.test(path)) pairs=[['title',text.match(/<title[^>]*>([^<]{1,160})<\/title>/i)?.[1]]];
    else if (path==='README.md') pairs=[['readme',text.match(/^#\s+([^\r\n]{1,160})/m)?.[1]]];
  } catch {return [];}
  return pairs.flatMap(([kind,value])=>{const key=normalizeIdentity(value);return key ? [{kind,key,label:String(value).slice(0,100)}] : [];});
}
export function archiveIdentity(files=[]) {
  return files.flatMap(f=>f.identitySignals || (f.data && f.bytes<=IDENTITY_BYTES ? extractIdentity(f.path,new TextDecoder().decode(f.data)) : f.path==='package.json' && f.packageName ? extractIdentity(f.path,JSON.stringify({name:f.packageName})) : []));
}
export function assessProjectIdentity({archiveFiles=[],remoteFiles=[],localSignals=[],remoteSignals=[],repo='',filename='',wrapper='',incomplete=false}={}) {
  const base=compareProjectIdentity({archiveFiles,remoteFiles});
  const strong=s=>s.filter(x=>['package','manifest','title'].includes(x.kind));
  const local=strong(localSignals),remote=strong(remoteSignals);
  const matches=local.some(a=>remote.some(b=>a.key===b.key));
  const conflicts=local.filter(a=>remote.some(b=>a.kind===b.kind&&a.key!==b.key)&&!remote.some(b=>b.key===a.key));
  const repoKey=normalizeIdentity(repo);
  const localKeys=new Set(local.map(x=>x.key));
  const corroborated=local.some(a=>local.some(b=>a.kind!==b.kind&&a.key===b.key));
  const crossConflict=local.length && remote.length && !matches && (conflicts.length>0 || corroborated);
  const repoConflict=remoteFiles.length>0 && !remote.length && repoKey && corroborated && !localKeys.has(repoKey) && !incomplete;
  const blocked=Boolean(crossConflict || repoConflict || (conflicts.length && !local.some(a=>remote.some(b=>a.kind===b.kind&&a.key===b.key))));
  const weak=[...([filename.replace(/\.zip$/i,'').split(/[-_ ]v?\d+\./i)[0],wrapper].map(normalizeIdentity).filter(Boolean)),...localSignals.filter(s=>s.kind==='readme').map(s=>s.key)];
  const weakMismatch=weak.length>0&&repoKey&&!weak.includes(repoKey)&&!weak.some(k=>remote.some(x=>x.key===k));
  const severity=blocked?'critical':conflicts.length?'uncertain':matches?(base.severity==='critical'?'uncertain':'matched'):!remoteFiles.length?'unknown':incomplete||weakMismatch||local.length||remote.length?'uncertain':base.severity==='critical'?'uncertain':base.severity;
  return {...base,severity,differentNames:blocked||conflicts.length>0,localLabel:local[0]?.label||localSignals[0]?.label||filename||'Chưa xác định',remoteLabel:remote[0]?.label||repo,reason:blocked?'Thông tin định danh dự án không khớp.':severity==='uncertain'?'Chưa đủ bằng chứng xác minh cùng dự án.':''};
}
