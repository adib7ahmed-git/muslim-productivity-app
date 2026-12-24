-- Proves the rules of the Circles: who may do what, and that nothing private ever reaches anyone else.
create function pg_temp.check_that(ok boolean, what text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAILED: %', what; end if;
  raise notice 'ok: %', what;
end $$;
-- With a word, the refusal has to be that one.
create function pg_temp.refused(statement text, what text, word text default '') returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when insufficient_privilege or foreign_key_violation or check_violation or unique_violation or not_null_violation then
    if strpos(sqlerrm, word) = 0 then raise exception 'FAILED: % (it said: %)', what, sqlerrm; end if;
    raise notice 'ok: % (%)', what, sqlerrm;
    return;
  end;
  raise exception 'FAILED: %', what;
end $$;
-- Acts as one of the people below, the way the app does.
create function pg_temp.am(who text) returns void language sql as $$ select set_config('request.jwt.claim.sub', case when who = '' then '' else '00000000-0000-0000-0000-0000000001' || who end, false); $$;
create function pg_temp.id(who text) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000001' || who)::uuid $$;
create temp table kept (name text primary key, value text);
grant all on kept to authenticated, anon;
create function pg_temp.keep(name text, value text) returns void language sql as $$ insert into kept values ($1, $2) on conflict (name) do update set value = excluded.value $$;
create function pg_temp.get(name text) returns text language sql stable as $$ select value from kept where kept.name = $1 $$;
create function pg_temp.c() returns uuid language sql stable as $$ select pg_temp.get('circle')::uuid $$;
create function pg_temp.day() returns date language sql stable as $$ select (now() at time zone 'utc')::date $$;
create function pg_temp.view() returns jsonb language sql as $$ select public.circle_view(pg_temp.c(), pg_temp.day()) $$;
create function pg_temp.challenge(title text) returns jsonb language sql as $$ select x from jsonb_array_elements(pg_temp.view() -> 'challenges') x where x ->> 'title' = $1 $$;
create function pg_temp.details(change jsonb default '{}') returns jsonb language sql as $$ select jsonb_build_object('name', 'Morning readers', 'description', 'Quran before work', 'purpose', 'quran', 'cover', 'forest') || change $$;
create function pg_temp.plan(change jsonb default '{}') returns jsonb language sql as $$ select jsonb_build_object('kind', 'each', 'title', 'Read daily', 'category', 'faith', 'frequency', 'daily', 'target', 1, 'starts_on', pg_temp.day(), 'ends_on', pg_temp.day() + 29) || change $$;

-- a creates, b moderates, c and d are members, e is a stranger, f never confirmed their address.
insert into auth.users select pg_temp.id(w), w || '@circle.test', case when w <> 'fa' then now() end from unnest(array['aa', 'ba', 'ca', 'da', 'ea', 'fa']) w;
update public.profiles set display_name = 'Amina' where user_id = pg_temp.id('aa');

set role authenticated;

-- Creating ------------------------------------------------------------------
select pg_temp.am('aa');
select pg_temp.keep('circle', public.save_circle(null, pg_temp.details(), null)::text);
select pg_temp.check_that(v ->> 'name' = 'Morning readers' and v #>> '{me,role}' = 'creator' and v #>> '{me,name}' = 'Amina' and v ->> 'listed' = 'false' and v #>> '{me,visibility}' = 'private', 'a Circle is private by default, and so are check-ins') from pg_temp.view() v;
select pg_temp.refused($$select public.save_circle(null, pg_temp.details('{"name": "  "}'))$$, 'a Circle needs a name');
select pg_temp.refused($$select public.save_circle(null, pg_temp.details('{"purpose": "x"}'))$$, 'and a known purpose');
select pg_temp.refused($$select public.save_circle(null, pg_temp.details('{"ends_on": "2020-01-01"}'))$$, 'it cannot end before it begins', 'wrong-date');

-- A stranger ----------------------------------------------------------------
select pg_temp.am('ea');
select pg_temp.refused('select * from public.' || t, 'no table can be read directly: ' || t) from unnest(array['circles', 'circle_members', 'circle_invites', 'circle_requests', 'circle_bans', 'circle_blocks', 'circle_challenges', 'circle_participants', 'circle_checkins', 'circle_posts', 'circle_comments', 'circle_reactions', 'circle_notices', 'circle_prefs', 'circle_reports', 'circle_tries']) t;
select pg_temp.refused($$insert into public.circle_members (circle_id, user_id, name, role) values (pg_temp.c(), pg_temp.id('ea'), 'x', 'moderator')$$, 'nobody can write themselves into a Circle');
select pg_temp.refused('select ' || f, 'a stranger is refused: ' || f, 'not-a-member') from unnest(array['public.circle_view(pg_temp.c(), pg_temp.day())', 'public.circle_feed(pg_temp.c())', 'public.circle_desk(pg_temp.c())', 'public.save_circle(pg_temp.c(), pg_temp.details())',
  'public.delete_circle(pg_temp.c())', 'public.leave_circle(pg_temp.c())', 'public.create_circle_link(pg_temp.c(), 7)', 'public.invite_to_circle(pg_temp.c(), ''ea@circle.test'')', 'public.save_challenge(pg_temp.c(), null, pg_temp.plan(), pg_temp.day())',
  'public.post_to_circle(pg_temp.c(), ''discussion'', ''x'')', 'public.answer_circle_request(pg_temp.c(), pg_temp.id(''ea''), true)', 'public.set_circle_role(pg_temp.c(), pg_temp.id(''ea''), ''moderator'')', 'public.remove_circle_member(pg_temp.c(), pg_temp.id(''aa''))',
  'public.report_in_circle(pg_temp.c(), ''circle'', pg_temp.c(), ''spam'')', 'public.set_my_circle(pg_temp.c(), ''x'', ''private'', false)', 'public.circle_view(gen_random_uuid(), pg_temp.day())']) f;
select pg_temp.refused('select ' || f, 'a helper cannot be called: ' || f, 'permission denied') from unnest(array['public.circle_enter(pg_temp.c(), ''x'', '''', false)', 'public.circle_card(pg_temp.c())', 'public.circle_notify(pg_temp.c(), ''{}'', ''checkins'', ''x'', ''x'')', 'public.circle_role(pg_temp.c())', 'public.circle_try_code(''x'')', 'public.circle_shared(pg_temp.c())', 'public.circle_open_post(pg_temp.c())', 'public.circle_my_email()']) f;
select pg_temp.check_that(public.find_circles('Morning') = '[]' and public.ask_to_join_circle(pg_temp.c()) = 'invalid', 'a private Circle cannot be found or asked');

-- Links ---------------------------------------------------------------------
select pg_temp.am('aa');
select pg_temp.keep('link', public.create_circle_link(pg_temp.c(), 7));
select pg_temp.keep('once', public.create_circle_link(pg_temp.c(), 7, 1));
select pg_temp.keep('old', public.create_circle_link(pg_temp.c(), 1));
select pg_temp.check_that(pg_temp.get('link') ~ '^[0-9A-HJKMNP-TV-Z]{10}$' and pg_temp.get('link') <> pg_temp.get('once'), 'a code has ten characters');
reset role; update public.circle_invites set expires_at = now() - interval '1 minute' where code = pg_temp.get('old'); set role authenticated;

select pg_temp.am('ba');
select pg_temp.check_that(p #>> '{circle,name}' = 'Morning readers' and p ->> 'from' = 'Amina' and p #> '{circle,members}' is null, 'a code shows what it is for before joining') from public.open_circle_code(pg_temp.get('link')) p;
select pg_temp.check_that(public.join_circle('0000000000') ->> 'state' = 'invalid', 'a wrong code is refused');
select pg_temp.check_that(public.join_circle(pg_temp.get('old')) ->> 'state' = 'invalid' and public.open_circle_code(pg_temp.get('old')) is null, 'an expired one too');
select pg_temp.check_that(public.join_circle(lower(left(pg_temp.get('link'), 5) || '-' || right(pg_temp.get('link'), 5)), 'Bilal') ->> 'state' = 'joined', 'a code can be typed in small letters and with a dash');
select pg_temp.check_that(public.join_circle(pg_temp.get('link'), 'Again') ->> 'state' = 'joined' and jsonb_array_length(pg_temp.view() -> 'members') = 2 and pg_temp.view() #>> '{me,name}' = 'Bilal', 'joining twice changes nothing');
select pg_temp.am('ca');
select pg_temp.check_that(public.join_circle(pg_temp.get('once'), 'Celine') ->> 'state' = 'joined', 'a link for one person lets in one');
select pg_temp.am('da');
select pg_temp.check_that(public.join_circle(pg_temp.get('once'), 'Dawud') ->> 'state' = 'invalid', 'and no second');
select pg_temp.am('ea');
select pg_temp.check_that((select bool_and(public.join_circle('ZZZZZZZZZ' || i % 10) ->> 'state' = 'invalid') from generate_series(1, 21) i) and public.join_circle(pg_temp.get('link')) ->> 'state' = 'invalid', 'after twenty wrong codes even a right one waits');

-- Direct invitations --------------------------------------------------------
select pg_temp.am('ca');
select pg_temp.refused($$select public.invite_to_circle(pg_temp.c(), 'da@circle.test')$$, 'a member cannot invite unless the Circle allows it', 'not-allowed');
select pg_temp.am('aa');
select public.invite_to_circle(pg_temp.c(), ' DA@circle.test '), public.invite_to_circle(pg_temp.c(), 'nobody@circle.test'), public.invite_to_circle(pg_temp.c(), 'fa@circle.test');
select pg_temp.refused($$select public.invite_to_circle(pg_temp.c(), 'not an address')$$, 'an address has to look like one', 'wrong-email');
select pg_temp.check_that((select count(*) = 3 from jsonb_array_elements(public.circle_desk(pg_temp.c()) -> 'invites') i where i ->> 'email' is not null), 'the list does not tell which addresses have an account');
select pg_temp.am('fa');
select pg_temp.check_that(public.circles_home(pg_temp.day()) -> 'invitations' = '[]', 'an address that was not confirmed gets no invitation');
select pg_temp.am('ea');
select pg_temp.check_that(public.circles_home(pg_temp.day()) -> 'invitations' = '[]', 'nor does someone else');
select pg_temp.am('da');
select pg_temp.keep('invite', h #>> '{invitations,0,invite}'), pg_temp.check_that(h #>> '{invitations,0,from}' = 'Amina' and (h ->> 'unread')::int = 1, 'the person invited sees it, with a notification') from public.circles_home(pg_temp.day()) h;
select pg_temp.am('ea');
select pg_temp.check_that(public.answer_circle_invitation(pg_temp.get('invite')::uuid, true) ->> 'state' = 'invalid', 'nobody can take an invitation for someone else');
select pg_temp.am('da');
select pg_temp.check_that(public.answer_circle_invitation(pg_temp.get('invite')::uuid, true, 'Dawud') ->> 'state' = 'joined', 'and accepts it');
select pg_temp.check_that(public.answer_circle_invitation(pg_temp.get('invite')::uuid, true) ->> 'state' = 'invalid', 'an invitation works once');

-- Roles ---------------------------------------------------------------------
select pg_temp.refused('select ' || f, 'a member is refused: ' || f, 'not-allowed') from unnest(array['public.save_circle(pg_temp.c(), pg_temp.details())', 'public.delete_circle(pg_temp.c())', 'public.create_circle_link(pg_temp.c(), 7)', 'public.set_circle_role(pg_temp.c(), pg_temp.id(''da''), ''moderator'')',
  'public.remove_circle_member(pg_temp.c(), pg_temp.id(''ca''))', 'public.answer_circle_request(pg_temp.c(), pg_temp.id(''ea''), true)', 'public.post_to_circle(pg_temp.c(), ''announcement'', ''x'')', 'public.let_back_into_circle(pg_temp.c(), pg_temp.id(''ea''))']) f;
select pg_temp.am('aa');
select public.set_circle_role(pg_temp.c(), pg_temp.id('ba'), 'moderator');
select pg_temp.am('ba');
select pg_temp.refused('select ' || f, 'a moderator is refused: ' || f, 'not-allowed') from unnest(array['public.save_circle(pg_temp.c(), pg_temp.details())', 'public.delete_circle(pg_temp.c())', 'public.set_circle_role(pg_temp.c(), pg_temp.id(''ca''), ''moderator'')', 'public.remove_circle_member(pg_temp.c(), pg_temp.id(''aa''))']) f;

-- Requests ------------------------------------------------------------------
select pg_temp.am('aa');
select public.save_circle(pg_temp.c(), pg_temp.details('{"listed": true}'));
reset role; delete from public.circle_tries; set role authenticated;
select pg_temp.am('ea');
select pg_temp.check_that(f #>> '{0,name}' = 'Morning readers' and not f #> '{0}' ? 'members' and (f #>> '{0,count}')::int = 4, 'a listed Circle shows its name and size, and nobody in it') from public.find_circles('quran', 'quran') f;
select pg_temp.check_that(public.find_circles('zzz') = '[]' and public.find_circles('', 'faith') = '[]', 'and only to a search that fits');
select pg_temp.check_that(public.ask_to_join_circle(pg_temp.c(), 'Esra', 'Salam') = 'requested', 'a stranger can ask');
select pg_temp.refused($$select pg_temp.view()$$, 'asking is not joining', 'not-a-member');
select pg_temp.am('ba');
select pg_temp.check_that(public.circle_desk(pg_temp.c()) #>> '{requests,0,note}' = 'Salam' and exists (select from jsonb_array_elements(public.circle_news()) n where n ->> 'what' = 'asked' and n ->> 'who' = 'Esra'), 'moderators see who asks');
select public.answer_circle_request(pg_temp.c(), pg_temp.id('ea'), false);
select pg_temp.check_that(not exists (select from jsonb_array_elements(public.circle_news()) n where n ->> 'what' = 'asked'), 'and the notice goes once it is answered');
select pg_temp.am('ea');
select pg_temp.check_that(public.circles_home(pg_temp.day()) #>> '{asked,0,name}' = 'Morning readers' and public.ask_to_join_circle(pg_temp.c()) = 'requested', 'a no is not announced');
select public.withdraw_circle_request(pg_temp.c());
select pg_temp.check_that(public.circles_home(pg_temp.day()) -> 'asked' = '[]', 'a request can be taken back');
select pg_temp.am('ba');
select pg_temp.check_that(public.circle_desk(pg_temp.c()) -> 'requests' = '[]', 'and asking again soon does not reach the moderators');
select pg_temp.am('aa');
select public.save_circle(pg_temp.c(), pg_temp.details('{"approval": true, "listed": false}'));
reset role; delete from public.circle_requests; set role authenticated;
select pg_temp.am('ea');
select pg_temp.check_that(public.join_circle(pg_temp.get('link'), 'Esra') ->> 'state' = 'requested', 'with approval on, a link asks too');
select pg_temp.am('ba');
select public.answer_circle_request(pg_temp.c(), pg_temp.id('ea'), true);
select pg_temp.am('ea');
select pg_temp.check_that(pg_temp.view() #>> '{me,name}' = 'Esra' and exists (select from jsonb_array_elements(public.circle_news()) n where n ->> 'what' = 'accepted'), 'a yes lets them in and tells them');

-- Challenges ----------------------------------------------------------------
select pg_temp.am('ca');
select pg_temp.keep('daily', public.save_challenge(pg_temp.c(), null, pg_temp.plan(), pg_temp.day())::text);
select pg_temp.keep('goal', public.save_challenge(pg_temp.c(), null, pg_temp.plan('{"kind": "together", "title": "Sessions", "target": 100, "unit": "sessions", "ends_on": null}'), pg_temp.day())::text);
select pg_temp.refused($$select public.save_challenge(pg_temp.c(), null, pg_temp.plan('{"ends_on": null}'), pg_temp.day())$$, 'a challenge needs an end');
select pg_temp.refused($$select public.save_challenge(pg_temp.c(), null, pg_temp.plan('{"ends_on": "2020-01-01"}'), pg_temp.day())$$, 'that has not passed', 'wrong-date');
select pg_temp.refused($$select public.save_challenge(pg_temp.c(), null, pg_temp.plan('{"frequency": "weekly"}'), pg_temp.day())$$, 'weekly needs a number of days');
select pg_temp.refused($$select public.save_challenge(pg_temp.c(), null, pg_temp.plan(), pg_temp.day() + 9)$$, 'and nobody can pretend that it is another day', 'wrong-date');
select pg_temp.check_that(public.circle_view(pg_temp.c(), pg_temp.day() + 90) ->> 'id' = pg_temp.c()::text and jsonb_array_length(public.circles_home(pg_temp.day() - 90) -> 'circles') = 1, 'though a device with a wrong clock can still read');
select pg_temp.check_that((pg_temp.challenge('Read daily') ->> 'outOf')::int = 0 and pg_temp.challenge('Read daily') ->> 'mine' = 'private', 'whoever makes it takes part, privately');
select pg_temp.am('da');
select pg_temp.refused($$select public.save_challenge(pg_temp.c(), pg_temp.get('daily')::uuid, pg_temp.plan(), pg_temp.day())$$, 'a member cannot change what someone else made', 'not-allowed');
select pg_temp.refused($$select public.delete_challenge(pg_temp.get('daily')::uuid)$$, 'or delete it', 'not-allowed');
select pg_temp.refused($$select public.check_in(pg_temp.get('daily')::uuid, pg_temp.day(), pg_temp.day(), 1, 'circle')$$, 'checking in comes after joining', 'not-taking-part');
select public.join_challenge(pg_temp.get('daily')::uuid, 'circle', pg_temp.day());
select pg_temp.am('ba');
select public.save_challenge(pg_temp.c(), pg_temp.get('daily')::uuid, pg_temp.plan('{"description": "Any amount"}'), pg_temp.day());
select pg_temp.check_that(pg_temp.challenge('Read daily') ->> 'description' = 'Any amount' and (pg_temp.challenge('Read daily') ->> 'outOf')::int = 30, 'a moderator can, and the total counts people who share');

-- Check-ins: private, general, shared ----------------------------------------
select pg_temp.am('ca');
select public.check_in(pg_temp.get('daily')::uuid, pg_temp.day(), pg_temp.day(), 1, 'private', 'SECRETWORD in the reflection', 'SECRETWORD in the message');
select public.check_in(pg_temp.get('goal')::uuid, pg_temp.day(), pg_temp.day(), 7, 'private', 'SECRETWORD again');
select pg_temp.check_that(d ->> 'reflection' like 'SECRETWORD%' and d ->> 'message' = '', 'a private check-in is there for its author') from pg_temp.challenge('Read daily') c, jsonb_array_elements(c -> 'days') d;
create function pg_temp.everything() returns text language sql as $$ select pg_temp.view()::text || public.circle_feed(pg_temp.c())::text || public.circle_news()::text || public.circles_home(pg_temp.day())::text || public.circle_desk(pg_temp.c())::text $$;
select pg_temp.am(w), pg_temp.check_that(strpos(pg_temp.everything(), 'SECRETWORD') = 0 and public.circle_feed(pg_temp.c(), null, '{checkin}') = '[]' and (pg_temp.challenge('Read daily') ->> 'shared')::int = 0 and (pg_temp.challenge('Sessions') ->> 'shared')::int = 0
  and pg_temp.challenge('Sessions') -> 'people' = '[]', 'and there is no sign of it for ' || w) from unnest(array['aa', 'ba', 'da', 'ea']) w;

select pg_temp.am('ca');
select public.check_in(pg_temp.get('daily')::uuid, pg_temp.day(), pg_temp.day(), 1, 'general', 'SECRETWORD', 'Alhamdulillah');
select pg_temp.am('da');
select pg_temp.check_that(f #>> '{0,body}' = 'Alhamdulillah' and f #>> '{0,met}' = 'true' and f #> '{0,challenge}' = 'null' and f #> '{0,amount}' = 'null' and strpos(f::text, 'Read daily') = 0 and strpos(f::text, 'SECRETWORD') = 0, 'a general one says that a goal was met, and not which') from public.circle_feed(pg_temp.c(), null, '{checkin}') f;
select pg_temp.check_that((pg_temp.challenge('Read daily') ->> 'shared')::int = 0 and jsonb_array_length(public.circle_feed(pg_temp.c(), null, '{checkin}', pg_temp.get('daily')::uuid)) = 0, 'and the challenge does not give it away either');

select pg_temp.am('ca');
select public.check_in(pg_temp.get('daily')::uuid, pg_temp.day(), pg_temp.day(), 1, 'circle', 'SECRETWORD', 'Page 12');
select pg_temp.am('da');
select pg_temp.keep('post', f #>> '{0,id}'), pg_temp.check_that(f #>> '{0,challenge,title}' = 'Read daily' and f #>> '{0,body}' = 'Page 12' and strpos(f::text, 'SECRETWORD') = 0 and jsonb_array_length(f) = 1, 'a shared one says which, and keeps the reflection back') from public.circle_feed(pg_temp.c(), null, '{checkin}') f;
select pg_temp.check_that((c ->> 'shared')::int = 1 and exists (select from jsonb_array_elements(c -> 'people') p where p ->> 'id' = pg_temp.id('ca')::text and (p ->> 'shared')::int = 1) and c -> 'days' = '[]', 'and counts') from pg_temp.challenge('Read daily') c;
select pg_temp.refused($$select public.check_in(pg_temp.get('daily')::uuid, pg_temp.day() + 1, pg_temp.day(), 1, 'circle')$$, 'tomorrow cannot be recorded', 'wrong-date');
select pg_temp.refused($$select public.check_in(pg_temp.get('daily')::uuid, pg_temp.day() - 1, pg_temp.day(), 1, 'circle')$$, 'nor a day before the challenge', 'wrong-date');
select pg_temp.am('ca');
select public.check_in(pg_temp.get('daily')::uuid, pg_temp.day(), pg_temp.day(), 1, 'private');
select pg_temp.am('da');
select pg_temp.check_that(public.circle_feed(pg_temp.c(), null, '{checkin}') = '[]' and (pg_temp.challenge('Read daily') ->> 'shared')::int = 0, 'made private again, it is gone for everyone');

-- Weekly and chosen days ------------------------------------------------------
select pg_temp.am('da');
select pg_temp.keep('weekly', public.save_challenge(pg_temp.c(), null, pg_temp.plan('{"title": "Exercise", "category": "fitness", "frequency": "weekly", "times": 3}'), pg_temp.day())::text);
select pg_temp.keep('chosen', public.save_challenge(pg_temp.c(), null, pg_temp.plan(jsonb_build_object('title', 'Not today', 'frequency', 'custom', 'weekdays', jsonb_build_array((extract(dow from pg_temp.day())::int + 1) % 7))), pg_temp.day())::text);
select pg_temp.check_that((pg_temp.challenge('Exercise') ->> 'mine') = 'private' and (public.circles_home(pg_temp.day()) #>> '{circles,0,due}')::int = 2, 'what is open today leaves out a day that was not chosen');
select pg_temp.refused($$select public.check_in(pg_temp.get('chosen')::uuid, pg_temp.day(), pg_temp.day(), 1, 'circle')$$, 'and it cannot be recorded', 'wrong-date');
reset role;
update public.circle_challenges set starts_on = pg_temp.day() - 16, ends_on = pg_temp.day() + 6 where id = pg_temp.get('weekly')::uuid;
insert into public.circle_checkins (challenge_id, user_id, date, amount, met, visibility) select pg_temp.get('weekly')::uuid, pg_temp.id('da'), pg_temp.day() - i, 1, true, 'circle' from unnest(array[16, 15, 14, 13, 12, 9, 8]) i;
set role authenticated;
select pg_temp.check_that((c ->> 'shared')::int = 5, 'more than three in one week still counts as three') from pg_temp.challenge('Exercise') c;
select public.join_challenge(pg_temp.get('weekly')::uuid, 'circle', pg_temp.day());
select pg_temp.check_that((pg_temp.challenge('Exercise') ->> 'outOf')::int = 11, 'twenty-three days ask for three, three, three and two');

-- A shared goal ---------------------------------------------------------------
select public.check_in(pg_temp.get('goal')::uuid, pg_temp.day(), pg_temp.day(), 49, 'circle');
select pg_temp.check_that((pg_temp.challenge('Sessions') ->> 'shared')::int = 49 and public.circle_feed(pg_temp.c(), null, '{milestone}') = '[]', 'a shared goal adds up');
select pg_temp.am('ea');
select public.check_in(pg_temp.get('goal')::uuid, pg_temp.day(), pg_temp.day(), 51, 'circle');
select pg_temp.check_that((f #>> '{0,milestone}')::int = 100 and jsonb_array_length(f) = 1 and f #> '{0,by}' = 'null', 'and the last step is a milestone of the Circle') from public.circle_feed(pg_temp.c(), null, '{milestone}') f;
select public.undo_check_in(pg_temp.get('goal')::uuid, pg_temp.day());
select pg_temp.check_that((pg_temp.challenge('Sessions') ->> 'shared')::int = 49 and public.circle_feed(pg_temp.c(), null, '{milestone}') = '[]', 'which go when a check-in is taken back');
select pg_temp.refused($$select public.share_milestone(pg_temp.get('daily')::uuid, 7)$$, 'a milestone that was not reached cannot be shared', 'gone');

-- Words -----------------------------------------------------------------------
select pg_temp.am('da');
select pg_temp.keep('post', public.post_to_circle(pg_temp.c(), 'discussion', 'Shall we meet on Friday?')::text);
select pg_temp.am('ea');
select pg_temp.keep('comment', public.comment_in_circle(pg_temp.get('post')::uuid, 'Yes')::text), public.react_in_circle(pg_temp.get('post')::uuid, '🤲', true), public.react_in_circle(pg_temp.get('post')::uuid, '🤲', true);
select pg_temp.refused($$select public.react_in_circle(pg_temp.get('post')::uuid, '👎', true)$$, 'only the four reactions exist');
select pg_temp.refused($$select public.delete_circle_post(pg_temp.get('post')::uuid)$$, 'a member cannot delete the words of others', 'not-allowed');
select pg_temp.am('ca');
select public.react_in_circle(pg_temp.get('post')::uuid, '⭐', true);
select pg_temp.am('da');
select pg_temp.check_that((select count(*) = 1 and max((n ->> 'others')::int) = 1 from jsonb_array_elements(public.circle_news()) n where n ->> 'what' = 'reaction'), 'two reactions to a post are one notification');
select pg_temp.check_that((select jsonb_array_length(p -> 'reactions') = 2 and p #>> '{comments,0,body}' = 'Yes' from jsonb_array_elements(public.circle_feed(pg_temp.c())) p where p ->> 'id' = pg_temp.get('post')), 'reactions and comments come with the post');
select public.post_to_circle(pg_temp.c(), 'encouragement', 'Keep going', null, pg_temp.id('ca'));
select pg_temp.refused($$select public.post_to_circle(pg_temp.c(), 'encouragement', 'x', null, gen_random_uuid())$$, 'encouragement goes to someone in the Circle', 'gone');
select pg_temp.refused($$select public.post_to_circle(pg_temp.c(), 'milestone', 'x')$$, 'nobody can write a milestone by hand', 'empty');

-- Notification choices ----------------------------------------------------------
select pg_temp.am('ca');
select pg_temp.check_that(exists (select from jsonb_array_elements(public.circle_news()) n where n ->> 'what' = 'encouraged' and n ->> 'who' = 'Dawud') and not exists (select from jsonb_array_elements(public.circle_news()) n where n ->> 'kind' = 'checkins'), 'encouragement is told, and single check-ins are not unless asked for');
select public.read_circle_news(), public.set_circle_news('{encouragement}');
select pg_temp.am('da');
select public.post_to_circle(pg_temp.c(), 'encouragement', 'Again', null, pg_temp.id('ca'));
select public.undo_check_in(pg_temp.get('goal')::uuid, pg_temp.day()), public.check_in(pg_temp.get('goal')::uuid, pg_temp.day(), pg_temp.day(), 1, 'circle');
select pg_temp.am('ca');
select pg_temp.check_that((select array_agg(n ->> 'kind') = '{checkins}' from jsonb_array_elements(public.circle_news()) n where n ->> 'read' = 'false'), 'and both follow the choice');
select public.set_my_circle(pg_temp.c(), 'Celine', 'circle', true), public.read_circle_news(), public.set_circle_news('{}');
select pg_temp.am('aa');
select public.post_to_circle(pg_temp.c(), 'announcement', 'Welcome');
select pg_temp.am('ca');
select pg_temp.check_that((public.circles_home(pg_temp.day()) ->> 'unread')::int = 0, 'a Circle that is silenced says nothing');
select pg_temp.refused($$select public.set_circle_news('{everything}')$$, 'only known choices are kept');
reset role; update public.circle_challenges set starts_on = pg_temp.day() - 5, ends_on = pg_temp.day() + 1 where id = pg_temp.get('daily')::uuid; set role authenticated;
select pg_temp.am('da');
select public.circles_home(pg_temp.day()), public.circles_home(pg_temp.day());
select pg_temp.check_that((select count(*) = 1 from jsonb_array_elements(public.circle_news()) n where n ->> 'kind' = 'deadlines'), 'a deadline is told once');

-- Blocking and reporting -------------------------------------------------------
select public.block_person(pg_temp.id('ea'), true);
select pg_temp.check_that((select jsonb_array_length(p -> 'comments') = 0 and jsonb_array_length(p -> 'reactions') = 1 from jsonb_array_elements(public.circle_feed(pg_temp.c())) p where p ->> 'id' = pg_temp.get('post')), 'someone who is blocked is not read');
select pg_temp.am('ea');
select pg_temp.check_that(not exists (select from jsonb_array_elements(public.circle_feed(pg_temp.c())) p where p ->> 'by' = pg_temp.id('da')::text), 'and does not read them');
select pg_temp.refused($$select public.comment_in_circle(pg_temp.get('post')::uuid, 'x')$$, 'or answer them', 'gone');
select pg_temp.refused($$select public.post_to_circle(pg_temp.c(), 'encouragement', 'x', null, pg_temp.id('da'))$$, 'or write to them', 'gone');
select pg_temp.am('da');
select pg_temp.check_that(public.my_blocked_people() #>> '{0,name}' = 'Esra', 'it can be looked up');
select public.block_person(pg_temp.id('ea'), false);
select pg_temp.check_that(public.report_in_circle(pg_temp.c(), 'comment', pg_temp.get('comment')::uuid, 'unkind', 'Please look'), 'a comment can be reported');
select pg_temp.keep('own', public.post_to_circle(pg_temp.c(), 'discussion', 'x')::text);
select pg_temp.check_that(public.circle_desk(pg_temp.c()) -> 'reports' = '[]', 'members do not see reports');
select pg_temp.am('ea');
select public.delete_circle_comment(pg_temp.get('comment')::uuid);
select pg_temp.am('ba');
select pg_temp.check_that(r #>> '{0,words}' = 'Yes' and r #>> '{0,person}' = 'Esra' and strpos(r::text, 'Dawud') = 0, 'moderators see the words, also after they were deleted, and not who sent the report') from (select public.circle_desk(pg_temp.c()) -> 'reports' as r) x;
select public.close_circle_report((public.circle_desk(pg_temp.c()) #>> '{reports,0,id}')::uuid);
select public.delete_circle_post(pg_temp.get('own')::uuid);
select pg_temp.am('ca');
select public.report_in_circle(pg_temp.c(), 'member', pg_temp.id('ba'), 'harassment');
select pg_temp.am('ba');
select pg_temp.check_that(public.circle_desk(pg_temp.c()) -> 'reports' = '[]', 'a report about a moderator is not shown to them');
select pg_temp.am('aa');
select pg_temp.check_that(jsonb_array_length(public.circle_desk(pg_temp.c()) -> 'reports') = 1, 'but to the others');

-- Removing, leaving and deleting ------------------------------------------------
select public.remove_circle_member(pg_temp.c(), pg_temp.id('ea'), true);
select public.save_circle(pg_temp.c(), pg_temp.details('{"approval": false}'));
select pg_temp.am('ea');
select pg_temp.refused($$select pg_temp.view()$$, 'someone who was removed sees nothing', 'not-a-member');
select pg_temp.refused($$select public.circle_feed(pg_temp.c())$$, 'and reads nothing', 'not-a-member');
select pg_temp.check_that(public.join_circle(pg_temp.get('link')) ->> 'state' = 'invalid' and public.circles_home(pg_temp.day()) -> 'circles' = '[]', 'and cannot come back with the link');
select pg_temp.am('aa');
select public.let_back_into_circle(pg_temp.c(), pg_temp.id('ea'));
select pg_temp.am('ea');
select pg_temp.check_that(public.join_circle(pg_temp.get('link'), 'Esra') ->> 'state' = 'joined' and pg_temp.challenge('Sessions') ->> 'mine' is null, 'until they are let back in, and then start afresh');

select pg_temp.am('da');
select public.leave_circle(pg_temp.c());
reset role;
select pg_temp.check_that((select count(*) = 0 from (select user_id from public.circle_checkins union all select user_id from public.circle_participants union all select author from public.circle_posts union all select author from public.circle_comments union all select user_id from public.circle_reactions union all select user_id from public.circle_notices) x where user_id = pg_temp.id('da')), 'leaving takes away everything they wrote and recorded');
select pg_temp.check_that((select created_by is null from public.circle_challenges where id = pg_temp.get('weekly')::uuid), 'while a challenge they made stays for the others');

set role authenticated;
select pg_temp.am('aa');
select public.leave_circle(pg_temp.c());
select pg_temp.am('ba');
select pg_temp.check_that(pg_temp.view() #>> '{me,role}' = 'creator', 'when the creator leaves, a moderator takes over');
select public.set_circle_role(pg_temp.c(), pg_temp.id('ca'), 'creator');
select pg_temp.check_that(pg_temp.view() #>> '{me,role}' = 'moderator', 'a creator can hand it over too');
select public.delete_my_account();
select pg_temp.am('ca');
select public.delete_my_account();
select pg_temp.am('ea');
select pg_temp.check_that(pg_temp.view() #>> '{me,role}' = 'creator' and jsonb_array_length(pg_temp.view() -> 'members') = 1, 'deleting an account hands it over as well');
select public.erase_my_circles();
reset role;
select pg_temp.check_that((select count(*) = 0 from public.circles) and (select count(*) = 0 from public.circle_checkins) and (select count(*) = 0 from public.circle_notices), 'and the last one to go closes the Circle');
select pg_temp.check_that((select count(*) = 2 and bool_and(circle_id is null) from public.circle_reports), 'reports stay for whoever runs NIYYAH');

-- A full Circle ------------------------------------------------------------------
insert into auth.users select ('00000000-0000-0000-0000-0000000002' || lpad(i::text, 2, '0'))::uuid from generate_series(1, 30) i;
set role authenticated;
select pg_temp.keep('circle', public.save_circle(null, pg_temp.details(), 'Esra')::text);
select pg_temp.keep('link', public.create_circle_link(pg_temp.c(), 7));
create temp table joined as select null::text as state where false;
do $$ begin
  for i in 1..30 loop
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000002' || lpad(i::text, 2, '0'), false);
    insert into joined select public.join_circle(pg_temp.get('link'), 'P' || i) ->> 'state';
  end loop;
end $$;
select pg_temp.check_that((select count(*) filter (where state = 'joined') = 29 and count(*) filter (where state = 'full') = 1 from joined), 'a Circle holds thirty people');

set role anon;
select pg_temp.am('');
select pg_temp.refused('select ' || f, 'signed out, refused: ' || f) from unnest(array['public.circles_home(pg_temp.day())', 'public.find_circles()', 'public.join_circle(''x'')', 'public.open_circle_code(''x'')', 'public.circle_view(pg_temp.c(), pg_temp.day())', 'public.circle_news()', 'public.save_circle(null, pg_temp.details())']) f;
reset role;
