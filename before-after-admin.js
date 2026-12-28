(()=> {
 const SUPABASE_URL='https://usdcgcgbjvwxcekjbwvv.supabase.co';
 const SUPABASE_KEY='sb_publishable_mTGABGdZ0OgAYrSTa_3vEA_gxYOetv6';
 const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
 const $=s=>document.querySelector(s);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const bucket=db.storage.from('alexia-fotos');
 const urlFor=p=>bucket.getPublicUrl(p).data.publicUrl;
 let rows=[];
 function addButton(){
  const aside=document.querySelector('aside');if(!aside||aside.querySelector('[data-page="beforeafter"]'))return;
  const b=document.createElement('button');b.type='button';b.dataset.page='beforeafter';b.textContent='Galeria Antes e Depois';
  const site=aside.querySelector('[data-page="site"]');site?site.insertAdjacentElement('afterend',b):aside.appendChild(b);
  b.addEventListener('click',()=>{document.querySelectorAll('aside button').forEach(x=>x.classList.toggle('active',x===b));render();});
 }
 async function render(){
  const host=$('#content');if(!host)return;
  host.innerHTML='<div class="panel">Carregando galeria...</div>';
  const {data,error}=await db.from('before_after_gallery').select('*').order('sort_order').order('created_at',{ascending:false});
  if(error){host.innerHTML='<section class="panel"><h2>Galeria Antes e Depois</h2><p class="notice">Não foi possível carregar a galeria: '+esc(error.message)+'. Confira se o SQL da galeria já foi executado no Supabase.</p></section>';return;}
  rows=data||[];
  host.innerHTML=`
   <div class="welcome"><div><h1>Galeria Antes e Depois</h1><p>Cadastre pares de fotos sem cortar ou reduzir os arquivos originais.</p></div><a class="btn soft" href="./#antes-depois" target="_blank" rel="noopener">Ver no site</a></div>
   <section class="panel"><h2>Novo resultado</h2><p class="notice">Escolha uma foto de Antes e outra de Depois. As imagens são enviadas no arquivo original, sem recorte automático. Formatos JPG, PNG ou WEBP, até 15 MB por foto.</p>
    <form id="baForm">
     <div class="formrow"><div class="field"><label>Nome do trabalho</label><input id="baTitle" maxlength="120" required placeholder="Ex.: Banho de gel com esmaltação"></div><div class="field"><label>Ordem de exibição</label><input id="baOrder" type="number" step="1" value="0"></div></div>
     <div class="field"><label>Descrição (opcional)</label><input id="baDescription" maxlength="240" placeholder="Detalhes do procedimento"></div>
     <div class="formrow"><div class="field"><label>Foto ANTES</label><input id="baBefore" type="file" accept="image/jpeg,image/png,image/webp" required></div><div class="field"><label>Foto DEPOIS</label><input id="baAfter" type="file" accept="image/jpeg,image/png,image/webp" required></div></div>
     <div class="formrow"><div class="field"><label>Prévia — Antes</label><img id="baBeforePreview" alt="Prévia da foto Antes" style="width:100%;height:260px;object-fit:contain;background:#f7f3ef;border:1px solid var(--line)"></div><div class="field"><label>Prévia — Depois</label><img id="baAfterPreview" alt="Prévia da foto Depois" style="width:100%;height:260px;object-fit:contain;background:#f7f3ef;border:1px solid var(--line)"></div></div>
     <button class="btn" type="submit">Publicar antes e depois</button><p id="baMsg" class="hint"></p>
    </form>
   </section>
   <section class="panel"><h2>Trabalhos cadastrados</h2><div id="baRows"></div></section>`;
  const preview=(inputId,imgId)=>$('#'+inputId).addEventListener('change',()=>{const f=$('#'+inputId).files[0];if(f&&f.type.startsWith('image/'))$('#'+imgId).src=URL.createObjectURL(f)});
  preview('baBefore','baBeforePreview');preview('baAfter','baAfterPreview');
  $('#baForm').onsubmit=async e=>{
   e.preventDefault();const before=$('#baBefore').files[0],after=$('#baAfter').files[0],msg=$('#baMsg');
   const valid=f=>f&&['image/jpeg','image/png','image/webp'].includes(f.type)&&f.size<=15*1024*1024;
   if(!valid(before)||!valid(after)){msg.textContent='Selecione duas imagens JPG, PNG ou WEBP de até 15 MB cada.';return;}
   const id=crypto.randomUUID(),stamp=Date.now(),ext=f=>f.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
   const beforePath='antes-depois/'+id+'-'+stamp+'-antes.'+ext(before),afterPath='antes-depois/'+id+'-'+stamp+'-depois.'+ext(after);
   msg.textContent='Enviando as duas fotos originais...';
   let up=await bucket.upload(beforePath,before,{contentType:before.type,upsert:false});
   if(up.error){msg.textContent='Erro ao enviar a foto Antes: '+up.error.message;return;}
   up=await bucket.upload(afterPath,after,{contentType:after.type,upsert:false});
   if(up.error){await bucket.remove([beforePath]);msg.textContent='Erro ao enviar a foto Depois: '+up.error.message;return;}
   const {error:insertError}=await db.from('before_after_gallery').insert({title:$('#baTitle').value.trim(),description:$('#baDescription').value.trim(),before_path:beforePath,after_path:afterPath,sort_order:Number($('#baOrder').value)||0,is_active:true});
   if(insertError){await bucket.remove([beforePath,afterPath]);msg.textContent='As fotos foram enviadas, mas não foi possível salvar o cadastro: '+insertError.message;return;}
   await render();
  };
  drawRows();
 }
 function drawRows(){
  const host=$('#baRows');if(!host)return;
  if(!rows.length){host.innerHTML='<div class="empty">Nenhum antes e depois cadastrado.</div>';return;}
  host.innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px">'+rows.map(x=>'<article style="border:1px solid var(--line);padding:14px;background:#fffdfa"><strong>'+esc(x.title)+'</strong><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0"><img src="'+esc(urlFor(x.before_path))+'" alt="Antes" style="width:100%;height:150px;object-fit:contain;background:#f7f3ef"><img src="'+esc(urlFor(x.after_path))+'" alt="Depois" style="width:100%;height:150px;object-fit:contain;background:#f7f3ef"></div><div class="field"><label>Descrição</label><input id="ba-edit-desc-'+x.id+'" maxlength="240" value="'+esc(x.description||'')+'"></div><div class="formrow"><div class="field"><label>Ordem</label><input id="ba-edit-order-'+x.id+'" type="number" value="'+x.sort_order+'"></div><div class="field"><label>Visível no site</label><input id="ba-edit-active-'+x.id+'" type="checkbox" '+(x.is_active?'checked':'')+'></div></div><div class="toolbar"><button class="btn soft" data-ba-save="'+x.id+'">Salvar</button><button class="btn danger" data-ba-delete="'+x.id+'">Excluir</button></div></article>').join('')+'</div>';
  host.querySelectorAll('[data-ba-save]').forEach(b=>b.onclick=async()=>{const id=b.dataset.baSave;const {error}=await db.from('before_after_gallery').update({description:$('#ba-edit-desc-'+id).value.trim(),sort_order:Number($('#ba-edit-order-'+id).value)||0,is_active:$('#ba-edit-active-'+id).checked,updated_at:new Date().toISOString()}).eq('id',id);if(error)alert('Erro ao salvar: '+error.message);else render();});
  host.querySelectorAll('[data-ba-delete]').forEach(b=>b.onclick=async()=>{const item=rows.find(x=>x.id===b.dataset.baDelete);if(!item||!confirm('Excluir este trabalho e as duas fotos permanentemente?'))return;const {error:removeError}=await bucket.remove([item.before_path,item.after_path]);if(removeError){alert('Não foi possível remover as imagens: '+removeError.message);return;}const {error}=await db.from('before_after_gallery').delete().eq('id',item.id);if(error){alert('As fotos foram removidas, mas o registro não foi excluído: '+error.message);return;}render();});
 }
 const observer=new MutationObserver(()=>{if(document.querySelector('aside')&&!document.querySelector('[data-page="beforeafter"]'))addButton();});
 observer.observe(document.documentElement,{childList:true,subtree:true});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',addButton);else addButton();
})();