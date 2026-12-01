// Best-effort public profile checker. No login, cookies, or account credentials.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const INDEX = path.join(__dirname, 'public', 'index.html');

function send(res, code, data, type='application/json; charset=utf-8') {
  res.writeHead(code, {'Content-Type': type, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'});
  res.end(type.startsWith('application/json') ? JSON.stringify(data) : data);
}
function findUserData(html) {
  const marker = '__UNIVERSAL_DATA_FOR_REHYDRATION__';
  const at = html.indexOf(marker);
  if (at < 0) return null;
  const start = html.indexOf('{', at);
  if (start < 0) return null;
  let depth = 0, quoted = false, escaped = false;
  for (let i=start; i<html.length; i++) {
    const c=html[i];
    if (quoted) { if (escaped) escaped=false; else if (c==='\\\\') escaped=true; else if (c==='"') quoted=false; continue; }
    if (c==='"') { quoted=true; continue; }
    if (c==='{') depth++;
    if (c==='}' && --depth===0) {
      try { return JSON.parse(html.slice(start,i+1)); } catch { return null; }
    }
  }
  return null;
}
function hasUserInfo(obj) {
  const seen = new Set();
  function walk(x) {
    if (!x || typeof x !== 'object' || seen.has(x)) return false;
    seen.add(x);
    if (x.userInfo && x.userInfo.user) return true;
    return Object.values(x).some(walk);
  }
  return walk(obj);
}
const server = http.createServer(async (req,res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/') {
    try { return send(res,200,fs.readFileSync(INDEX,'utf8'),'text/html; charset=utf-8'); }
    catch { return send(res,500,{error:'index.html missing'}); }
  }
  if (req.method === 'GET' && url.pathname === '/api/check') {
    const username = (url.searchParams.get('username') || '').replace(/^@/,'');
    if (!/^[A-Za-z0-9_]+(?:\\.[A-Za-z0-9_]+)*$/.test(username) || username.length<2 || username.length>24 || username.endsWith('.'))
      return send(res,400,{status:'invalid',message:'Invalid username format'});
    try {
      const response = await fetch('https://www.tiktok.com/@'+encodeURIComponent(username), {
        headers: {'User-Agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
                  'Accept':'text/html,application/xhtml+xml'}
        , signal: AbortSignal.timeout(12000)
      });
      if (!response.ok) return send(res,200,{status:'unknown',message:'TikTok لم يسمح بالفحص الآن (HTTP '+response.status+').'});
      const html = await response.text();
      const data = findUserData(html);
      if (!data) return send(res,200,{status:'unknown',message:'لم نتمكن من قراءة بيانات صفحة TikTok. قد تكون الصفحة محمية أو تغيّر تنسيقها.'});
      if (hasUserInfo(data)) return send(res,200,{status:'taken'});
      // Absence of public user data is only a weak signal, never a claim of availability.
      return send(res,200,{status:'not_found'});
    } catch (err) {
      return send(res,200,{status:'unknown',message:'انتهت مهلة الطلب أو تعذر الاتصال بـ TikTok. حاول لاحقاً.'});
    }
  }
  send(res,404,{error:'Not found'});
});
server.listen(PORT,()=>console.log(`TikTok Username Checker listening on ${PORT}`));
