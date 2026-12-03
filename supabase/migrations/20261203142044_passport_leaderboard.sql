-- =============================================================================
-- Passport ranking: compare how much of the world you have seen with the people you
-- have travelled with.
--
-- What others see is only two numbers per person (countries and completed trips),
-- never which countries or trips. Each person decides whether to show them
-- (profiles.passport_public, on by default, switch in Settings).
-- =============================================================================

alter table public.profiles
  add column passport_public boolean not null default true;

comment on column public.profiles.passport_public is
  'Whether trip mates see my passport totals (countries, trips) in their ranking.';

grant update (passport_public) on public.profiles to authenticated;

-- -----------------------------------------------------------------------------
-- The 195 countries the passport counts (193 UN members + Vatican City + Palestine),
-- the same list as the app (src/features/passport/world-countries.ts). Territories
-- don't add to the count, so the ranking and the app's percentage always agree.
-- Private schema: not reachable through the API.
-- -----------------------------------------------------------------------------

create table private.world_countries (code text primary key check (code ~ '^[A-Z]{2}$'));

insert into private.world_countries (code)
select unnest(string_to_array(
  'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA '
  'CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM '
  'FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE '
  'KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM '
  'MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PT PW PY QA '
  'RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN '
  'TO TR TT TV TZ UA UG US UY UZ VC VE VN VU WS YE ZA ZM ZW VA PS', ' '));

revoke all on private.world_countries from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- passport_leaderboard(): me and my trip mates (with an account and the switch on),
-- with their totals, best first.
--
-- SECURITY DEFINER: a mate's totals include trips I am not part of, which RLS hides
-- from me. Safe: it only returns two counts per person, only for people who share at
-- least one trip with me, never guests, and only those who chose to show it.
-- -----------------------------------------------------------------------------

create function public.passport_leaderboard()
returns table (user_id uuid, display_name text, countries integer, trips integer, is_me boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  return query
  with people as (
    select v_uid as id
    union
    select other.user_id
    from public.trip_members mine
    join public.trip_members other on other.trip_id = mine.trip_id
    where mine.user_id = v_uid
  ),
  visible as (
    select p.id, p.display_name
    from people
    join public.profiles p on p.id = people.id
    where p.guest_trip_id is null and (p.passport_public or p.id = v_uid)
  ),
  totals as (
    select
      v.id,
      count(distinct w.code)::integer as countries,
      count(distinct t.id) filter (where t.completed_at is not null)::integer as trips
    from visible v
    left join public.trip_members m on m.user_id = v.id
    left join public.trips t on t.id = m.trip_id and t.completed_at is not null
    left join private.world_countries w on w.code = upper(t.country_code)
    group by v.id
  )
  select v.id, v.display_name, totals.countries, totals.trips, v.id = v_uid
  from visible v
  join totals on totals.id = v.id
  order by totals.countries desc, totals.trips desc, v.display_name
  limit 100;
end;
$$;

revoke execute on function public.passport_leaderboard() from public, anon;
grant execute on function public.passport_leaderboard() to authenticated;
