(() => {
  const db=window.supabase.createClient('https://usdcgcgbjvwxcekjbwvv.supabase.co','sb_publishable_mTGABGdZ0OgAYrSTa_3vEA_gxYOetv6');
  const form=document.getElementById('loyaltyRegisterForm');
  if(!form)return;
  const $=id=>document.getElementById(id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const brDate=v=>{if(!v)return '—';const [y,m,d]=v.slice(0,10).split('-');return d+'/'+m+'/'+y};
  async function showCard(token){
    const host=$('loyaltyCardResult');host.innerHTML='<p class="loyalty-form-status">Carregando seu cartão...</p>';
    const {data,error}=await db.rpc('get_public_loyalty_card',{p_access_token:token});
    if(error||!data){host.innerHTML='<p class="loyalty-form-status">Não foi possível abrir o cartão. Confira seu link de acesso.</p>';return}
    const count=Number(data.visit_count||0),visits=data.visits||[];
    host.innerHTML='<div class="loyalty-card-public"><small>CLUBE DE CLIENTES · ALEXIA PALMAS</small><h3 style="font:normal 27px Georgia,serif;margin:8px 0;color:#f7eee7">Cartão de '+esc(data.client_name)+'</h3><div class="stamps">'+Array.from({length:8},(_,i)=>'<div class="stamp '+(i<count?'done':'')+'">'+(i<count?'✓':i+1)+'</div>').join('')+'</div><h3 style="text-align:center;color:#e7c99b;font:normal 23px Georgia,serif">'+count+' de 8 visitas</h3><small>30% de desconto + uma decoração no primeiro atendimento após completar o cartão.</small>'+(count?' <div style="margin-top:18px;border-top:1px solid #6b5b50;padding-top:12px"><b style="color:#e7c99b">Atendimentos carimbados</b>'+visits.map(v=>'<p style="font-size:12px;margin:8px 0">'+esc(v.procedure_name)+' · '+brDate(v.procedure_date)+'</p>').join('')+'</div>':'')+(data.redeemed_at?'<p style="color:#e7c99b">Prêmio já resgatado em '+brDate(data.redeemed_at)+'</p>':'')+'</div><p class="loyalty-form-status">Guarde este link para consultar seu cartão sempre que quiser.</p>';
  }
  const params=new URLSearchParams(location.search),token=params.get('fidelidade');
  if(token){showCard(token);document.getElementById('cadastro-cliente')?.scrollIntoView({behavior:'smooth'});}
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    const name=$('loyaltyName').value.trim(),phone=$('loyaltyPhone').value.trim(),birth=$('loyaltyBirth').value||null,status=$('loyaltyRegisterStatus'),button=form.querySelector('button');
    button.disabled=true;button.textContent='Criando seu cartão...';status.textContent='Estamos registrando seu cadastro.';
    const {data,error}=await db.rpc('register_loyalty_client',{p_name:name,p_whatsapp:phone,p_birth_date:birth});
    button.disabled=false;button.textContent='Quero meu cartão fidelidade';
    if(error){status.textContent=error.message||'Não foi possível concluir o cadastro. Tente novamente.';return}
    const link=location.origin+location.pathname+'?fidelidade='+encodeURIComponent(data.access_token);
    status.textContent='Cadastro realizado! Seu cartão fidelidade já está ativo.';
    const host=$('loyaltyCardResult');
    host.innerHTML='<div class="loyalty-card-public"><small>CADASTRO CONFIRMADO · ALEXIA PALMAS</small><h3 style="font:normal 27px Georgia,serif;color:#f7eee7">Bem-vinda, '+esc(data.client_name)+'!</h3><p>Seu cartão de 8 visitas foi criado. Guarde o link privado abaixo para consultar seu cartão em qualquer dispositivo.</p><button type="button" id="saveLoyaltyLink" class="btn" style="width:100%;background:#e7c99b;color:#302923;border:0">Copiar link do meu cartão</button><p id="loyaltyLinkStatus" style="font-size:11px;color:#d6c1aa"></p></div>';
    $('saveLoyaltyLink').onclick=async()=>{try{await navigator.clipboard.writeText(link);$('loyaltyLinkStatus').textContent='Link copiado! Guarde-o para acessar seu cartão.'}catch(_){$('loyaltyLinkStatus').textContent=link}};
    form.reset();
    history.replaceState(null,'',location.pathname+'?fidelidade='+encodeURIComponent(data.access_token));
    await showCard(data.access_token);
    document.getElementById('cadastro-cliente')?.scrollIntoView({behavior:'smooth'});
  });
})();