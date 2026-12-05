/* التوحيد v2. موقع ثابت. الأصناف والطلبات على Firebase (خطة Spark المجانية). الفواتير والعملاء والمصاريف على جهاز المدير.
   الدخول للإدارة بحساب جوجل فقط، وقواعد قاعدة البيانات هي الحماية الحقيقية. */
(function(){
'use strict';
var localStorage=(function(){try{var t='__t';window.localStorage.setItem(t,1);window.localStorage.removeItem(t);return window.localStorage}catch(e){var m={};return{getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]}}}})();
var sessionStorage=(function(){try{return window.sessionStorage.length>=0?window.sessionStorage:null}catch(e){return null}})()||localStorage;
var WA='201552629117', K='tawheed2_', ADMIN_EMAIL='dyaa.hegy009@gmail.com';
var $=function(s){return document.querySelector(s)};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function num(v){var n=parseFloat(String(v).replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)}));return isNaN(n)?0:n}
function money(n){return (Math.round(n*100)/100).toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:2})+' ج.م'}
function norm(s){return String(s).toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[یی]/g,'ي').replace(/ک/g,'ك')}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function today(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function load(k,d){try{var v=JSON.parse(localStorage.getItem(K+k));return v==null?d:v}catch(e){return d}}
var db={};
var fs=null,au=null,FV=null;
try{if(window.firebase&&window.FB_CONFIG){firebase.initializeApp(window.FB_CONFIG);fs=firebase.firestore();FV=firebase.firestore.FieldValue;if(firebase.auth)au=firebase.auth()}}catch(e){fs=null}
var synced=false,syncT=null;
function save(){['products','customers','invoices','expenses'].forEach(function(k){localStorage.setItem(K+k,JSON.stringify(db[k]))});sync()}
function sync(){
  if(!fs||!admin||!synced)return;
  clearTimeout(syncT);
  syncT=setTimeout(function(){
    var items=db.products.map(function(p){return{id:p.id,code:p.code,name:p.name,price:p.price,img:p.img||''}});
    var inv={};db.products.forEach(function(p){inv[p.id]={cost:p.cost,stock:p.stock}});
    Promise.all([fs.collection('catalog').doc('main').set({items:items,updatedAt:FV.serverTimestamp()}),fs.collection('private').doc('inventory').set({map:inv,updatedAt:FV.serverTimestamp()})])
      .catch(function(){toast('تعذر حفظ الأصناف أونلاين')});
  },600);
}
function init(){
  db.products=load('products',null);
  if(!db.products){
    // أصناف التوحيد الحقيقية من النسخة الأولى. البيع = الأساسي + 15%، التكلفة = الأساسي (افتراض)، الرصيد 0 زي ما كان.
    db.products=window.BASE_ITEMS.map(function(it,i){return{id:'P'+(i+1),code:'TWH-'+('00'+(i+1)).slice(-3),name:it[0],cost:it[1],price:Math.round(it[1]*115)/100,stock:0,img:''}});
  }
  db.customers=load('customers',null);
  if(!db.customers){db.customers=[]}
  db.invoices=load('invoices',[]);db.expenses=load('expenses',[]);
  save();
}
init();

var admin=false,orders=[],ordersReady=false;
var cart=load('cart',{});
function saveCart(){localStorage.setItem(K+'cart',JSON.stringify(cart))}
function toast(m){var t=$('#toast');t.textContent=m;t.className='toast show';setTimeout(function(){t.className='toast'},2200)}
var PAGE=window.PAGE||'shop';
/* صفحة العميل: لو فيه catalog.js (كتالوج منشور من صفحة الإدارة) يستخدمه، وإلا يستخدم الأصناف الأصلية. */
function catalog(){return (PAGE==='shop'&&window.CATALOG)?window.CATALOG:db.products}
if(PAGE==='shop'){
  try{var cc=JSON.parse(localStorage.getItem(K+'cat'));if(Array.isArray(cc)&&cc.length)window.CATALOG=cc}catch(e){}
  if(fs){fs.collection('catalog').doc('main').onSnapshot(function(d){
    if(d.exists&&Array.isArray(d.data().items)){window.CATALOG=d.data().items;localStorage.setItem(K+'cat',JSON.stringify(window.CATALOG));
      if(!$('#dlg').open&&document.activeElement!==$('#q'))render()}
  },function(){})}
}
function prod(id){return catalog().find(function(p){return p.id===id})}

var PUB=[['shop','المنتجات']];
var ADM=[['ord','الطلبات'],['dash','لوحة التحكم'],['new','فاتورة جديدة'],['inv','الفواتير'],['items','إدارة الأصناف'],['cust','العملاء'],['exp','المصاريف'],['rep','التقارير'],['bak','نسخة احتياطية']];
var route=PAGE==='shop'?'shop':((location.hash||'').slice(1)||'dash'), state={shopQ:'',shopN:60,itQ:'',itN:50,draft:null,viewInv:null};

function go(r){route=r;render();window.scrollTo(0,0)}
function nav(){
  var n=$('#nav');
  if(PAGE==='shop'){n.style.display='none';return}
  var h='';
  if(admin){ADM.forEach(function(t){var bd='';if(t[0]==='ord'){var nn=orders.filter(function(o){return o.status==='جديد'}).length;if(nn)bd=' <span class="bdg">'+nn+'</span>'}h+='<button data-r="'+t[0]+'" class="'+(route===t[0]?'on':'')+'">'+t[1]+bd+'</button>'});h+='<button data-r="out">خروج</button>'}
  n.style.display=admin?'':'none';
  n.innerHTML=h;
  n.querySelectorAll('button').forEach(function(b){b.onclick=function(){var r=b.dataset.r;if(r==='out'){if(au)au.signOut();admin=false;synced=false;go('login')}else go(r)}});
}
function render(){
  if(PAGE==='shop')route='shop';
  else if(!admin)route='login';
  nav();
  var v=$('#view');
  var f={shop:vShop,login:vLogin,ord:vOrd,dash:vDash,new:vNew,inv:vInv,items:vItems,cust:vCust,exp:vExp,rep:vRep,bak:vBak,print:vPrint}[route];
  f(v);
}

/* ---------- المنتجات العامة ---------- */
function cartCount(){var n=0;for(var k in cart)n+=cart[k];return n}
function cartTotal(){var t=0;for(var k in cart){var p=prod(k);if(p)t+=p.price*cart[k]}return t}
function vShop(v){
  var q=norm(state.shopQ);
  var list=catalog().filter(function(p){return !q||norm(p.name).indexOf(q)>-1||(p.code||'').toLowerCase().indexOf(q)>-1});
  var h='<h2>المنتجات</h2><input id="q" placeholder="ابحث باسم الصنف..." value="'+esc(state.shopQ)+'"><p class="muted">'+list.length+' صنف. اختار الكمية واضغط "اطلب على واتساب".</p><div class="grid p" id="pg">';
  list.slice(0,state.shopN).forEach(function(p){h+=pcard(p)});
  h+='</div>';
  if(list.length>state.shopN)h+='<p style="text-align:center"><button class="b g" id="more">عرض المزيد</button></p>';
  if(cartCount())h+='<div class="cartbar no-print"><span>'+cartCount()+' قطعة - '+money(cartTotal())+'</span><button id="co">راجع الطلب</button></div>';
  v.innerHTML=h;
  bindSearch('#q',function(x){state.shopQ=x;state.shopN=60;vShop(v);var i=$('#q');i.focus();i.setSelectionRange(x.length,x.length)});
  var m=$('#more');if(m)m.onclick=function(){state.shopN+=60;vShop(v)};
  var c=$('#co');if(c)c.onclick=checkout;
  bindQty(v,function(){vShop(v)});
}
function pcard(p){
  var n=cart[p.id]||0;
  return '<div class="prod"><div class="ph">'+(p.img?'<img src="'+esc(p.img)+'" alt="">':esc(p.name.trim().charAt(0)))+'</div><div class="n">'+esc(p.name)+'</div><div class="pr">'+money(p.price)+' <span class="muted">/ قطعة</span></div>'+
  '<div class="qty"><button data-d="1" data-id="'+p.id+'">+</button><span>'+n+'</span><button data-d="-1" data-id="'+p.id+'">−</button></div></div>';
}
function bindQty(root,cb){
  root.querySelectorAll('.qty button').forEach(function(b){b.onclick=function(){
    var id=b.dataset.id,d=parseInt(b.dataset.d,10);cart[id]=Math.max(0,(cart[id]||0)+d);if(!cart[id])delete cart[id];saveCart();cb()}});
}
function bindSearch(sel,fn){var i=$(sel);if(!i)return;var t;i.oninput=function(){clearTimeout(t);var x=i.value;t=setTimeout(function(){fn(x)},250)}}
function dialog(html){var d=$('#dlg');d.innerHTML=html;if(!d.open)d.showModal();return d}
function closeDlg(){var d=$('#dlg');if(d.open)d.close()}
function checkout(){
  var h='<h3>مراجعة الطلب</h3><div class="scroll"><table><tr><th>الصنف</th><th>الكمية</th><th>الإجمالي</th></tr>';
  for(var k in cart){var p=prod(k);if(!p)continue;h+='<tr><td>'+esc(p.name)+'</td><td>'+cart[k]+'</td><td>'+money(p.price*cart[k])+'</td></tr>'}
  h+='</table></div><p><b>الإجمالي: '+money(cartTotal())+'</b></p>'+
  '<label>اسمك</label><input id="cn" value="'+esc(localStorage.getItem(K+'cn')||'')+'"><label>رقم تليفونك</label><input id="cp" inputmode="tel" value="'+esc(localStorage.getItem(K+'cp')||'')+'">'+
  '<div class="row" style="margin-top:12px"><button class="b" id="send">ابعت الطلب على واتساب</button><button class="b g fit" id="cl">رجوع</button></div>';
  dialog(h);
  $('#cl').onclick=closeDlg;
  $('#send').onclick=function(){
    var n=$('#cn').value.trim(),p=$('#cp').value.trim();
    if(!n||!p){toast('اكتب اسمك ورقمك');return}
    localStorage.setItem(K+'cn',n);localStorage.setItem(K+'cp',p);
    var t='طلب جديد من موقع التوحيد\n';
    for(var k in cart){var x=prod(k);if(x)t+='- '+x.name+' × '+cart[k]+' = '+money(x.price*cart[k])+'\n'}
    t+='الإجمالي: '+money(cartTotal())+'\nالاسم: '+n+'\nالتليفون: '+p;
    window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(t),'_blank');
    if(fs){
      var its=[];for(var k in cart){var x=prod(k);if(x)its.push({id:x.id,name:String(x.name).slice(0,150),qty:cart[k],price:x.price})}
      fs.collection('orders').add({name:n.slice(0,100),phone:p.slice(0,30),items:its,total:cartTotal(),createdAt:FV.serverTimestamp(),status:'جديد',recorded:false})
        .then(function(){toast('تم تسجيل الطلب')}).catch(function(){toast('الطلب اتبعت واتساب بس')});
    }
  };
}

/* ---------- الدخول ---------- */
function vLogin(v){
  v.innerHTML='<div class="card"><h2>دخول الإدارة</h2><p class="muted" id="lm">'+(au?'ادخل بحساب جوجل الخاص بالمدير.':'الخدمة مش متاحة دلوقتي.')+'</p><button class="b" id="ok">دخول بحساب جوجل</button></div>';
  $('#ok').onclick=function(){if(!au)return;au.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(function(e){if(e&&e.code!=='auth/popup-closed-by-user'&&e.code!=='auth/cancelled-popup-request')toast('تعذر الدخول')})};
}
function startAdmin(){
  admin=true;
  var p1=fs.collection('catalog').doc('main').get(),p2=fs.collection('private').doc('inventory').get();
  Promise.all([p1,p2]).then(function(r){
    var c=r[0],iv=r[1];
    if(c.exists&&Array.isArray(c.data().items)){
      var m=iv.exists?(iv.data().map||{}):{};
      db.products=c.data().items.map(function(p){var q=m[p.id]||{};return{id:p.id,code:p.code,name:p.name,price:p.price,img:p.img||'',cost:num(q.cost),stock:Math.round(num(q.stock))}});
      localStorage.setItem(K+'products',JSON.stringify(db.products));
      synced=true;
    }else{synced=true;sync()}
    go('ord');
  }).catch(function(){toast('تعذر تحميل الأصناف');go('ord')});
  fs.collection('orders').orderBy('createdAt','desc').limit(200).onSnapshot(function(sn){
    if(ordersReady)sn.docChanges().forEach(function(ch){if(ch.type==='added'&&!ch.doc.metadata.hasPendingWrites)toast('طلب جديد وصل!')});
    orders=sn.docs.map(function(d){var o=d.data();o.id=d.id;return o});ordersReady=true;nav();if(route==='ord')vOrd($('#view'));
  },function(){toast('تعذر تحميل الطلبات')});
}
if(au){au.onAuthStateChanged(function(u){
  if(u&&u.email===ADMIN_EMAIL&&u.emailVerified){if(!admin)startAdmin()}
  else{if(u){toast('الحساب ده مش مصرح له');au.signOut()}admin=false;if(PAGE==='admin')render()}
})}
function fmtT(o){try{return o.createdAt.toDate().toLocaleString('ar-EG',{dateStyle:'medium',timeStyle:'short'})}catch(e){return 'الآن'}}
function vOrd(v){
  var nn=orders.filter(function(o){return o.status==='جديد'}).length;
  var h='<h2>الطلبات '+(nn?'<span class="bdg">'+nn+' جديد</span>':'')+'</h2>';
  if(!orders.length)h+='<div class="card"><p class="muted">لسه مفيش طلبات.</p></div>';
  orders.forEach(function(o){
    h+='<div class="card"><div class="row"><b>'+esc(o.name)+'</b><span class="tag '+(o.status==='جديد'?'no':'ok')+'">'+esc(o.status)+'</span></div><p><a dir="ltr" href="tel:'+esc(o.phone)+'">'+esc(o.phone)+'</a> <small class="muted">'+esc(fmtT(o))+'</small></p><div class="scroll"><table><tr><th>الصنف</th><th>الكمية</th><th>السعر</th></tr>';
    (o.items||[]).forEach(function(l){h+='<tr><td>'+esc(l.name)+'</td><td>'+l.qty+'</td><td>'+money(l.price*l.qty)+'</td></tr>'});
    h+='</table></div><p><b>الإجمالي: '+money(o.total)+'</b></p><div class="row">'+(o.recorded?'':'<button class="b" data-rec="'+o.id+'">سجّل كفاتورة</button>')+'<button class="b r fit" data-del="'+o.id+'">حذف</button></div></div>';
  });
  v.innerHTML=h;
  v.querySelectorAll('[data-rec]').forEach(function(b){b.onclick=function(){
    var o=orders.find(function(x){return x.id===b.dataset.rec});if(!o)return;
    state.draft={customerId:'',customerName:o.name,lines:(o.items||[]).map(function(l){var p=db.products.find(function(x){return x.id===l.id});return{pid:l.id,name:l.name,qty:l.qty,price:l.price,cost:p?p.cost:0}}),discount:0,paid:true,orderId:o.id};
    go('new');
  }});
  v.querySelectorAll('[data-del]').forEach(function(b){b.onclick=function(){if(confirm('تحذف الطلب؟'))fs.collection('orders').doc(b.dataset.del).delete().catch(function(){toast('تعذر الحذف')})}});
}

/* ---------- حسابات ---------- */
function invCogs(i){return i.lines.reduce(function(s,l){return s+l.cost*l.qty},0)}
function sumBy(fn){return db.invoices.filter(fn).reduce(function(s,i){return s+i.total},0)}
function profitOf(invs,month){
  var s=0,c=0;invs.forEach(function(i){s+=i.total;c+=invCogs(i)});
  var e=db.expenses.filter(function(x){return month?x.date.slice(0,7)===month:true}).reduce(function(a,x){return a+x.amount},0);
  return{sales:s,cogs:c,exp:e,profit:s-c-e};
}
function owes(cid){return db.invoices.filter(function(i){return i.customerId===cid&&!i.paid}).reduce(function(s,i){return s+i.total},0)}
function best(invs){
  var m={};invs.forEach(function(i){i.lines.forEach(function(l){m[l.name]=m[l.name]||{q:0,t:0};m[l.name].q+=l.qty;m[l.name].t+=l.qty*l.price})});
  return Object.keys(m).map(function(k){return{name:k,q:m[k].q,t:m[k].t}}).sort(function(a,b){return b.q-a.q});
}

/* ---------- لوحة التحكم ---------- */
function vDash(v){
  var td=today(),mo=td.slice(0,7);
  var mInv=db.invoices.filter(function(i){return i.date.slice(0,7)===mo});
  var pm=profitOf(mInv,mo);
  var low=db.products.filter(function(p){return p.stock>0&&p.stock<=5});
  var zero=db.products.filter(function(p){return p.stock<=0}).length;
  var b=best(mInv).slice(0,5);
  var h='<h2>لوحة التحكم</h2><div class="grid k">'+
  '<div class="card"><small>مبيعات النهارده</small><b>'+money(sumBy(function(i){return i.date===td}))+'</b></div>'+
  '<div class="card"><small>مبيعات الشهر</small><b>'+money(pm.sales)+'</b></div>'+
  '<div class="card"><small>ربح الشهر</small><b class="'+(pm.profit>=0?'pos':'neg')+'">'+money(pm.profit)+'</b></div>'+
  '<div class="card"><small>عدد الفواتير (الشهر)</small><b>'+mInv.length+'</b></div></div>'+
  '<div class="card" style="margin-top:12px"><h3>تنبيهات المخزن</h3><p>أصناف رصيدها صفر: <b>'+zero+'</b> من '+db.products.length+'</p>';
  if(low.length){h+='<p>رصيدها قليل (5 قطع أو أقل):</p><ul>';low.slice(0,10).forEach(function(p){h+='<li>'+esc(p.name)+': '+p.stock+' قطعة</li>'});h+='</ul>'}
  else h+='<p class="muted">مفيش أصناف رصيدها قليل دلوقتي.</p>';
  if(zero===db.products.length)h+='<p class="muted">الأرصدة كلها صفر. ادخل "إدارة الأصناف" واكتب رصيد كل صنف.</p>';
  h+='</div><div class="card"><h3>الأكثر مبيعًا هذا الشهر</h3>';
  if(b.length){h+='<table>';b.forEach(function(x){h+='<tr><td>'+esc(x.name)+'</td><td>'+x.q+' قطعة</td><td>'+money(x.t)+'</td></tr>'});h+='</table>'}else h+='<p class="muted">لسه مفيش مبيعات.</p>';
  v.innerHTML=h+'</div><button class="b" id="n">فاتورة جديدة</button>';
  $('#n').onclick=function(){go('new')};
}

/* ---------- فاتورة جديدة ---------- */
function newDraft(){return{customerId:'',customerName:'',lines:[],discount:0,paid:true}}
function vNew(v){
  var d=state.draft=state.draft||newDraft();
  var h='<h2>فاتورة جديدة</h2><div class="card"><label>العميل</label><select id="cs"><option value="">عميل نقدي (بدون اسم)</option>';
  db.customers.forEach(function(c){h+='<option value="'+c.id+'"'+(d.customerId===c.id?' selected':'')+'>'+esc(c.name)+'</option>'});
  h+='</select><p><button class="b g s" id="nc">+ عميل جديد</button></p></div>'+
  '<div class="card"><label>أضف صنف</label><input id="iq" placeholder="ابحث باسم الصنف..."><div id="res"></div></div><div class="card"><h3>الأصناف</h3>';
  if(!d.lines.length)h+='<p class="muted">لسه مفيش أصناف.</p>';
  else{h+='<div class="scroll"><table><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th><th></th></tr>';
    d.lines.forEach(function(l,i){h+='<tr><td>'+esc(l.name)+'</td><td><input style="width:70px" type="number" min="1" data-q="'+i+'" value="'+l.qty+'"></td><td><input style="width:90px" type="number" min="0" step="0.01" data-p="'+i+'" value="'+l.price+'"></td><td>'+money(l.qty*l.price)+'</td><td><button class="b r s" data-x="'+i+'">×</button></td></tr>'});
    h+='</table></div>'}
  var sub=d.lines.reduce(function(s,l){return s+l.qty*l.price},0),tot=Math.max(0,sub-d.discount);
  h+='</div><div class="card"><label>خصم (ج.م)</label><input id="ds" type="number" min="0" value="'+d.discount+'"><label>الدفع</label><select id="pd"><option value="1"'+(d.paid?' selected':'')+'>مدفوعة</option><option value="0"'+(!d.paid?' selected':'')+'>آجل (لسه مدفعتش)</option></select>'+
  '<p>الإجمالي قبل الخصم: '+money(sub)+'</p><p><b style="font-size:20px">الصافي: '+money(tot)+'</b></p><div class="row"><button class="b" id="sv">حفظ وطباعة</button><button class="b g" id="sv2">حفظ بس</button></div></div>';
  v.innerHTML=h;
  $('#cs').onchange=function(e){d.customerId=e.target.value;var c=db.customers.find(function(x){return x.id===d.customerId});d.customerName=c?c.name:''};
  $('#nc').onclick=function(){custDialog(null,function(c){d.customerId=c.id;d.customerName=c.name;vNew(v)})};
  bindSearch('#iq',function(x){
    var q=norm(x),r=$('#res');if(!q){r.innerHTML='';return}
    var l=db.products.filter(function(p){return norm(p.name).indexOf(q)>-1||p.code.toLowerCase().indexOf(q)>-1}).slice(0,8),s='';
    l.forEach(function(p){s+='<div class="row" style="padding:6px 0;border-bottom:1px solid #e2e8f0"><span>'+esc(p.name)+'<br><small class="muted">'+money(p.price)+' - رصيد '+p.stock+'</small></span><button class="b s fit" data-a="'+p.id+'">إضافة</button></div>'});
    r.innerHTML=s||'<p class="muted">مفيش نتيجة</p>';
    r.querySelectorAll('[data-a]').forEach(function(b){b.onclick=function(){var p=prod(b.dataset.a),ex=d.lines.find(function(l){return l.pid===p.id});if(ex)ex.qty++;else d.lines.push({pid:p.id,name:p.name,qty:1,price:p.price,cost:p.cost});vNew(v)}});
  });
  v.querySelectorAll('[data-q]').forEach(function(i){i.onchange=function(){d.lines[+i.dataset.q].qty=Math.max(1,Math.round(num(i.value)));vNew(v)}});
  v.querySelectorAll('[data-p]').forEach(function(i){i.onchange=function(){d.lines[+i.dataset.p].price=num(i.value);vNew(v)}});
  v.querySelectorAll('[data-x]').forEach(function(i){i.onclick=function(){d.lines.splice(+i.dataset.x,1);vNew(v)}});
  $('#ds').onchange=function(e){d.discount=Math.max(0,num(e.target.value));vNew(v)};
  $('#pd').onchange=function(e){d.paid=e.target.value==='1'};
  function fin(pr){
    if(!d.lines.length){toast('أضف صنف واحد على الأقل');return}
    var sb=d.lines.reduce(function(s,l){return s+l.qty*l.price},0);
    var inv={id:uid(),no:(db.invoices.reduce(function(m,i){return Math.max(m,i.no)},0)+1),date:today(),customerId:d.customerId,customerName:d.customerName||'عميل نقدي',lines:d.lines,discount:d.discount,paid:d.paid,total:Math.max(0,sb-d.discount)};
    inv.lines.forEach(function(l){var p=prod(l.pid);if(p)p.stock-=l.qty});
    db.invoices.push(inv);save();if(d.orderId&&fs)fs.collection('orders').doc(d.orderId).update({recorded:true,status:'تم التسجيل'}).catch(function(){});state.draft=null;toast('تم حفظ الفاتورة');
    if(pr){state.viewInv=inv.id;go('print')}else go('inv');
  }
  $('#sv').onclick=function(){fin(true)};$('#sv2').onclick=function(){fin(false)};
}

/* ---------- الفواتير والطباعة ---------- */
function vInv(v){
  var h='<h2>الفواتير</h2>';
  if(!db.invoices.length)h+='<div class="card muted">لسه مفيش فواتير.</div>';
  else{h+='<div class="card scroll"><table><tr><th>رقم</th><th>التاريخ</th><th>العميل</th><th>الصافي</th><th>الدفع</th><th></th></tr>';
    db.invoices.slice().reverse().forEach(function(i){h+='<tr><td>'+i.no+'</td><td>'+i.date+'</td><td>'+esc(i.customerName)+'</td><td>'+money(i.total)+'</td><td>'+(i.paid?'<span class="tag ok">مدفوعة</span>':'<button class="b s" data-pay="'+i.id+'">آجل - سجل الدفع</button>')+'</td><td><button class="b g s" data-v="'+i.id+'">عرض</button></td></tr>'});
    h+='</table></div>'}
  v.innerHTML=h;
  v.querySelectorAll('[data-v]').forEach(function(b){b.onclick=function(){state.viewInv=b.dataset.v;go('print')}});
  v.querySelectorAll('[data-pay]').forEach(function(b){b.onclick=function(){db.invoices.find(function(i){return i.id===b.dataset.pay}).paid=true;save();vInv(v)}});
}
function vPrint(v){
  var i=db.invoices.find(function(x){return x.id===state.viewInv});if(!i){go('inv');return}
  var h='<div class="no-print row" style="margin-bottom:10px"><button class="b" id="pr">طباعة</button><button class="b g" id="bk">رجوع</button></div><div class="inv card"><div class="row" style="align-items:flex-start"><div><h1>التوحيد</h1><div class="muted">لتجارة وتوزيع وتوريد البضائع</div><div dir="ltr" style="text-align:right">01552629117</div></div><div style="text-align:left"><b>فاتورة رقم '+i.no+'</b><br>التاريخ: '+i.date+'<br>العميل: '+esc(i.customerName)+'</div></div><hr>'+
  '<table><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr>';
  i.lines.forEach(function(l){h+='<tr><td>'+esc(l.name)+'</td><td>'+l.qty+'</td><td>'+money(l.price)+'</td><td>'+money(l.qty*l.price)+'</td></tr>'});
  h+='</table><p>خصم: '+money(i.discount)+'</p><p><b style="font-size:20px">الصافي: '+money(i.total)+'</b></p><p>حالة الدفع: '+(i.paid?'مدفوعة':'آجل')+'</p><p class="muted" style="text-align:center">التوحيد - سرعة في التوريد ودقة في الحسابات</p></div>';
  v.innerHTML=h;$('#pr').onclick=function(){window.print()};$('#bk').onclick=function(){go('inv')};
}

/* ---------- إدارة الأصناف ---------- */
function vItems(v){
  var q=norm(state.itQ);
  var list=db.products.filter(function(p){return !q||norm(p.name).indexOf(q)>-1||p.code.toLowerCase().indexOf(q)>-1});
  var h='<h2>إدارة الأصناف ('+db.products.length+')</h2><div class="row"><input id="q" placeholder="ابحث..." value="'+esc(state.itQ)+'"><button class="b fit" id="add">+ صنف جديد</button></div><div class="card scroll" style="margin-top:10px"><table><tr><th>الصنف</th><th>التكلفة</th><th>البيع</th><th>الرصيد</th><th></th></tr>';
  list.slice(0,state.itN).forEach(function(p){h+='<tr><td>'+esc(p.name)+'</td><td>'+money(p.cost)+'</td><td>'+money(p.price)+'</td><td><span class="tag '+(p.stock<=0?'no':p.stock<=5?'w':'ok')+'">'+p.stock+'</span></td><td><button class="b g s" data-e="'+p.id+'">تعديل</button></td></tr>'});
  h+='</table></div>';
  if(list.length>state.itN)h+='<p style="text-align:center"><button class="b g" id="more">عرض المزيد</button></p>';
  v.innerHTML=h;
  bindSearch('#q',function(x){state.itQ=x;state.itN=50;vItems(v);var i=$('#q');i.focus();i.setSelectionRange(x.length,x.length)});
  var m=$('#more');if(m)m.onclick=function(){state.itN+=50;vItems(v)};
  $('#add').onclick=function(){itemDialog(null,v)};
  v.querySelectorAll('[data-e]').forEach(function(b){b.onclick=function(){itemDialog(prod(b.dataset.e),v)}});
}
function itemDialog(p,v){
  var n=!p;p=p||{id:'P'+uid(),code:'TWH-'+('00'+(db.products.length+1)).slice(-3),name:'',cost:0,price:0,stock:0,img:''};
  dialog('<h3>'+(n?'صنف جديد':'تعديل صنف')+'</h3><label>الاسم</label><input id="a1" value="'+esc(p.name)+'"><div class="row"><div><label>سعر التكلفة</label><input id="a2" type="number" step="0.01" value="'+p.cost+'"></div><div><label>سعر البيع</label><input id="a3" type="number" step="0.01" value="'+p.price+'"></div></div><label>الرصيد (عدد القطع)</label><input id="a4" type="number" value="'+p.stock+'"><label>رابط صورة (اختياري)</label><input id="a5" value="'+esc(p.img)+'"><div class="row" style="margin-top:12px"><button class="b" id="ok">حفظ</button>'+(n?'':'<button class="b r fit" id="del">حذف</button>')+'<button class="b g fit" id="cl">إلغاء</button></div>');
  $('#cl').onclick=closeDlg;
  $('#ok').onclick=function(){var nm=$('#a1').value.trim();if(!nm){toast('اكتب الاسم');return}
    p.name=nm;p.cost=num($('#a2').value);p.price=num($('#a3').value);p.stock=Math.round(num($('#a4').value));p.img=$('#a5').value.trim();
    if(n)db.products.unshift(p);save();closeDlg();vItems(v)};
  var d=$('#del');if(d)d.onclick=function(){if(confirm('تحذف الصنف؟')){db.products=db.products.filter(function(x){return x.id!==p.id});delete cart[p.id];saveCart();save();closeDlg();vItems(v)}};
}

/* ---------- العملاء ---------- */
function custDialog(c,cb){
  var n=!c;c=c||{id:'C'+uid(),name:'',phone:'',place:''};
  dialog('<h3>'+(n?'عميل جديد':'تعديل عميل')+'</h3><label>الاسم</label><input id="a1" value="'+esc(c.name)+'"><label>التليفون</label><input id="a2" inputmode="tel" value="'+esc(c.phone)+'"><label>المكان (اختياري)</label><input id="a3" value="'+esc(c.place||'')+'"><div class="row" style="margin-top:12px"><button class="b" id="ok">حفظ</button><button class="b g fit" id="cl">إلغاء</button></div>');
  $('#cl').onclick=closeDlg;
  $('#ok').onclick=function(){var nm=$('#a1').value.trim();if(!nm){toast('اكتب الاسم');return}c.name=nm;c.phone=$('#a2').value.trim();c.place=$('#a3').value.trim();if(n)db.customers.push(c);save();closeDlg();cb(c)};
}
function vCust(v){
  var h='<h2>العملاء</h2><p><button class="b" id="add">+ عميل جديد</button></p>';
  if(!db.customers.length)h+='<div class="card muted">لسه مفيش عملاء. هيتضافوا من شاشة الفاتورة أو من هنا.</div>';
  else{h+='<div class="card scroll"><table><tr><th>الاسم</th><th>التليفون</th><th>الفواتير</th><th>عليه</th><th></th></tr>';
    db.customers.forEach(function(c){var n=db.invoices.filter(function(i){return i.customerId===c.id}).length,o=owes(c.id);h+='<tr><td>'+esc(c.name)+'</td><td dir="ltr">'+esc(c.phone)+'</td><td>'+n+'</td><td class="'+(o>0?'neg':'')+'">'+money(o)+'</td><td><button class="b g s" data-e="'+c.id+'">تعديل</button></td></tr>'});
    h+='</table></div>'}
  v.innerHTML=h;
  $('#add').onclick=function(){custDialog(null,function(){vCust(v)})};
  v.querySelectorAll('[data-e]').forEach(function(b){b.onclick=function(){custDialog(db.customers.find(function(c){return c.id===b.dataset.e}),function(){vCust(v)})}});
}

/* ---------- المصاريف ---------- */
var CATS=['إيجار','مرتبات','نقل وشحن','كهرباء ومياه','تسويق','أخرى'];
function vExp(v){
  var h='<h2>المصاريف</h2><div class="card"><label>البند</label><select id="c">'+CATS.map(function(c){return '<option>'+c+'</option>'}).join('')+'</select><label>المبلغ (ج.م)</label><input id="a" type="number" min="0" step="0.01"><label>التاريخ</label><input id="d" type="date" value="'+today()+'"><label>ملاحظة (اختياري)</label><input id="n"><p><button class="b" id="ok">إضافة المصروف</button></p></div><div class="card scroll"><table><tr><th>التاريخ</th><th>البند</th><th>المبلغ</th><th></th></tr>';
  db.expenses.slice().sort(function(a,b){return a.date<b.date?1:-1}).forEach(function(x){h+='<tr><td>'+x.date+'</td><td>'+esc(x.cat)+(x.note?'<br><small class="muted">'+esc(x.note)+'</small>':'')+'</td><td>'+money(x.amount)+'</td><td><button class="b r s" data-x="'+x.id+'">×</button></td></tr>'});
  v.innerHTML=h+'</table></div>';
  $('#ok').onclick=function(){var a=num($('#a').value);if(a<=0){toast('اكتب المبلغ');return}db.expenses.push({id:uid(),cat:$('#c').value,amount:a,date:$('#d').value||today(),note:$('#n').value.trim()});save();vExp(v)};
  v.querySelectorAll('[data-x]').forEach(function(b){b.onclick=function(){db.expenses=db.expenses.filter(function(x){return x.id!==b.dataset.x});save();vExp(v)}});
}

/* ---------- التقارير ---------- */
function vRep(v){
  var months={};db.invoices.forEach(function(i){months[i.date.slice(0,7)]=1});db.expenses.forEach(function(x){months[x.date.slice(0,7)]=1});
  var ml=Object.keys(months).sort().reverse();
  var h='<h2>التقارير</h2><div class="card"><h3>الربح بالشهر</h3>';
  if(!ml.length)h+='<p class="muted">لسه مفيش بيانات.</p>';
  else{h+='<div class="scroll"><table><tr><th>الشهر</th><th>المبيعات</th><th>تكلفة البضاعة</th><th>المصاريف</th><th>الربح</th></tr>';
    ml.forEach(function(m){var p=profitOf(db.invoices.filter(function(i){return i.date.slice(0,7)===m}),m);h+='<tr><td>'+m+'</td><td>'+money(p.sales)+'</td><td>'+money(p.cogs)+'</td><td>'+money(p.exp)+'</td><td class="'+(p.profit>=0?'pos':'neg')+'">'+money(p.profit)+'</td></tr>'});h+='</table></div><p class="muted">الربح = المبيعات - تكلفة البضاعة - المصاريف</p>'}
  h+='</div><div class="card"><h3>المبيعات بالأيام (آخر 14 يوم)</h3>';
  var days={};db.invoices.forEach(function(i){days[i.date]=(days[i.date]||0)+i.total});
  var dk=Object.keys(days).sort().reverse().slice(0,14),mx=Math.max.apply(null,dk.map(function(k){return days[k]}).concat([1]));
  if(!dk.length)h+='<p class="muted">لسه مفيش مبيعات.</p>';
  dk.forEach(function(k){h+='<div style="margin:6px 0"><small>'+k+' - '+money(days[k])+'</small><div class="bar" style="width:'+Math.max(2,days[k]/mx*100)+'%"></div></div>'});
  h+='</div><div class="card"><h3>الأكثر مبيعًا</h3>';
  var b=best(db.invoices).slice(0,10);
  if(b.length){h+='<table>';b.forEach(function(x){h+='<tr><td>'+esc(x.name)+'</td><td>'+x.q+' قطعة</td><td>'+money(x.t)+'</td></tr>'});h+='</table>'}else h+='<p class="muted">لسه مفيش مبيعات.</p>';
  h+='</div><div class="card"><h3>أفضل العملاء</h3>';
  var cm={};db.invoices.forEach(function(i){var k=i.customerName;cm[k]=(cm[k]||0)+i.total});
  var cl=Object.keys(cm).sort(function(a,b){return cm[b]-cm[a]}).slice(0,10);
  if(cl.length){h+='<table>';cl.forEach(function(k){h+='<tr><td>'+esc(k)+'</td><td>'+money(cm[k])+'</td></tr>'});h+='</table>'}else h+='<p class="muted">لسه مفيش مبيعات.</p>';
  v.innerHTML=h+'</div>';
}

/* ---------- نسخة احتياطية ---------- */
function vBak(v){
  v.innerHTML='<h2>نسخة احتياطية</h2><div class="card"><p>الفواتير والعملاء والمصاريف محفوظة على الجهاز ده بس. لو مسحت بيانات المتصفح هتضيع، فنزّل نسخة كل فترة.</p><button class="b" id="ex">تنزيل نسخة</button></div><div class="card"><p>رفع نسخة قديمة (هتحل محل البيانات الحالية):</p><input type="file" id="f" accept=".json"></div><div class="card"><p>الأصناف والأسعار والطلبات محفوظة أونلاين، وأي تعديل بتعمله هنا بيظهر عند العملاء على كل الأجهزة. الفواتير والعملاء والمصاريف محفوظة على الجهاز ده بس.</p></div>';
  $('#ex').onclick=function(){var b=new Blob([JSON.stringify({v:2,at:new Date().toISOString(),products:db.products,customers:db.customers,invoices:db.invoices,expenses:db.expenses})],{type:'application/json'});var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='tawheed-backup-'+today()+'.json';a.click()};
  $('#f').onchange=function(e){var r=new FileReader();r.onload=function(){try{var o=JSON.parse(r.result);if(!Array.isArray(o.products)||!Array.isArray(o.invoices))throw 0;if(!confirm('هتستبدل كل البيانات الحالية. متأكد؟'))return;db.products=o.products;db.customers=o.customers||[];db.invoices=o.invoices;db.expenses=o.expenses||[];save();toast('تم الرفع')}catch(x){toast('الملف مش صالح')}};if(e.target.files[0])r.readAsText(e.target.files[0])};
}
render();
})();
