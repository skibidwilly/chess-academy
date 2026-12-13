// Renders the cburnett white knight on a rounded board tile and saves build/icon.png (512px).
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
const css = fs.readFileSync(path.join(__dirname, 'app', 'pieces.css'), 'utf8');
const knight = css.match(/piece\.knight\.white\s*\{\s*background-image:\s*url\('([^']+)'\)/)[1];
const html = `<html><body style="margin:0;background:transparent">
<div style="width:512px;height:512px;border-radius:112px;overflow:hidden;position:relative;background:#ffffff">
 <div style="position:absolute;inset:0;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr">
  <i style="background:#f0f0f0"></i><i style="background:#a3a7ab"></i><i style="background:#a3a7ab"></i><i style="background:#f0f0f0"></i></div>
 <div style="position:absolute;inset:0;box-shadow:inset 0 0 0 22px #5f9b3c;border-radius:112px"></div>
 <img src="${knight}" style="position:absolute;inset:40px;width:432px;height:432px;filter:drop-shadow(0 14px 18px rgba(0,0,0,.45))">
</div></body></html>`;
app.whenReady().then(async () => {
  const w = new BrowserWindow({ width: 512, height: 512, show: false, transparent: true, frame: false, useContentSize: true });
  await w.loadURL('data:text/html;base64,' + Buffer.from(html).toString('base64'));
  await new Promise(r => setTimeout(r, 500));
  const img = await w.webContents.capturePage({ x: 0, y: 0, width: 512, height: 512 });
  const png = img.resize({ width: 512, height: 512 }).toPNG();
  fs.mkdirSync(path.join(__dirname, 'build'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'build', 'icon.png'), png);
  fs.writeFileSync(path.join(__dirname, 'app', 'icon.png'), png);
  console.log('icon written', png.length);
  app.quit();
});
