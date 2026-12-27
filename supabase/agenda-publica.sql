-- Alexia Palmas Nail Designer — ativação segura da agenda pública
-- Execute este arquivo no SQL Editor do projeto Supabase alexia-palmas-agenda.

-- Permite que visitantes consultem somente serviços ativos.
drop policy if exists "Public can read active services" on public.services;
create policy "Public can read active services"
on public.services for select
to anon, authenticated
using (active = true);

-- A reserva é criada no servidor, em uma única transação.
-- O bloqueio por dia evita duas reservas concorrentes no mesmo intervalo.
create or replace function public.create_public_appointment(
  p_service_id uuid,
  p_full_name text,
  p_whatsapp text,
  p_start_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_duration integer;
  v_end_at timestamptz;
  v_client_id uuid;
  v_appointment_id uuid;
  v_local_start timestamp;
begin
  if p_full_name is null or length(trim(p_full_name)) < 2 then
    raise exception 'Informe seu nome completo.';
  end if;
  if p_whatsapp is null or length(regexp_replace(p_whatsapp, '[^0-9]', '', 'g')) < 10 then
    raise exception 'Informe um WhatsApp válido.';
  end if;
  if p_start_at is null or p_start_at <= now() then
    raise exception 'Escolha uma data e horário futuros.';
  end if;

  select s.duration_minutes into v_duration
  from public.services s
  where s.id = p_service_id and s.active = true;

  if v_duration is null or v_duration < 1 then
    raise exception 'Este serviço ainda não está disponível para agendamento.';
  end if;

  v_local_start := p_start_at at time zone 'America/Sao_Paulo';
  if extract(isodow from v_local_start) > 6
     or v_local_start::time < time '09:00'
     or (v_local_start::time >= time '12:00' and v_local_start::time < time '13:00')
     or v_local_start::time >= time '19:00' then
    raise exception 'Horário fora do expediente.';
  end if;

  v_end_at := p_start_at + make_interval(mins => v_duration);
  if (v_end_at at time zone 'America/Sao_Paulo')::time > time '19:00'
     or ((v_local_start::time < time '12:00') and ((v_end_at at time zone 'America/Sao_Paulo')::time > time '12:00')) then
    raise exception 'A duração do serviço ultrapassa o horário disponível.';
  end if;

  perform pg_advisory_xact_lock(hashtext((v_local_start::date)::text));

  if exists (
    select 1 from public.appointments a
    where a.status <> 'cancelled'
      and a.start_at < v_end_at
      and a.end_at > p_start_at
  ) then
    raise exception 'Este horário acabou de ser reservado. Escolha outro horário.';
  end if;

  if exists (
    select 1 from public.blocked_times b
    where b.start_at < v_end_at and b.end_at > p_start_at
  ) then
    raise exception 'Este horário não está disponível. Escolha outro.';
  end if;

  insert into public.clients (full_name, whatsapp)
  values (trim(p_full_name), regexp_replace(p_whatsapp, '[^0-9]', '', 'g'))
  on conflict (whatsapp) do update
    set full_name = excluded.full_name,
        updated_at = now()
  returning id into v_client_id;

  insert into public.appointments (client_id, service_id, start_at, end_at, status)
  values (v_client_id, p_service_id, p_start_at, v_end_at, 'confirmed')
  returning id into v_appointment_id;

  return v_appointment_id;
end;
$$;

revoke all on function public.create_public_appointment(uuid,text,text,timestamptz) from public;
grant execute on function public.create_public_appointment(uuid,text,text,timestamptz) to anon, authenticated;


-- Consulta somente os horários livres, sem expor dados pessoais ou reservas.
create or replace function public.get_public_availability(
  p_date date,
  p_service_id uuid
)
returns table(slot text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_duration integer;
  v_start timestamptz;
  v_end timestamptz;
  v_hour integer;
begin
  select s.duration_minutes into v_duration
  from public.services s
  where s.id = p_service_id and s.active = true;
  if v_duration is null or v_duration < 1 then
    return;
  end if;
  if p_date < (now() at time zone 'America/Sao_Paulo')::date
     or extract(isodow from p_date) > 6 then
    return;
  end if;
  for v_hour in 9..18 loop
    if v_hour = 12 then continue; end if;
    v_start := (p_date + make_time(v_hour,0,0)) at time zone 'America/Sao_Paulo';
    v_end := v_start + make_interval(mins => v_duration);
    if (v_end at time zone 'America/Sao_Paulo')::time > time '19:00'
       or (v_hour < 12 and (v_end at time zone 'America/Sao_Paulo')::time > time '12:00') then
      continue;
    end if;
    if v_start <= now() then continue; end if;
    if not exists (
      select 1 from public.appointments a
      where a.status <> 'cancelled' and a.start_at < v_end and a.end_at > v_start
    ) and not exists (
      select 1 from public.blocked_times b
      where b.start_at < v_end and b.end_at > v_start
    ) then
      slot := to_char(v_start at time zone 'America/Sao_Paulo','HH24:MI');
      return next;
    end if;
  end loop;
end;
$$;
revoke all on function public.get_public_availability(date,uuid) from public;
grant execute on function public.get_public_availability(date,uuid) to anon, authenticated;
