(()=> {
 const URL='https://usdcgcgbjvwxcekjbwvv.supabase.co';
 const KEY='sb_publishable_mTGABGdZ0OgAYrSTa_3vEA_gxYOetv6';
 const db=window.supabase.createClient(URL,KEY);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const urlFor=path=>db.storage.from('alexia-fotos').getPublicUrl(path).data.publicUrl;
 const categoryNames={'banho-de-gel':'Banho de gel','molde-f1':'Alongamento de molde F1','maos-simples':'Mãos simples','postica-realista':'Postiça Realista','manutencao-gel':'Manutenção em Gel','pes-simples':'Pés simples','nail-art':'Nail Art'};
 async function init(){
  const {data,error}=await db.from('site_images').select('id,title,category,storage_path,sort_order,alt_text').eq('is_active',true).order('sort_order').order('created_at');
  if(error||!data?.length)return;
  const photos=data.map(x=>({...x,url:urlFor(x.storage_path)}));
  const portrait=photos.find(x=>x.category==='presentation');
  if(portrait){const img=document.querySelector('.about-photo');if(img){img.src=portrait.url;img.alt=portrait.alt_text||portrait.title||'Alexia Palmas';}}
  const slides=photos.filter(x=>x.category==='slideshow');
  const shell=document.querySelector('.slide-shell');
  const dots=document.querySelector('.slide-dots');
  if(shell&&slides.length){
   shell.classList.add('has-slides');shell.innerHTML='<img class="active" src="'+slides[0].url+'" alt="'+esc(slides[0].alt_text||slides[0].title)+'"><div class="slide-caption">'+esc(slides[0].title||'Alexia Palmas · Nail Designer')+'</div>';
   if(dots){dots.innerHTML=slides.map((x,i)=>'<button class="slide-dot '+(i===0?'active':'')+'" type="button" aria-label="Ver foto '+(i+1)+'"></button>').join('');}
   let index=0;const show=i=>{index=i;shell.querySelector('img').src=slides[i].url;shell.querySelector('img').alt=slides[i].alt_text||slides[i].title||'Trabalho de nail designer';shell.querySelector('.slide-caption').textContent=slides[i].title||'Alexia Palmas · Nail Designer';dots?.querySelectorAll('.slide-dot').forEach((d,j)=>d.classList.toggle('active',j===i));};
   dots?.querySelectorAll('.slide-dot').forEach((d,i)=>d.addEventListener('click',()=>show(i)));
   if(slides.length>1)setInterval(()=>show((index+1)%slides.length),4500);
  }
  document.querySelectorAll('.service[data-service]').forEach(card=>{
   const serviceName=card.dataset.service;
   const serviceCategories={'Alongamento de molde F1':'molde-f1','Banho de gel':'banho-de-gel','Mãos simples':'maos-simples','Postiça Realista':'postica-realista','Manutenção':'manutencao-gel','Nail Art':'nail-art','Pés simples':'pes-simples'};const category=serviceCategories[serviceName];
   if(!category)return;
   const matches=photos.filter(x=>x.category===category);
   if(!matches.length)return;
   const gallery=document.createElement('div');gallery.className='service-photos';gallery.setAttribute('aria-label','Fotos de '+serviceName);
   matches.forEach(x=>{const img=document.createElement('img');img.src=x.url;img.alt=x.alt_text||x.title||serviceName;img.loading='lazy';gallery.appendChild(img)});
   const heading=card.querySelector('h3');heading?.after(gallery);
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();