-- Cadastro de clientes e cartão fidelidade Alexia Palmas
alter table public.clients add column if not exists birth_date date;
alter table public.clients add column if not exists loyalty_registered_at timestamptz;

create table if not exists public.client_loyalty_cards (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null unique references public.clients(id) on delete cascade,
  access_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  redeemed_at timestamptz
);
create table if not exists public.client_loyalty_visits (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.client_loyalty_cards(id) on delete cascade,
  procedure_name text not null,
  procedure_date date not null default (now() at time zone 'America/Sao_Paulo')::date,
  stamped_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists client_loyalty_visits_card_date_idx on public.client_loyalty_visits(card_id,procedure_date);

alter table public.client_loyalty_cards enable row level security;
alter table public.client_loyalty_visits enable row level security;
revoke all on public.client_loyalty_cards, public.client_loyalty_visits from anon, authenticated;


drop policy if exists "Admins can read loyalty cards" on public.client_loyalty_cards;
create policy "Admins can read loyalty cards" on public.client_loyalty_cards
for select to authenticated
using (exists(select 1 from public.admin_profiles ap where ap.user_id=auth.uid() and ap.active=true));
drop policy if exists "Admins can read loyalty visits" on public.client_loyalty_visits;
create policy "Admins can read loyalty visits" on public.client_loyalty_visits
for select to authenticated
using (exists(select 1 from public.admin_profiles ap where ap.user_id=auth.uid() and ap.active=true));

create or replace function public.register_loyalty_client(p_name text,p_whatsapp text,p_birth_date date default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_client_id uuid; v_token uuid;
begin
 if p_name is null or length(trim(p_name))<2 then raise exception 'Informe como podemos chamar você.'; end if;
 if length(regexp_replace(coalesce(p_whatsapp,''),'[^0-9]','','g'))<10 then raise exception 'Informe um WhatsApp válido.'; end if;
 if p_birth_date is not null and (p_birth_date>current_date or p_birth_date<date '1900-01-01') then raise exception 'Confira a data de nascimento.'; end if;
 insert into public.clients(full_name,whatsapp,birth_date,loyalty_registered_at)
 values(trim(p_name),regexp_replace(p_whatsapp,'[^0-9]','','g'),p_birth_date,now())
 on conflict(whatsapp) do update set full_name=excluded.full_name,birth_date=coalesce(excluded.birth_date,public.clients.birth_date),loyalty_registered_at=coalesce(public.clients.loyalty_registered_at,now()),updated_at=now()
 returning id into v_client_id;
 insert into public.client_loyalty_cards(client_id) values(v_client_id)
 on conflict(client_id) do nothing;
 select access_token into v_token from public.client_loyalty_cards where client_id=v_client_id;
 return jsonb_build_object('access_token',v_token,'client_name',(select full_name from public.clients where id=v_client_id));
end; $$;

create or replace function public.get_public_loyalty_card(p_access_token uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_result jsonb;
begin
 select jsonb_build_object(
  'client_name',c.full_name,
  'visits',(select coalesce(jsonb_agg(jsonb_build_object('procedure_name',v.procedure_name,'procedure_date',v.procedure_date) order by v.procedure_date,v.created_at),'[]'::jsonb) from public.client_loyalty_visits v where v.card_id=card.id),
  'visit_count',(select count(*) from public.client_loyalty_visits v where v.card_id=card.id),
  'redeemed_at',card.redeemed_at
 ) into v_result
 from public.client_loyalty_cards card join public.clients c on c.id=card.client_id
 where card.access_token=p_access_token and p_access_token is not null;
 if v_result is null then raise exception 'Cartão não encontrado. Confira o link de acesso.'; end if;
 return v_result;
end; $$;

create or replace function public.admin_stamp_loyalty_visit(p_card_id uuid,p_procedure_name text,p_procedure_date date)
returns integer language plpgsql security definer set search_path='' as $$
declare v_count integer; v_user uuid;
begin
 v_user:=auth.uid();
 if v_user is null or not exists(select 1 from public.admin_profiles ap where ap.user_id=v_user and ap.active=true) then raise exception 'Somente o administrador pode carimbar o cartão.'; end if;
 if p_procedure_name is null or length(trim(p_procedure_name))<2 then raise exception 'Informe o procedimento.'; end if;
 if p_procedure_date is null or p_procedure_date>current_date then raise exception 'Informe uma data válida do procedimento.'; end if;
 perform 1 from public.client_loyalty_cards where id=p_card_id and redeemed_at is null for update;
 if not found then raise exception 'Cartão não encontrado ou já resgatado.'; end if;
 select count(*) into v_count from public.client_loyalty_visits where card_id=p_card_id;
 if v_count>=8 then raise exception 'Este cartão já completou as 8 visitas.'; end if;
 insert into public.client_loyalty_visits(card_id,procedure_name,procedure_date,stamped_by) values(p_card_id,trim(p_procedure_name),p_procedure_date,v_user);
 return v_count+1;
end; $$;

create or replace function public.admin_redeem_loyalty_card(p_card_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare v_user uuid;
begin
 v_user:=auth.uid();
 if v_user is null or not exists(select 1 from public.admin_profiles ap where ap.user_id=v_user and ap.active=true) then raise exception 'Apenas o administrador pode confirmar o resgate.'; end if;
 if (select count(*) from public.client_loyalty_visits where card_id=p_card_id)<8 then raise exception 'O cartão ainda não completou 8 visitas.'; end if;
 update public.client_loyalty_cards set redeemed_at=now() where id=p_card_id and redeemed_at is null;
 if not found then raise exception 'Este prêmio já foi resgatado.'; end if;
end; $$;

revoke all on function public.register_loyalty_client(text,text,date) from public;
revoke all on function public.get_public_loyalty_card(uuid) from public;
revoke all on function public.admin_stamp_loyalty_visit(uuid,text,date) from public;
revoke all on function public.admin_redeem_loyalty_card(uuid) from public;
grant execute on function public.register_loyalty_client(text,text,date) to anon,authenticated;
grant execute on function public.get_public_loyalty_card(uuid) to anon,authenticated;
grant execute on function public.admin_stamp_loyalty_visit(uuid,text,date) to authenticated;
grant execute on function public.admin_redeem_loyalty_card(uuid) to authenticated;
