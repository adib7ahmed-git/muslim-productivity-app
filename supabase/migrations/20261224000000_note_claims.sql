-- Limits how many notes one account can ask Claude for in a day, because each one costs money.
-- Only needed when ANTHROPIC_API_KEY is set. Nothing about the person or the note is stored.

create table public.note_claims (
  user_id uuid primary key references auth.users (id) on delete cascade,
  day date not null,
  claimed smallint not null
);
alter table public.note_claims enable row level security;
-- No policy and no rights: only the function below can touch it, so nobody can reset their own count.
revoke all on public.note_claims from anon, authenticated;

-- Counts one more note for today (UTC). False means that today's three are used up.
create function public.claim_note() returns boolean
language sql security definer set search_path = '' as $$
  insert into public.note_claims as c (user_id, day, claimed)
  select auth.uid(), (now() at time zone 'utc')::date, 1 where auth.uid() is not null
  on conflict (user_id) do update
    set day = excluded.day, claimed = case when c.day = excluded.day then least(c.claimed + 1, 4) else 1 end
  returning claimed <= 3;
$$;
revoke execute on function public.claim_note() from public, anon, authenticated;
grant execute on function public.claim_note() to authenticated;
