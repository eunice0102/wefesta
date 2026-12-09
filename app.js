'use strict';
const categories = [...new Set(products.map(p => p.category))];
const storageKey = 'wefesta-2026-work-quantities-v1';
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let activeCategory = categories[0];
let selections = products.map(() => [{option:0, qty:0}]);
try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Array.isArray(saved.selections)) {
        selections = products.map((p,i) => {
            const seen = new Set();
            const rows = (Array.isArray(saved.selections[i]) ? saved.selections[i] : []).filter(r => Number.isInteger(r.option) && r.option >= 0 && r.option < p.options.length && !seen.has(r.option) && seen.add(r.option)).map(r => ({option:r.option, qty:Math.max(0, Math.floor(Number(r.qty)||0))}));
            const purchased = rows.filter(r => r.qty > 0);
            return purchased.length ? purchased : [rows[0] || {option:0,qty:0}];
        });
        if (saved.rateVersion===2 && Number(saved.rate)>0) document.getElementById('exchange-rate').value = saved.rate;
    }
} catch (_) { /* Storage may be disabled in private browsing. */ }
function totals() {
    const total = products.reduce((sum,p,i) => sum + selections[i].reduce((s,r) => s + r.qty*p.price,0),0);
    const rate = Number(document.getElementById('exchange-rate').value);
    return {total,cards:Math.floor(total/50000),remaining:50000-total%50000,twd:Number.isFinite(rate)&&rate>0 ? Math.round(total/rate) : null};
}
function calculate() {
    const t=totals();
    document.getElementById('krw-total').textContent=t.total.toLocaleString();
    document.getElementById('twd-total').textContent=t.twd===null?'—':t.twd.toLocaleString();
    document.getElementById('md-bonus-count').textContent=t.cards;
    document.getElementById('md-status').textContent=`再 ₩${t.remaining.toLocaleString()} 可得第 ${t.cards+1} 張`;
    document.getElementById('md-progress').style.width=(t.total%50000)/500+'%';
    products.forEach((p,i)=>{const el=document.getElementById(`subtotal-${i}`);if(el)el.textContent=`小計 ₩${selections[i].reduce((s,r)=>s+r.qty*p.price,0).toLocaleString()}`;});
    try {localStorage.setItem(storageKey,JSON.stringify({selections,rateVersion:2,rate:document.getElementById('exchange-rate').value}));document.getElementById('save-status').textContent='選購內容已自動儲存';} catch(_){document.getElementById('save-status').textContent='此瀏覽器無法儲存，請保留購物清單';}
}
function render() {
    document.getElementById('tabs').innerHTML=categories.map((c,i)=>`<button id="tab-${i}" role="tab" aria-selected="${c===activeCategory}" aria-controls="item-list" tabindex="${c===activeCategory?0:-1}" data-category="${i}">${esc(c)}</button>`).join('');
    document.getElementById('item-list').setAttribute('aria-labelledby',`tab-${categories.indexOf(activeCategory)}`);
    document.getElementById('item-list').innerHTML=products.map((p,i)=>p.category!==activeCategory?'':`<article><a class="product-photo" href="${esc(p.image)}" target="_blank" rel="noopener noreferrer" aria-label="查看${esc(p.cn)}商品圖"><img src="${esc(p.image)}" alt="${esc(p.cn)}" loading="lazy" width="640" height="320"></a><h2>${esc(p.cn)}</h2><p class="kr">${esc(p.kr)}</p><div class="meta"><span class="price">₩${p.price.toLocaleString()}</span></div>${p.notes?`<details><summary>商品備註</summary><p>${esc(p.notes)}</p></details>`:''}${selections[i].map((r,j)=>`<div class="selection"><label class="work">作品／款式<select data-product="${i}" data-row="${j}" data-field="option">${p.options.map((o,k)=>`<option value="${k}" ${k===r.option?'selected':''} ${selections[i].some((other,l)=>l!==j&&other.option===k)?'disabled':''}>${esc(o)}</option>`).join('')}</select></label><label>數量<input class="quantity" type="number" min="0" step="1" value="${r.qty}" data-product="${i}" data-row="${j}" data-field="qty" aria-label="${esc(p.cn+' '+p.options[r.option]+' 數量')}"></label><button class="remove" data-remove="${i}" data-row="${j}" aria-label="移除${esc(p.cn+' '+p.options[r.option])}">移除</button></div>`).join('')}${selections[i].length<p.options.length?`<button class="add" data-add="${i}">＋ 新增其他作品／款式</button>`:''}<p class="subtotal" id="subtotal-${i}"></p></article>`).join('');
    calculate();
}
const tabs=document.getElementById('tabs');
tabs.addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(b){activeCategory=categories[Number(b.dataset.category)];render();document.getElementById(b.id).focus();}});
tabs.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();let i=categories.indexOf(activeCategory);i=e.key==='Home'?0:e.key==='End'?categories.length-1:(i+(e.key==='ArrowRight'?1:-1)+categories.length)%categories.length;activeCategory=categories[i];render();document.getElementById(`tab-${i}`).focus();});
const list=document.getElementById('item-list');
list.addEventListener('click',e=>{const add=e.target.closest('[data-add]'),remove=e.target.closest('[data-remove]');if(add){const i=Number(add.dataset.add);const option=products[i].options.findIndex((_,k)=>!selections[i].some(r=>r.option===k));if(option>=0)selections[i].push({option,qty:0});render();}if(remove){const i=Number(remove.dataset.remove);selections[i].splice(Number(remove.dataset.row),1);if(!selections[i].length)selections[i].push({option:0,qty:0});render();}});
list.addEventListener('change',e=>{const el=e.target;if(el.dataset.field==='option'){const i=Number(el.dataset.product),j=Number(el.dataset.row),option=Number(el.value);if(!selections[i].some((r,k)=>k!==j&&r.option===option))selections[i][j].option=option;render();}});
list.addEventListener('input',e=>{const el=e.target;if(el.dataset.field!=='qty')return;const i=Number(el.dataset.product),j=Number(el.dataset.row);const qty=Math.max(0,Math.floor(Number(el.value)||0));selections[i][j].qty=qty;if(el.value!==''&&Number(el.value)!==qty)el.value=qty;calculate();});
list.addEventListener('focusout',e=>{if(e.target.dataset.field==='qty'&&e.target.value==='')e.target.value=0;});
document.getElementById('exchange-rate').addEventListener('input',calculate);
document.getElementById('export').addEventListener('click', openShoppingList);
render();

function openShoppingList() {
    const page = window.open('', '_blank');
    if (!page) {
        alert('請允許此網站開啟彈出視窗，再查看購物清單。');
        return;
    }
    const t = totals();
    const receiptRate = document.getElementById('exchange-rate').value;
    const items = [];
    products.forEach((p,i) => selections[i].filter(r => r.qty > 0).forEach(r => {
        items.push({image:new URL(p.image,document.baseURI).href, category:p.category, name:p.cn, kr:p.kr, option:p.options[r.option], price:p.price, qty:r.qty, subtotal:p.price*r.qty});
    }));
    const groups = categories.map(category => {
        const selected = items.filter(item => item.category === category);
        if (!selected.length) return '';
        return `<section class="receipt-group"><h2>${esc(category)}</h2>${selected.map(item => `<article class="receipt-item"><img class="receipt-photo" src="${esc(item.image)}" alt="${esc(item.name)}"><div class="receipt-description"><h3>${esc(item.name)}</h3><p class="kr">${esc(item.kr)}</p><p class="variant">${esc(item.option)}</p></div><div class="receipt-price"><p>₩${item.price.toLocaleString()} × ${item.qty}</p><strong>₩${item.subtotal.toLocaleString()}</strong></div></article>`).join('')}</section>`;
    }).join('');
    const sharedStyle = document.querySelector('style').textContent;
    const header = document.querySelector('header').outerHTML;
    page.document.write(`<!DOCTYPE html><html lang="zh-TW"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>WEFESTA 購物清單</title><style>${sharedStyle}
        main.receipt{padding-bottom:40px}.receipt-title{text-align:center;margin:28px 0 12px}.receipt-toolbar{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:18px 0 28px}.receipt-group{margin-bottom:26px}.receipt-group>h2{margin:0 0 12px;padding-left:12px;border-left:5px solid #ffdc61}.receipt-item{display:flex;justify-content:space-between;gap:18px;margin-bottom:10px;break-inside:avoid}.receipt-photo{width:140px;height:110px;object-fit:contain;background:#f0f5f8;border-radius:10px}.receipt-description{flex:1;min-width:0}.receipt-item h3{margin:0 0 5px;font-size:18px}.variant{margin-bottom:0}.receipt-price{text-align:right;flex-shrink:0}.receipt-price p{font-size:14px;color:#5c7080}.receipt-price strong{color:#28658c;font-size:19px}.receipt-total{padding:24px;background:#fff;border:2px solid #252525;border-radius:16px;break-inside:avoid}.receipt-total p{display:flex;justify-content:space-between;gap:16px}.receipt-total h2{margin-bottom:18px}.receipt-total .grand-total{font-size:22px;font-weight:800;color:#28658c}.receipt-time{text-align:center;font-size:12px;color:#5c7080;margin-top:24px}@media(max-width:540px){.receipt-item{flex-direction:column;gap:4px}.receipt-photo{width:100%;height:160px}.receipt-price{display:flex;align-items:center;justify-content:space-between;text-align:left;gap:12px}}@media print{body{background:white!important}main.receipt{display:block!important;max-width:none;padding:0}.receipt-toolbar{display:none!important}.receipt-item,.receipt-total{box-shadow:none}.receipt-group>h2{break-after:avoid}.brand{font-size:46px}.receipt-total{border:1px solid #555}header{margin-bottom:18px}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
    </style></head><body><main class="receipt">${header}<h2 class="receipt-title">購物清單</h2><div class="receipt-toolbar"><button class="primary" id="receipt-pdf">匯出 PDF／列印</button><button class="remove" id="receipt-csv">匯出 CSV</button></div>${groups || '<article id="empty">尚未選購商品</article>'}<section class="receipt-total"><h2>訂購總計</h2><p><span>商品數量</span><strong>${items.reduce((sum,item)=>sum+item.qty,0)} 件</strong></p><p class="grand-total"><span>合計</span><span>₩${t.total.toLocaleString()}</span></p><p><span>預估台幣</span><strong>${t.twd===null?'請輸入有效匯率':'NT$ '+t.twd.toLocaleString()}</strong></p><p><span>匯率</span><span>1 TWD = ${esc(receiptRate)} KRW</span></p><p><span>滿額贈</span><strong>${t.cards} 張</strong></p></section><p class="receipt-time">${esc(new Date().toLocaleString('zh-TW'))}</p></main></body></html>`);
    page.document.close();
    page.document.getElementById('receipt-pdf').addEventListener('click', () => page.print());
    page.document.getElementById('receipt-csv').addEventListener('click', () => {
        const rows = [['分類','商品','韓文名稱','作品／款式','單價（KRW）','數量','小計（KRW）'], ...items.map(item=>[item.category,item.name,item.kr,item.option,item.price,item.qty,item.subtotal]), [], ['合計（KRW）',t.total], ['預估台幣（TWD）',t.twd??''], ['匯率（KRW/TWD）',receiptRate], ['滿額贈（張）',t.cards]];
        const csv = '\uFEFF' + rows.map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(',')).join('\r\n');
        const url = page.URL.createObjectURL(new page.Blob([csv], {type:'text/csv;charset=utf-8;'}));
        const link = page.document.createElement('a');
        link.href=url; link.download='WEFESTA_購物清單.csv'; link.click();
        page.setTimeout(()=>page.URL.revokeObjectURL(url),1000);
    });
    page.opener = null;
}
