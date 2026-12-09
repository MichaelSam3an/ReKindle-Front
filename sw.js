self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  const d=e.data?e.data.json():{title:'Reminder',body:''};
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title,{body:d.body,tag:'rk-'+(d.event_id||''),requireInteraction:true}),
    self.clients.matchAll({type:'window'}).then(cs=>cs.forEach(c=>c.postMessage('refresh')))
  ]));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window'}).then(cs=>cs.length?cs[0].focus():self.clients.openWindow('./patient.html')));
});
