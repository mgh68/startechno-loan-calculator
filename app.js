import {SCHEMES,ANNUAL_BANK_RATE,MILLION,automaticOffers,manualOffers,parseAmount,formatToman,formatMillion,suggestMessages} from './calculator.js?v=a850c93e';

const $=id=>document.getElementById(id);
const form=$('calculator-form'), invoiceField=$('invoice'), creditField=$('custom-credit'), roundField=$('rounding');
const monthField=$('months'), digiModeField=$('digipay-method');
const content=$('results-content'), subtitle=$('results-subtitle'), error=$('form-error');
const filters=$('filters'), dialog=$('info-dialog');
let offers=[];
let companyFilter='all';

const PERSIAN_DIGITS='۰۱۲۳۴۵۶۷۸۹';
const faNum=n=>Number(n).toLocaleString('fa-IR');
const currencyShort=n=>formatToman(n);
const pRate=n=>(n*100).toLocaleString('fa-IR',{maximumFractionDigits:2})+'٪';
const escapeHTML=str=>String(str).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[ch]));

// Light is the first-visit default; a user's explicit toggle is remembered.
let savedTheme=null;
try{savedTheme=localStorage.getItem('startechno-theme')}catch{}
setTheme(savedTheme==='dark'?'dark':'light',false);
function setTheme(theme,persist=true){
  document.documentElement.dataset.theme=theme;
  $('theme-label').textContent=theme==='dark'?'حالت روشن':'حالت تاریک';
  $('theme-toggle').setAttribute('aria-label',theme==='dark'?'تغییر به حالت روشن':'تغییر به حالت تاریک');
  document.querySelector('meta[name="theme-color"]').setAttribute('content',theme==='dark'?'#0b0d17':'#f7f7fc');
  if(persist){try{localStorage.setItem('startechno-theme',theme)}catch{}}
}
$('theme-toggle').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));

const INFO={
  gsm:`<h3>طرح‌های GSMPAY</h3><table><thead><tr><th>بانک</th><th>سقف اعتبار</th><th>بازپرداخت</th></tr></thead><tbody><tr><td>بلوبانک</td><td>۱۰۰٬۰۰۰٬۰۰۰ تومان</td><td>۱۲ ماه</td></tr><tr><td>های‌بانک</td><td>۲۰۰٬۰۰۰٬۰۰۰ تومان</td><td>۲۴ ماه</td></tr></tbody></table><p>سود سالانه بانکی: <b>۲۳٪</b>؛ کارمزد ارائه اعتبار: <b>۱۴.۵٪ اعتبار</b>؛ اختلاف خرید نقد و اقساط: <b>۵٪ کل فاکتور</b>.</p><h3>شرایط و مدارک</h3><ul><li>رتبه اعتباری بانکی موردنیاز</li><li>یک فقره چک ضمانت صیادی بنفش به نام خود متقاضی</li></ul><p class="note">کارمزد ارائه اعتبار به‌صورت نقدی و پیش از خرید پرداخت می‌شود؛ اعتبار بانکی به همان مبلغ اسمی باقی می‌ماند. مبلغ نقدی لازم برای پوشش اختلاف فاکتور و هزینه‌ها در نتیجه جداگانه نمایش داده می‌شود.</p>`,
  digi:`<h3>طرح‌های ۱۲ ماهه دیجی‌پی</h3><table><thead><tr><th>اعتبار ثابت</th><th>بانک</th></tr></thead><tbody><tr><td>۷۰٬۰۰۰٬۰۰۰ تومان</td><td>صادرات یا ملت</td></tr><tr><td>۱۰۰٬۰۰۰٬۰۰۰ تومان</td><td>صادرات یا ملت</td></tr><tr><td>۱۵۰٬۰۰۰٬۰۰۰ تومان</td><td>ملت</td></tr><tr><td>۲۰۰٬۰۰۰٬۰۰۰ تومان</td><td>ملت</td></tr></tbody></table><p>سود بانکی: <b>۲۳٪ سالانه</b>؛ <b>هزینه تهیه اشتراک دیجی‌پی ۱۴.۵٪ اعتبار</b>.</p><h3>اختلاف خرید نقد و اقساط</h3><ul><li>اعتبار ماهانه و وام بانکی: <b>۹٪ کل فاکتور</b></li><li>اعتبار شش‌قسطه: <b>۱۵٪ کل فاکتور</b></li></ul><h3>روش دریافت اشتراک و مدارک</h3><ul><li>هزینه اشتراک: پرداخت نقدی یا کسر از اعتبار</li><li>رتبه اعتباری بانکی موردنیاز</li><li>چک صیادی بنفش به نام خود متقاضی یا سفته الکترونیک</li></ul><p class="note"><b>اعتبار شش‌قسطه (BNPL):</b> امکان خرید اعتباری دیجی‌پی و پرداخت در ۶ قسط، تا سقف اعتبار تخصیص‌یافته به شما، در فروشگاه ما به‌صورت حضوری و آنلاین برقرار است. این خدمت صرفاً معرفی شده و جزو محاسبات وام نیست.</p>`,
  azki:`<h3>طرح‌های ازکی‌وام</h3><table><thead><tr><th>بازپرداخت</th><th>اعتبار</th><th>کارمزد ارائه اعتبار</th></tr></thead><tbody><tr><td>۶ ماه</td><td>۳۰٬۰۰۰٬۰۰۰ تا ۳۰۰٬۰۰۰٬۰۰۰ تومان</td><td>۸٪</td></tr><tr><td>۱۲ ماه</td><td>۳۰٬۰۰۰٬۰۰۰ تا ۱۰۰٬۰۰۰٬۰۰۰ تومان</td><td>۱۵٪</td></tr><tr><td>۱۸ ماه</td><td>۳۰٬۰۰۰٬۰۰۰ تا ۳۰۰٬۰۰۰٬۰۰۰ تومان</td><td>۱۹.۵٪</td></tr><tr><td>۲۴ ماه</td><td>۳۰٬۰۰۰٬۰۰۰ تا ۳۰۰٬۰۰۰٬۰۰۰ تومان</td><td>۲۴٪</td></tr></tbody></table><p>سود بانکی: <b>۲۳٪ سالانه</b>؛ اختلاف خرید نقد و اقساط: <b>۴٪ کل فاکتور</b>؛ کارمزد اعتبار از خود اعتبار کسر می‌شود.</p><p>بانک‌های طرف قرارداد بسته به نوع طرح: بلو، ملت، تجارت و اقتصاد نوین.</p><h3>شرایط و مدارک</h3><ul><li>رتبه اعتباری بانکی موردنیاز</li><li>یک برگ چک صیادی بنفش به نام خود متقاضی</li><li>طرح ۱۲ ماهه و طرح ۶ ماهه تا سقف ۱۰۰٬۰۰۰٬۰۰۰ تومان: مدارک اصلی فوق</li><li>طرح ۶ ماهه برای مبالغ بالای ۱۰۰٬۰۰۰٬۰۰۰ تومان، و تمام طرح‌های ۱۸ و ۲۴ ماهه: مدارک شغلی نیز الزامی است.</li><li>کارمندان دولتی و خصوصی، بازنشستگان و مستمری‌بگیران: آخرین فیش حقوقی مهرشده</li><li>مشاغل آزاد: پرینت گردش سه‌ماهه حساب</li></ul><p class="note">در پیشنهاد پوشش کامل هزینه‌ها، مازاد اعتبار مؤثر نسبت به فاکتور حداکثر ۵٪ در نظر گرفته می‌شود؛ امکان استفاده از اعتبار بیشتر از قیمت واقعی کالا تابع ضوابط ارائه‌دهنده است.</p>`
};
const INFO_TITLES={gsm:'GSMPAY | جی‌اس‌ام‌پی',digi:'DigiPay | دیجی‌پی',azki:'AzkiVam | ازکی‌وام'};
let dialogOpener=null;
document.querySelectorAll('[data-info]').forEach(button=>button.addEventListener('click',()=>{
  const key=button.dataset.info;
  dialogOpener=button;
  $('dialog-title').textContent=INFO_TITLES[key];
  $('dialog-content').innerHTML=INFO[key];
  dialog.showModal();
}));
$('dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
dialog.addEventListener('close',()=>dialogOpener?.focus());

function getSettings(){
  const invoice=parseAmount(invoiceField.value);
  const hasCredit=creditField.value.trim().length>0;
  const credit=hasCredit?parseAmount(creditField.value):null;
  const round=parseAmount(roundField.value);
  const months=monthField.value;
  const digiMode=digiModeField.value;
  let problem='';
  if(invoiceField.value.trim() && !(Number.isFinite(invoice)&&invoice>0&&invoice<=1e12))problem='قیمت فاکتور باید عددی مثبت و معتبر باشد.';
  else if(hasCredit && !(Number.isFinite(credit)&&credit>0&&credit<=1e12))problem='مبلغ اعتبار دلخواه باید عددی مثبت و معتبر باشد.';
  else if(!(Number.isFinite(round)&&round>=.1&&round<=100))problem='گام گرد کردن باید بین ۰.۱ و ۱۰۰٬۰۰۰٬۰۰۰ تومان باشد.';
  return {invoice,credit,round,months,digiMode,problem,empty:!invoiceField.value.trim()};
}
function paint(){
  const state=getSettings();
  error.classList.toggle('hidden',!state.problem);
  error.textContent=state.problem;
  if(state.problem){offers=[];filters.hidden=true;content.innerHTML='<div class="empty-state"><p>ابتدا اطلاعات واردشده را اصلاح کنید.</p></div>';subtitle.textContent='اطلاعات ورودی نیاز به اصلاح دارد.';$('results-count').classList.add('hidden');$('results-info').innerHTML='';return;}
  if(state.empty){offers=[];filters.hidden=true;subtitle.textContent='برای شروع، قیمت فاکتور را وارد کنید.';$('results-count').classList.add('hidden');$('results-info').innerHTML='';content.innerHTML=`<div class="empty-state"><div class="empty-shape">٪</div><h3>آماده محاسبه هستیم!</h3><p>مبلغ فاکتور را در کادر بالا وارد کنید تا پیشنهادهای اعتباری هر سه شرکت با جزئیات اقساط نمایش داده شوند.</p><button class="link-button" type="button" id="example-button">مشاهده نمونه برای فاکتور ۱۲۰٬۰۰۰٬۰۰۰ تومانی ←</button></div>`;bindExample();return;}
  offers=state.credit===null?automaticOffers(state.invoice,{months:state.months,roundingMillions:state.round,digiMode:state.digiMode}):manualOffers(state.invoice,state.credit,{months:state.months,digiMode:state.digiMode});
  const termLabel=state.months==='all'?'تمام دوره‌های مجاز':`بازپرداخت ${faNum(state.months)} ماهه`;
  subtitle.textContent=state.credit===null?`پیشنهادهای خودکار برای فاکتور ${formatToman(state.invoice)} · ${termLabel}`:`طرح‌های سازگار با اعتبار دلخواه ${formatToman(state.credit)} · ${termLabel}`;
  const notes=[];
  if(state.credit!==null)notes.push(...suggestMessages(state.invoice,state.credit,state.months));
  if(!offers.some(o=>o.kind==='cover')&&state.credit===null)notes.push('اگر گزینه «پوشش کامل هزینه‌ها» نمایش داده نشده، اعتباری با مازاد مؤثر حداکثر ۵٪ فاکتور در طرح‌های مجاز پیدا نشده است.');
  if(state.credit===null)notes.push('در GSMPAY کارمزد اعتبار نقدی است؛ بنابراین اعتبار بالاتر از فاکتور به‌عنوان پوشش هزینه‌ها پیشنهاد نمی‌شود.');
  $('results-info').innerHTML=notes.map(n=>`<div class="notice">${escapeHTML(n)}</div>`).join('');
  if(companyFilter!=='all' && !offers.some(o=>o.scheme.company===companyFilter)){
    companyFilter='all';
    document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.company==='all'));
  }
  filters.hidden=offers.length===0;
  for(const company of ['all','gsm','digi','azki']){
    const count=company==='all'?offers.length:offers.filter(o=>o.scheme.company===company).length;
    $(`count-${company}`).textContent=faNum(count);
  }
  updateVisible();
}
function updateVisible(){
  const visible=offers.filter(o=>companyFilter==='all'||o.scheme.company===companyFilter);
  $('results-count').textContent=faNum(visible.length)+' پیشنهاد';
  $('results-count').classList.toggle('hidden',!offers.length);
  if(!visible.length){
    content.innerHTML=`<div class="empty-state"><div class="empty-shape">!</div><h3>پیشنهاد سازگاری پیدا نشد</h3><p>با مبلغ اعتبار، مدت بازپرداخت و شرایط انتخاب‌شده، گزینه‌ای در این گروه پیدا نشد. برای بررسی گزینه‌های دیگر، فیلتر یا مبلغ را تغییر دهید.</p></div>`;return;
  }
  const groups=[['gsm','GSMPAY | جی‌اس‌ام‌پی'],['digi','DigiPay | دیجی‌پی'],['azki','AzkiVam | ازکی‌وام']];
  content.innerHTML=groups.map(([company,title])=>{
    const cards=visible.filter(o=>o.scheme.company===company);
    if(!cards.length)return '';
    return `<section class="company-section" aria-label="${title}"><div class="company-heading"><h3>${title}</h3><span class="company-count">${faNum(cards.length)} پیشنهاد</span></div><div class="cards-grid">${cards.map(cardHTML).join('')}</div></section>`;
  }).join('');
}
// Display only. The calculator remains the source of all payable totals.
function cashBreakdown(o) {
  const deducted=o.chargeMode==='deduct';
  const fees=o.creditFee+o.invoiceFee;
  const gap=Math.max(0,o.invoice-o.credit);
  const covered=deducted?Math.min(fees,Math.max(0,o.credit-o.invoice)):0;
  const row=(label,n,sign='')=>`<div class="cash-line"><span>${label}</span><bdi dir="rtl"><bdi dir="ltr">${sign}</bdi> ${formatToman(n)}</bdi></div>`;
  const feeRound=Math.round(fees)-Math.round(o.creditFee)-Math.round(o.invoiceFee);
  const rounding=Math.round(o.cashNeeded)-(Math.round(fees)+Math.round(gap)-Math.round(covered));
  return `<section class="cash-breakdown" aria-label="ریز وجه نقد موردنیاز">
    <div class="cash-heading">${deducted?'کسر هزینه‌ها از اعتبار':'پرداخت نقدی هزینه‌ها'}</div>
    ${row((o.scheme.company==='digi'?'هزینه اشتراک دیجی‌پی':'کارمزد ارائه اعتبار')+' ('+pRate(o.scheme.fee)+' اعتبار)',o.creditFee)}
    ${row('اختلاف نقد و اقساط ('+pRate(o.scheme.invoiceFee)+' کل فاکتور)',o.invoiceFee,'+')}
    ${feeRound?row('گرد کردن هزینه‌ها به تومان',Math.abs(feeRound),feeRound>0?'+':'−'):''}
    <div class="cash-subtotal">${row(deducted?'جمع کسرشده از اعتبار':'جمع هزینه‌های نقدی',fees,'=')}</div>
    ${row('کسری فاکتور پیش از هزینه‌ها',gap,'+')}
    ${covered>0?row('پوشش هزینه‌ها از محل اعتبار مازاد',covered,'−'):''}
    ${rounding?row('گرد کردن به تومان',Math.abs(rounding),rounding>0?'+':'−'):''}
    <p>${deducted?(o.cashNeeded>0?'مبلغ نقدی، فاصلهٔ قیمت فاکتور تا اعتبار مؤثر است. هزینه‌های کسرشده را دوباره نپردازید.':'اعتبار مؤثر کل فاکتور را پوشش می‌دهد.'):'هزینه‌ها نقدی پرداخت می‌شوند و از اصل اعتبار کم نمی‌شوند.'}</p>
  </section>`;
}
function cardHTML(o){
  const name=o.scheme.name;
  const titleKind={equal:'اعتبار معادل فاکتور',lower:'اعتبار پایین‌تر',near:'اعتبار نزدیک به پوشش',cover:'پوشش هزینه‌ها',manual:'اعتبار انتخابی شما'}[o.kind];
  const hasSurplus=o.surplus>1;
  const upfront=o.chargeMode==='upfront';
  const paymentMethod=o.scheme.company==='digi'?(upfront?'اشتراک نقدی':'کسر اشتراک از اعتبار'):(upfront?'کارمزد نقدی':'کسر کارمزد از اعتبار');
  const docs=o.documents.map(doc=>`<li>${escapeHTML(doc)}</li>`).join('');
  let caution='';
  if(hasSurplus) caution=o.isOverLimit?'مازاد اعتبار مؤثر بیش از ۵٪ فاکتور است؛ این نتیجه فقط در حالت اعتبار دستی نمایش داده می‌شود.':'مازاد اعتبار مؤثر نتیجه ریاضی است؛ استفاده عملی از آن باید با شرکت تأمین‌کننده تأیید شود.';
  const extraCash=upfront?'هزینه اشتراک یا کارمزد اعتبار پیش از خرید نقدی پرداخت می‌شود.':'هر دو هزینه در اعتبار مؤثر لحاظ شده‌اند.';
  return `<article class="result-card ${o.kind==='cover'?'cover':''}">
    <div class="result-top"><div class="result-top-right"><div class="plan-title">${escapeHTML(name)}</div><div class="plan-subtitle">${escapeHTML(o.scheme.bank)} · ${faNum(o.scheme.months)} ماه · ${paymentMethod}</div></div><span class="kind-tag">${titleKind}</span></div>
    <div class="amount-block"><div><div class="amount-label">اعتبار بانکی</div><div class="amount-value">${formatToman(o.credit)}</div></div><div class="mini-meta"><div class="amount-label">سود سالانه</div><strong>${pRate(ANNUAL_BANK_RATE)}</strong></div></div>
    <div class="row-values">
      <div class="data-row"><span>${upfront?'اعتبار بانکی قابل استفاده':'اعتبار مؤثر پس از کسر هزینه‌ها'}</span><strong>${formatToman(o.effective)}</strong></div>
      ${hasSurplus?`<div class="data-row"><span>مازاد محاسباتی اعتبار</span><strong>${formatToman(o.surplus)}</strong></div>`:''}
    </div>
    ${cashBreakdown(o)}
    <div class="card-highlight"><div><label>جمع وجه نقد موردنیاز</label><strong class="${o.cashNeeded<1?'zero-cash':'cash'}">${formatToman(o.cashNeeded)}</strong></div><div><label>هر قسط ماهانه</label><strong class="monthly">${formatToman(o.repayment.monthly)}</strong></div></div>
    ${caution?`<p class="card-warning">${escapeHTML(caution)}</p>`:''}
    <details class="detail-box"><summary>جزئیات کامل هزینه‌ها، اقساط و مدارک</summary><div class="details-inner">
      <div class="data-row"><span>اصل تسهیلات</span><strong>${formatToman(o.credit)}</strong></div>
      <div class="data-row"><span>مجموع سود بانکی (تقریبی)</span><strong>${formatToman(o.repayment.interest)}</strong></div>
      <div class="data-row"><span>مجموع بازپرداخت بانکی (${faNum(o.scheme.months)} قسط)</span><strong>${formatToman(o.repayment.total)}</strong></div>
      <div class="data-row"><span>مجموع اقساط بانکی + وجه نقد موردنیاز</span><strong>${formatToman(o.totalOutlay)}</strong></div>
      <div class="data-row"><span>جمع هزینه‌های پرداختی به‌صورت نقدی</span><strong>${formatToman(upfront?o.creditFee+o.invoiceFee:0)}</strong></div>
      <div class="data-row"><span>جمع هزینه‌های کسرشده از اعتبار</span><strong>${formatToman(upfront?0:o.creditFee+o.invoiceFee)}</strong></div>
      <p><b>شرایط و مدارک:</b></p><ul class="docs-list">${docs}</ul>
      <p class="detail-note">${extraCash} مبلغ قسط تقریبی با روش اقساط مساوی و سود سالانه ۲۳٪ محاسبه شده و ممکن است با جدول قطعی بانک متفاوت باشد.</p>
    </div></details>
  </article>`;
}
function bindExample(){const b=$('example-button');if(b)b.addEventListener('click',()=>{invoiceField.value='120,000,000';paint();invoiceField.focus();});}
function normalizeInputOnBlur(field){
  const parsed=parseAmount(field.value);
  if(Number.isFinite(parsed)&&parsed>=0){
    field.value=parsed.toLocaleString('en-US',{maximumFractionDigits:2});
  }
}
function liveGroup(field){
  const before=field.value;
  const caret=field.selectionStart??before.length;
  const normalized=before.replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)))
    .replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
  const allowed=field===roundField?/[^0-9.]/g:/[^0-9]/g;
  const cleaned=normalized.replace(allowed,'');
  const dot=field===roundField?cleaned.indexOf('.'): -1;
  const digits=dot>=0?cleaned.slice(0,dot):cleaned;
  const rest=dot>=0?'.'+cleaned.slice(dot+1).replace(/\./g,''):'';
  const formatted=digits.replace(/\B(?=(\d{3})+(?!\d))/g,',')+rest;
  const prefix=normalized.slice(0,caret).replace(allowed,'');
  const count=prefix.length;
  let cursor=0,seen=0;
  while(cursor<formatted.length && seen<count){if(/[0-9.]/.test(formatted[cursor]))seen++;cursor++}
  field.value=formatted;
  field.setSelectionRange(cursor,cursor);
}
[invoiceField,creditField,roundField].forEach(field=>{
  field.addEventListener('input',()=>{liveGroup(field);paint();});
  field.addEventListener('blur',()=>{if(field.value.trim())normalizeInputOnBlur(field);});
});
[monthField,digiModeField].forEach(field=>field.addEventListener('change',paint));
form.addEventListener('submit',ev=>{ev.preventDefault();paint();if(!getSettings().problem && !getSettings().empty)$('results-section').scrollIntoView({behavior:'smooth',block:'start'});});
$('reset').addEventListener('click',()=>{form.reset();invoiceField.value='';creditField.value='';roundField.value='10';monthField.value='all';digiModeField.value='both';companyFilter='all';document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.company==='all'));paint();invoiceField.focus();});
document.querySelectorAll('.filter').forEach(button=>button.addEventListener('click',()=>{companyFilter=button.dataset.company;document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b===button));updateVisible();}));
paint();
