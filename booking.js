(() => {
  const URL='https://usdcgcgbjvwxcekjbwvv.supabase.co';
  const KEY='sb_publishable_mTGABGdZ0OgAYrSTa_3vEA_gxYOetv6';
  const db=window.supabase.createClient(URL,KEY);
  const $=id=>document.getElementById(id);
  const form=$('bookingForm'),service=$('service'),date=$('date'),time=$('time');
  const status=document.createElement('p');status.className='booking-note';status.setAttribute('role','status');form.insertBefore(status,form.querySelector('button'));
  let services=[];
  const today=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
  date.min=today();
  async function loadServices(){
    const {data,error}=await db.from('services').select('id,name,duration_minutes,active').eq('active',true).order('name');
    if(error){status.textContent='Não foi possível carregar os serviços. Tente novamente mais tarde.';return}
    services=data||[];
    service.innerHTML='<option value="">Selecione um serviço</option>'+services.map(s=>'<option value="'+s.id+'" '+(!s.duration_minutes?'disabled':'')+'>'+s.name+(s.duration_minutes?'':' — agendamento em breve')+'</option>').join('');
  }
  async function loadSlots(){
    time.innerHTML='<option value="">Carregando horários...</option>';time.disabled=true;status.textContent='';
    if(!service.value||!date.value){time.innerHTML='<option value="">Selecione serviço e data</option>';return}
    const chosen=new Date(date.value+'T12:00:00');
    if(chosen.getDay()===0){time.innerHTML='<option value="">Fechado aos domingos</option>';status.textContent='O atendimento acontece de segunda a sábado.';return}
    const {data,error}=await db.rpc('get_public_availability',{p_date:date.value,p_service_id:service.value});
    if(error){time.innerHTML='<option value="">Indisponível</option>';status.textContent='A agenda está sendo configurada. Entre em contato pelo WhatsApp para solicitar seu horário.';return}
    const slots=(data||[]).map(x=>x.slot);
    time.innerHTML='<option value="">Selecione um horário</option>'+slots.map(s=>'<option>'+s+'</option>').join('');
    time.disabled=false;
    if(!slots.length)status.textContent='Não há horários livres nesta data. Escolha outro dia ou fale pelo WhatsApp.';
  }
  service.addEventListener('change',loadSlots);date.addEventListener('change',loadSlots);
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    const name=$('name').value.trim(),phone=$('phone').value.trim();
    if(!service.value||!date.value||!time.value||!name||!phone)return;
    const start=new Date(date.value+'T'+time.value+':00-03:00');
    const button=form.querySelector('button');button.disabled=true;button.textContent='Confirmando...';status.textContent='Verificando disponibilidade e registrando sua reserva.';
    const {data,error}=await db.rpc('create_public_appointment',{p_service_id:service.value,p_full_name:name,p_whatsapp:phone,p_start_at:start.toISOString()});
    button.disabled=false;button.textContent='Confirmar agendamento';
    if(error){status.textContent=error.message.includes('reservado')||error.message.includes('disponível')?error.message:'Não foi possível concluir. Atualize os horários e tente novamente.';await loadSlots();return}
    const selected=services.find(s=>s.id===service.value);
    const [y,m,d]=date.value.split('-');
    status.textContent='Agendamento confirmado! '+d+'/'+m+'/'+y+' às '+time.value+'. A Alexia poderá entrar em contato pelo WhatsApp.';
    const msg='Olá, Alexia! Meu agendamento foi confirmado pelo site.\nNome: '+name+'\nServiço: '+(selected?.name||'')+'\nData: '+d+'/'+m+'/'+y+'\nHorário: '+time.value+'\nWhatsApp: '+phone;
    window.open('https://wa.me/5521987229316?text='+encodeURIComponent(msg),'_blank','noopener');
    form.reset();time.innerHTML='<option value="">Selecione serviço e data</option>';time.disabled=true;
  });
  loadServices();
})();