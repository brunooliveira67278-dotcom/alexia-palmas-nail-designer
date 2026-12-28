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
   shell.classList.add('has-slides');shell.innerHTML='<img class="active" src="'+slides[0].url+'" alt="'+esc(slides[0].alt_text||slides[0].title||'Trabalho de nail designer')+'">';
   if(dots){dots.innerHTML=slides.map((x,i)=>'<button class="slide-dot '+(i===0?'active':'')+'" type="button" aria-label="Ver foto '+(i+1)+'"></button>').join('');}
   let index=0;const show=i=>{index=i;shell.querySelector('img').src=slides[i].url;shell.querySelector('img').alt=slides[i].alt_text||slides[i].title||'Trabalho de nail designer';dots?.querySelectorAll('.slide-dot').forEach((d,j)=>d.classList.toggle('active',j===i));};
   dots?.querySelectorAll('.slide-dot').forEach((d,i)=>d.addEventListener('click',()=>show(i)));
   if(slides.length>1)setInterval(()=>show((index+1)%slides.length),4500);
  }
  // Visualizador ampliado das fotos dos serviços (lightbox)
  if(!document.getElementById('service-photo-lightbox')){
   const style=document.createElement('style');
   style.textContent=`
    .service-photos img{cursor:zoom-in;transition:transform .2s,box-shadow .2s}
    .service-photos img:hover{transform:scale(1.035);box-shadow:0 5px 18px #29231f24}
    .photo-lightbox{position:fixed;inset:0;z-index:9999;background:rgba(20,16,14,.92);display:none;align-items:center;justify-content:center;padding:65px 22px 25px}
    .photo-lightbox.is-open{display:flex}
    .photo-lightbox img{display:block;max-width:min(94vw,1200px);max-height:88vh;width:auto;height:auto;object-fit:contain;box-shadow:0 12px 45px #0006;border-radius:3px}
    .photo-lightbox-close{position:absolute;top:14px;right:20px;width:48px;height:48px;border:1px solid #ffffff80;border-radius:50%;background:#fff;color:#29231f;font:32px/1 Arial;cursor:pointer;display:grid;place-items:center}
    .photo-lightbox-close:hover{background:#e8ddd3}
    body.photo-lightbox-open{overflow:hidden}
    @media(max-width:600px){.photo-lightbox{padding:65px 10px 18px}.photo-lightbox img{max-width:96vw;max-height:84vh}.photo-lightbox-close{top:10px;right:12px}}
   `;
   document.head.appendChild(style);
   const modal=document.createElement('div');
   modal.className='photo-lightbox';modal.id='service-photo-lightbox';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Foto ampliada');
   modal.innerHTML='<button class="photo-lightbox-close" type="button" aria-label="Fechar foto">&times;</button><img alt="">';
   document.body.appendChild(modal);
   const enlarged=modal.querySelector('img'),close=()=>{modal.classList.remove('is-open');document.body.classList.remove('photo-lightbox-open');enlarged.removeAttribute('src');};
   modal.querySelector('.photo-lightbox-close').addEventListener('click',close);
   modal.addEventListener('click',e=>{if(e.target===modal)close();});
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('is-open'))close();});
   document.addEventListener('click',e=>{
    const thumb=e.target.closest('.service-photos img');
    if(!thumb)return;
    e.preventDefault();e.stopPropagation();
    enlarged.src=thumb.currentSrc||thumb.src;enlarged.alt=thumb.alt||'Foto de serviço';
    modal.classList.add('is-open');document.body.classList.add('photo-lightbox-open');
    modal.querySelector('.photo-lightbox-close').focus();
   },true);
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