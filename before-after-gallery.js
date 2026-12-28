(()=> {
 const SUPABASE_URL='https://usdcgcgbjvwxcekjbwvv.supabase.co';
 const SUPABASE_KEY='sb_publishable_mTGABGdZ0OgAYrSTa_3vEA_gxYOetv6';
 const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const urlFor=path=>db.storage.from('alexia-fotos').getPublicUrl(path).data.publicUrl;
 function addStyles(){
  if(document.getElementById('before-after-gallery-style'))return;
  const s=document.createElement('style');s.id='before-after-gallery-style';s.textContent=`
   .ba-gallery{background:#f7f3ef;padding:82px 0}
   .ba-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px}
   .ba-card{background:#fffdfa;border:1px solid #e8dfd8;padding:16px;min-width:0}
   .ba-card h3{font:normal 25px Georgia,serif;margin:8px 0;color:#29231f}
   .ba-card p{font:13px Arial,sans-serif;color:#786e67;margin:0 0 16px}
   .ba-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start}
   .ba-photo{margin:0;min-width:0;background:#eee7e1;border:1px solid #e8dfd8}
   .ba-photo a{display:block;line-height:0}
   .ba-photo img{display:block;width:100%;height:auto;max-height:560px;object-fit:contain;object-position:center;background:#eee7e1}
   .ba-photo figcaption{text-align:center;padding:9px 5px;font:10px Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#786e67;background:#fffdfa}
   .ba-empty{color:#786e67;text-align:center;padding:30px}
   @media(max-width:760px){.ba-gallery{padding:60px 0}.ba-grid{grid-template-columns:1fr;gap:18px}.ba-card{padding:12px}.ba-pair{gap:7px}.ba-photo img{max-height:480px}}
  `;document.head.appendChild(s);
 }
 async function init(){
  const {data,error}=await db.from('before_after_gallery').select('id,title,description,before_path,after_path,sort_order').eq('is_active',true).order('sort_order').order('created_at',{ascending:false});
  if(error||!data?.length)return;
  const section=document.createElement('section');section.className='ba-gallery';section.id='antes-depois';
  section.innerHTML='<div class="wrap"><div class="section-head"><div class="eyebrow">Resultados reais · cuidado em cada detalhe</div><h2>Antes e Depois</h2><p>Veja a transformação de cada trabalho, com as imagens apresentadas por inteiro.</p></div><div class="ba-grid"></div></div>';
  const grid=section.querySelector('.ba-grid');
  data.forEach(item=>{
   const before=urlFor(item.before_path),after=urlFor(item.after_path);
   const card=document.createElement('article');card.className='ba-card';
   card.innerHTML='<h3>'+esc(item.title)+'</h3>'+(item.description?'<p>'+esc(item.description)+'</p>':'')+
    '<div class="ba-pair"><figure class="ba-photo"><a href="'+esc(before)+'" target="_blank" rel="noopener" aria-label="Abrir foto Antes em tamanho original"><img src="'+esc(before)+'" alt="Antes — '+esc(item.title)+'" loading="lazy" decoding="async"></a><figcaption>Antes</figcaption></figure>'+
    '<figure class="ba-photo"><a href="'+esc(after)+'" target="_blank" rel="noopener" aria-label="Abrir foto Depois em tamanho original"><img src="'+esc(after)+'" alt="Depois — '+esc(item.title)+'" loading="lazy" decoding="async"></a><figcaption>Depois</figcaption></figure></div>';
   grid.appendChild(card);
  });
  addStyles();
  const slideshow=document.querySelector('.slideshow');
  const services=document.querySelector('#servicos');
  if(slideshow)slideshow.insertAdjacentElement('afterend',section);else if(services)services.insertAdjacentElement('beforebegin',section);else document.querySelector('main')?.appendChild(section);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();