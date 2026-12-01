-- バトル（英語・数学・社会。社会は word_ids に地方の番号を入れる。先生が開き、ログインしている生徒が参加して、時間内に点数をきそう）
-- Supabase の SQL Editor に貼り付けて Run（何度実行しても大丈夫）。schema.sql と members.sql を先に実行しておくこと。
-- テーブルは直接は読み書きできず、下の関数だけを通して使う。

create table if not exists public.battles (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'ready' check (status in ('ready', 'run', 'closed')),
  mode text not null default 'team' check (mode in ('team', 'solo')),
  teams int not null default 2 check (teams between 2 and 6),
  word_ids int[] not null,
  kinds text[] not null,
  sec int not null check (sec between 30 and 1800),
  hide_last boolean not null default true,
  title text,
  start_at timestamptz,
  end_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.battles enable row level security;
-- 教科（english / math）。あとから足した列
alter table public.battles add column if not exists subject text not null default 'english';

create table if not exists public.battle_players (
  battle_id uuid not null references public.battles (id) on delete cascade,
  user_id uuid not null,
  email text not null,
  team int not null default 0,
  score int not null default 0,
  answered int not null default 0,
  correct int not null default 0,
  streak int not null default 0,
  best_streak int not null default 0,
  joined_at timestamptz not null default now(),
  primary key (battle_id, user_id)
);
alter table public.battle_players enable row level security;
-- ゲーム要素（あとから足した列）
alter table public.battles add column if not exists fun boolean not null default true;
alter table public.battles add column if not exists handicap boolean not null default false;
alter table public.battles add column if not exists finalized boolean not null default false;
-- 生徒同士の対戦ルーム：owner（作った生徒）と合言葉。先生のバトルは owner が null
alter table public.battles add column if not exists owner uuid;
alter table public.battles add column if not exists code text;
-- 一問一答の単元（社会の世界地理・歴史、理科、国語）
alter table public.battles add column if not exists units text[] not null default '{}';
alter table public.battle_players add column if not exists shields int not null default 0;
alter table public.battle_players add column if not exists mult numeric not null default 1;
alter table public.battle_players add column if not exists half_score int;
alter table public.battle_players add column if not exists lucky int not null default 0;
-- 表彰を増やすための記録（ラストスパート・シールド・一番乗り・1問の最高点・種類ごとの正解数）
alter table public.battle_players add column if not exists last_pts int not null default 0;
alter table public.battle_players add column if not exists shield_saves int not null default 0;
alter table public.battle_players add column if not exists first_at timestamptz;
alter table public.battle_players add column if not exists max_add int not null default 0;
alter table public.battle_players add column if not exists kind_correct jsonb not null default '{}'::jsonb;

-- 強さ（ハンデ用）。教科ごと。1000 がふつう
create table if not exists public.ratings (
  user_id uuid not null,
  subject text not null,
  rating numeric not null default 1000,
  games int not null default 0,
  primary key (user_id, subject)
);
alter table public.ratings enable row level security;

-- アバター・称号（見た目だけ。全教科で共通）
create table if not exists public.profiles (
  user_id uuid primary key,
  avatar text,
  title text,
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- 確認テストの合格（Lv と教科ごとの装備になる）
create table if not exists public.unit_passes (
  user_id uuid not null,
  unit text not null,
  best int not null default 0,
  passed_at timestamptz not null default now(),
  primary key (user_id, unit)
);
alter table public.unit_passes enable row level security;

-- バトルの表彰（トロフィー）
create table if not exists public.battle_awards (
  battle_id uuid not null references public.battles (id) on delete cascade,
  key text not null,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (battle_id, key)
);
alter table public.battle_awards enable row level security;
create index if not exists battle_awards_user on public.battle_awards (user_id);

-- 問題の種類ごとの点数
create or replace function public.battle_points(p_kind text)
returns int language sql immutable as $$
  select case p_kind
    -- 英語
    when 'en2ja' then 10 when 'listen' then 15 when 'ja2en' then 15 when 'spell' then 30
    -- 数学（計算）
    when 'kuku' then 10 when 'addsub' then 15 when 'muldiv' then 20 when 'signed' then 20
    when 'eq' then 20 when 'frac' then 20 when 'expr' then 20 when 'prob' then 25
    -- 数学（証明）
    when 'pcond' then 20 when 'preason' then 20 when 'pcorr' then 15
    -- 社会（日本地理）
    when 'gpref' then 15 when 'gcap' then 15 when 'gfact' then 20
    -- 一問一答（社会・理科・国語）
    when 'qa' then 15
    else 0 end;
$$;

-- いまの段階：ready（参加受付）／countdown（開始前の数秒）／run／done（時間切れ）／closed
create or replace function public.battle_phase(b public.battles)
returns text language sql stable as $$
  select case
    when b.status = 'closed' then 'closed'
    when b.status = 'ready' then 'ready'
    when now() < b.start_at then 'countdown'
    when now() < b.end_at then 'run'
    else 'done' end;
$$;

-- バトルの中身＋参加者の一覧（最後の1分を隠す設定のときは、点数を隠す）
create or replace function public.battle_view(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  b public.battles;
  v_phase text;
  v_hidden boolean;
  v_me uuid := auth.uid();
begin
  select * into b from public.battles where id = p_id;
  if not found then return null; end if;
  v_phase := public.battle_phase(b);
  v_hidden := b.hide_last and v_phase = 'run' and now() > b.end_at - interval '60 seconds';
  return jsonb_build_object(
    'id', b.id, 'subject', b.subject, 'status', b.status, 'fun', b.fun, 'handicap', b.handicap,
    'room', b.owner is not null, 'owner_me', b.owner = v_me, 'code', b.code, 'phase', v_phase, 'mode', b.mode, 'teams', b.teams,
    'word_ids', to_jsonb(b.word_ids), 'units', to_jsonb(b.units), 'kinds', to_jsonb(b.kinds), 'sec', b.sec, 'hide_last', b.hide_last, 'title', b.title,
    'start_at', b.start_at, 'end_at', b.end_at, 'now', now(), 'hidden', v_hidden,
    'players', coalesce((
      select jsonb_agg(jsonb_build_object(
        'user_id', p.user_id, 'email', p.email, 'team', p.team, 'me', p.user_id = v_me,
        'avatar', (select pr.avatar from public.profiles pr where pr.user_id = p.user_id),
        'lv', 1 + (select count(*) from public.unit_passes u where u.user_id = p.user_id),
        'title', (select pr.title from public.profiles pr where pr.user_id = p.user_id),
        'score', case when v_hidden and p.user_id <> v_me then null else p.score end,
        'answered', case when v_hidden and p.user_id <> v_me then null else p.answered end,
        'correct', case when v_hidden and p.user_id <> v_me then null else p.correct end,
        'best_streak', case when v_hidden and p.user_id <> v_me then null else p.best_streak end,
        'half_score', case when v_phase in ('done', 'closed') then p.half_score end,
        'mult', p.mult,
        'shields', case when p.user_id = v_me then p.shields end,
        -- 表彰用（終わってから見せる）
        'stats', case when v_phase in ('done', 'closed') then jsonb_build_object(
          'lucky', p.lucky, 'last_pts', p.last_pts, 'shield_saves', p.shield_saves,
          'first_ms', (extract(epoch from (p.first_at - b.start_at)) * 1000)::int, 'max_add', p.max_add, 'kinds', p.kind_correct) end
      ) order by p.joined_at)
      from public.battle_players p where p.battle_id = b.id), '[]'::jsonb)
  );
end $$;

-- 生徒：いま開かれているバトル（3時間以内に作られ、終わっていないもの）
create or replace function public.battle_current()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  select id into v_id from public.battles
  where status <> 'closed' and owner is null and created_at > now() - interval '3 hours'
  order by created_at desc limit 1;
  if v_id is null then return null; end if;
  return public.battle_view(v_id);
end $$;

create or replace function public.battle_get(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  return public.battle_view(p_id);
end $$;

-- 生徒：参加する（チーム戦なら、人数のいちばん少ないチームに入る）
create or replace function public.battle_join(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  b public.battles;
  v_team int := 0;
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  select * into b from public.battles where id = p_id for update;
  if not found or b.status = 'closed' then raise exception 'このバトルは終わりました'; end if;
  if not exists (select 1 from public.battle_players where battle_id = p_id and user_id = auth.uid()) then
    if b.mode = 'team' then
      select t into v_team from generate_series(0, b.teams - 1) t
      order by (select count(*) from public.battle_players p where p.battle_id = p_id and p.team = t), t
      limit 1;
    end if;
    insert into public.battle_players (battle_id, user_id, email, team, mult)
    values (p_id, auth.uid(), lower(auth.jwt() ->> 'email'), v_team,
      case when b.handicap then
        round(least(1.3, greatest(0.7, 1000 / coalesce((select rating from public.ratings r where r.user_id = auth.uid() and r.subject = b.subject), 1000))), 2)
      else 1 end);
  end if;
  return public.battle_view(p_id);
end $$;

-- 生徒：1問答えるごとに呼ぶ。点数はサーバーで計算する（3問連続正解ごとに +5）
create or replace function public.battle_answer(p_id uuid, p_kind text, p_correct boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  b public.battles;
  p public.battle_players;
  v_add numeric := 0;
  v_lucky boolean := false;
  v_last boolean := false;
  v_got boolean := false;
  v_used boolean := false;
  v_end_zone boolean;
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  select * into b from public.battles where id = p_id;
  -- 通信の遅れを考えて、終了後3秒までは受け付ける
  if not found or b.status <> 'run' or now() < b.start_at or now() > b.end_at + interval '3 seconds' then
    return null;
  end if;
  if not (p_kind = any (b.kinds)) then return null; end if;
  select * into p from public.battle_players where battle_id = p_id and user_id = auth.uid() for update;
  if not found then return null; end if;
  -- 折り返し地点の点数（大逆転賞に使う）
  if p.half_score is null and now() >= b.start_at + (b.end_at - b.start_at) / 2 then p.half_score := p.score; end if;
  v_end_zone := now() > b.end_at - interval '30 seconds';
  if p_correct then
    p.streak := p.streak + 1;
    v_add := public.battle_points(p_kind) + case when p.streak % 3 = 0 then 5 else 0 end;
    if b.fun then
      -- ラッキー問題（10%で2倍）・ラストチャンス（最後の30秒は2倍）・5連続ごとにシールド
      if random() < 0.1 then v_lucky := true; v_add := v_add * 2; p.lucky := p.lucky + 1; end if;
      if v_end_zone then v_last := true; v_add := v_add * 2; end if;
      if p.streak % 5 = 0 and p.shields < 2 then v_got := true; p.shields := p.shields + 1; end if;
    end if;
    v_add := round(v_add * p.mult);
  else
    if b.fun and p.shields > 0 then
      v_used := true; p.shields := p.shields - 1; -- シールド：連続正解が切れない
    else
      p.streak := 0;
    end if;
  end if;
  update public.battle_players set
    score = score + v_add,
    answered = answered + 1,
    correct = correct + case when p_correct then 1 else 0 end,
    streak = p.streak,
    best_streak = greatest(best_streak, p.streak),
    shields = p.shields,
    lucky = p.lucky,
    half_score = p.half_score,
    last_pts = last_pts + case when v_end_zone then v_add else 0 end,
    shield_saves = shield_saves + case when v_used then 1 else 0 end,
    first_at = case when p_correct and first_at is null then now() else first_at end,
    max_add = greatest(max_add, v_add),
    kind_correct = case when p_correct then jsonb_set(kind_correct, array[left(p_kind, 20)], to_jsonb(coalesce((kind_correct ->> left(p_kind, 20))::int, 0) + 1)) else kind_correct end
  where battle_id = p_id and user_id = auth.uid();
  return jsonb_build_object('add', v_add, 'streak', p.streak, 'lucky', v_lucky, 'last', v_last, 'shield_got', v_got, 'shield_used', v_used, 'shields', p.shields);
end $$;

-- ---------- 講師用 ----------
drop function if exists public.admin_battle_create(text, int, int[], text[], int, boolean, text);
drop function if exists public.admin_battle_create(text, int, int[], text[], int, boolean, text, text);
drop function if exists public.admin_battle_create(text, int, int[], text[], int, boolean, text, text, boolean, boolean);
create or replace function public.admin_battle_create(p_mode text, p_teams int, p_ids int[], p_kinds text[], p_sec int, p_hide_last boolean, p_title text, p_subject text default 'english', p_fun boolean default true, p_handicap boolean default false, p_units text[] default '{}')
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  if p_subject = 'english' and coalesce(array_length(p_ids, 1), 0) < 4 then raise exception '単語が少なすぎます'; end if;
  if coalesce(array_length(p_kinds, 1), 0) = 0 then raise exception '問題の種類を選んでください'; end if;
  update public.battles set status = 'closed' where status <> 'closed' and owner is null;
  insert into public.battles (mode, teams, word_ids, kinds, sec, hide_last, title, subject, fun, handicap, units)
  values (p_mode, p_teams, coalesce(p_ids, '{}'), p_kinds, p_sec, p_hide_last, p_title, coalesce(p_subject, 'english'), coalesce(p_fun, true), coalesce(p_handicap, false), coalesce(p_units, '{}'))
  returning id into v_id;
  -- 古いバトル（1年より前）は消す（表彰の記録も一緒に消える）
  delete from public.battles where created_at < now() - interval '365 days';
  return v_id;
end $$;

-- スタート（5秒のカウントダウンのあと始まる）
create or replace function public.admin_battle_start(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  update public.battles
  set status = 'run', start_at = now() + interval '5 seconds', end_at = now() + interval '5 seconds' + make_interval(secs => sec)
  where id = p_id and status = 'ready';
  return public.battle_view(p_id);
end $$;

-- 時間切れを待たずに終える
create or replace function public.admin_battle_finish(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  update public.battles set end_at = least(end_at, now()) where id = p_id and status = 'run';
  return public.battle_view(p_id);
end $$;

-- チームを変える
create or replace function public.admin_battle_move(p_id uuid, p_user uuid, p_team int)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  update public.battle_players set team = p_team where battle_id = p_id and user_id = p_user;
  return public.battle_view(p_id);
end $$;

-- 閉じる（生徒のホームからバトルの案内が消える）
create or replace function public.admin_battle_close(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  update public.battles set status = 'closed' where id = p_id;
end $$;

-- 講師：いちばん新しいバトル（閉じたものも含む）
create or replace function public.admin_battle_latest()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  select id into v_id from public.battles where status <> 'closed' and owner is null order by created_at desc limit 1;
  if v_id is null then return null; end if;
  return public.battle_view(v_id);
end $$;

-- 講師：表彰を記録する（結果画面を開いたときに、先生の画面が送る。何度送っても同じ）
create or replace function public.admin_battle_awards(p_id uuid, p_awards jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  a jsonb;
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  for a in select * from jsonb_array_elements(p_awards) loop
    if exists (select 1 from public.battle_players where battle_id = p_id and user_id = (a ->> 'user_id')::uuid) then
      insert into public.battle_awards (battle_id, key, user_id)
      values (p_id, left(a ->> 'key', 20), (a ->> 'user_id')::uuid)
      on conflict (battle_id, key) do update set user_id = excluded.user_id;
    end if;
  end loop;
end $$;

-- 講師：結果を強さ（ハンデ用）に反映する（1回だけ）
create or replace function public.admin_battle_finalize(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  b public.battles;
  v_avg numeric;
  p record;
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  select * into b from public.battles where id = p_id for update;
  if not found or b.finalized or b.status <> 'run' or now() < b.end_at then return; end if;
  select avg(score) into v_avg from public.battle_players where battle_id = p_id and answered > 0;
  if coalesce(v_avg, 0) > 0 then
    for p in select user_id, score from public.battle_players where battle_id = p_id and answered > 0 loop
      insert into public.ratings (user_id, subject, rating, games)
      values (p.user_id, b.subject, round(0.75 * 1000 + 0.25 * least(3000, p.score / v_avg * 1000)), 1)
      on conflict (user_id, subject) do update
        set rating = round(0.75 * public.ratings.rating + 0.25 * least(3000, p.score / v_avg * 1000)), games = public.ratings.games + 1;
    end loop;
  end if;
  update public.battles set finalized = true where id = p_id;
end $$;

-- 自分のアバター・称号・これまでの表彰
create or replace function public.profile_mine()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  return jsonb_build_object(
    'avatar', (select avatar from public.profiles where user_id = auth.uid()),
    'title', (select title from public.profiles where user_id = auth.uid()),
    'awards', coalesce((select jsonb_object_agg(key, n) from (
      select key, count(*) n from public.battle_awards where user_id = auth.uid() group by key) t), '{}'::jsonb),
    'passes', coalesce((select jsonb_object_agg(unit, best) from public.unit_passes where user_id = auth.uid()), '{}'::jsonb)
  );
end $$;

-- 確認テストの結果（8割以上で合格。いちばん良い点を残す）
create or replace function public.check_result(p_unit text, p_correct int, p_total int)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  if p_total < 5 or p_correct < 0 or p_correct > p_total or p_unit !~ '^[a-z0-9_:-]{1,40}$' then return false; end if;
  if p_correct * 10 < p_total * 8 then return false; end if;
  insert into public.unit_passes (user_id, unit, best) values (auth.uid(), p_unit, round(p_correct * 100.0 / p_total))
  on conflict (user_id, unit) do update set best = greatest(public.unit_passes.best, excluded.best);
  return true;
end $$;

-- アバター・称号を保存する（形がおかしいものは受け付けない）
create or replace function public.profile_save(p_avatar text, p_title text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  if p_avatar is not null and (length(p_avatar) > 800 or p_avatar !~ '^2:[0-9a-n,]*:([0-9a-zA-Z_-]{128}){2}$') then raise exception 'アバターの形がおかしいです'; end if;
  if p_title is not null and p_title !~ '^[a-z0-9_]{1,30}$' then raise exception '称号の形がおかしいです'; end if;
  insert into public.profiles (user_id, avatar, title, updated_at) values (auth.uid(), p_avatar, p_title, now())
  on conflict (user_id) do update set avatar = excluded.avatar, title = excluded.title, updated_at = now();
end $$;

-- ---------- 生徒同士の対戦ルーム ----------
drop function if exists public.room_create(text, text[], int[], int, text);
create or replace function public.room_create(p_subject text, p_kinds text[], p_ids int[], p_sec int, p_title text, p_units text[] default '{}')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_code text;
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  if p_sec not between 30 and 600 then raise exception '時間がおかしいです'; end if;
  if coalesce(array_length(p_kinds, 1), 0) = 0 then raise exception '問題の種類を選んでください'; end if;
  -- 自分が前に作ったルームは閉じる
  update public.battles set status = 'closed' where owner = auth.uid() and status <> 'closed';
  loop
    v_code := lpad((floor(random() * 10000))::int::text, 4, '0');
    exit when not exists (select 1 from public.battles where code = v_code and status <> 'closed' and created_at > now() - interval '3 hours');
  end loop;
  insert into public.battles (mode, teams, word_ids, kinds, sec, hide_last, title, subject, fun, handicap, owner, code, units)
  values ('solo', 2, coalesce(p_ids, '{}'), p_kinds, p_sec, false, left(p_title, 60), p_subject, true, false, auth.uid(), v_code, coalesce(p_units, '{}'))
  returning id into v_id;
  return public.battle_join(v_id);
end $$;

-- 合言葉でルームに入る
create or replace function public.room_join(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  select id into v_id from public.battles
  where code = p_code and owner is not null and status <> 'closed' and created_at > now() - interval '3 hours'
  order by created_at desc limit 1;
  if v_id is null then raise exception 'その合言葉のルームは見つかりません'; end if;
  if (select count(*) from public.battle_players where battle_id = v_id) >= 8
     and not exists (select 1 from public.battle_players where battle_id = v_id and user_id = auth.uid()) then
    raise exception 'このルームは満員です（8人まで）';
  end if;
  return public.battle_join(v_id);
end $$;

create or replace function public.room_start(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.battles where id = p_id and owner = auth.uid()) then raise exception 'ルームを作った人だけがスタートできます'; end if;
  update public.battles
  set status = 'run', start_at = now() + interval '4 seconds', end_at = now() + interval '4 seconds' + make_interval(secs => sec)
  where id = p_id and status = 'ready';
  return public.battle_view(p_id);
end $$;

create or replace function public.room_close(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.battles set status = 'closed' where id = p_id and owner = auth.uid();
end $$;

-- 自分が参加している、開いているルーム（アプリを開き直したとき用）
create or replace function public.room_mine()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  select b.id into v_id from public.battles b join public.battle_players p on p.battle_id = b.id and p.user_id = auth.uid()
  where b.owner is not null and b.status <> 'closed' and b.created_at > now() - interval '1 hour'
    and (b.end_at is null or b.end_at > now() - interval '10 minutes')
  order by b.created_at desc limit 1;
  if v_id is null then return null; end if;
  return public.battle_view(v_id);
end $$;

-- ======================================================================
-- 学習の記録・宿題（先生が生徒の様子を見る）
-- ======================================================================
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  spec jsonb not null,
  due date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.assignments enable row level security;

create table if not exists public.activity (
  id bigserial primary key,
  user_id uuid not null,
  email text not null,
  subject text not null,
  kind text not null,
  correct int not null default 0,
  total int not null default 0,
  ms int,
  assignment_id uuid references public.assignments (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.activity enable row level security;
create index if not exists activity_user_time on public.activity (user_id, created_at desc);

-- 生徒：練習が1回終わるごとに記録する
create or replace function public.log_activity(p_subject text, p_kind text, p_correct int, p_total int, p_ms int, p_assignment uuid default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  if p_total not between 1 and 500 or p_correct not between 0 and p_total then return; end if;
  insert into public.activity (user_id, email, subject, kind, correct, total, ms, assignment_id)
  values (auth.uid(), lower(auth.jwt() ->> 'email'), left(p_subject, 20), left(p_kind, 30), p_correct, p_total, p_ms,
    (select id from public.assignments where id = p_assignment));
end $$;

-- 生徒：自分の記録（毎日の目標・連続記録に使う）。日本時間の日付ごと
create or replace function public.activity_mine(p_days int default 60)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  return coalesce((
    select jsonb_object_agg(d, n) from (
      select to_char(created_at at time zone 'Asia/Tokyo', 'YYYY-MM-DD') d, sum(total) n
      from public.activity where user_id = auth.uid() and created_at > now() - make_interval(days => least(p_days, 400))
      group by 1) t), '{}'::jsonb);
end $$;

-- 生徒：いま出ている宿題と、自分がやったかどうか
create or replace function public.assignments_mine()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', a.id, 'title', a.title, 'subject', a.subject, 'spec', a.spec, 'due', a.due,
      'done', exists (select 1 from public.activity x where x.assignment_id = a.id and x.user_id = auth.uid()))
      order by a.created_at desc)
    from public.assignments a where a.active), '[]'::jsonb);
end $$;

-- 講師：宿題を出す・しまう・一覧（だれがやったか）
create or replace function public.admin_assignment_create(p_title text, p_subject text, p_spec jsonb, p_due date)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  insert into public.assignments (title, subject, spec, due) values (left(p_title, 80), p_subject, p_spec, p_due) returning id into v_id;
  return v_id;
end $$;

create or replace function public.admin_assignment_close(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  update public.assignments set active = false where id = p_id;
end $$;

create or replace function public.admin_assignment_list()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', a.id, 'title', a.title, 'subject', a.subject, 'spec', a.spec, 'due', a.due, 'active', a.active, 'created_at', a.created_at,
      'done', coalesce((select jsonb_agg(distinct x.email) from public.activity x where x.assignment_id = a.id), '[]'::jsonb))
      order by a.active desc, a.created_at desc)
    from public.assignments a where a.created_at > now() - interval '90 days'), '[]'::jsonb);
end $$;

-- 講師：生徒ごとの学習の記録（最近 p_days 日）
create or replace function public.admin_activity_summary(p_days int default 7)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  return coalesce((
    select jsonb_agg(row_to_json(t)::jsonb order by t.total desc) from (
      select x.email,
        sum(x.total) total,
        sum(x.correct) correct,
        count(distinct to_char(x.created_at at time zone 'Asia/Tokyo', 'YYYY-MM-DD')) days,
        max(x.created_at) last_at,
        jsonb_object_agg(x.subject, x.n) filter (where x.subject is not null) by_subject
      from (
        select email, subject, sum(total) over (partition by email, subject) n, total, correct, created_at
        from public.activity where created_at > now() - make_interval(days => least(p_days, 120))
      ) x
      group by x.email) t), '[]'::jsonb);
end $$;

-- 講師：生徒1人の、種類ごとの正解率（苦手を見つける）
create or replace function public.admin_activity_detail(p_email text, p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  return coalesce((
    select jsonb_agg(row_to_json(t)::jsonb order by t.subject, t.total desc) from (
      select subject, kind, sum(total) total, sum(correct) correct, max(created_at) last_at
      from public.activity where lower(email) = lower(p_email) and created_at > now() - make_interval(days => least(p_days, 400))
      group by subject, kind) t), '[]'::jsonb);
end $$;

-- 講師：これまでのバトル（先生が開いたもの）
create or replace function public.admin_battle_history()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '講師のみ'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', b.id, 'subject', b.subject, 'title', b.title, 'mode', b.mode, 'created_at', b.created_at, 'sec', b.sec,
      'players', (select count(*) from public.battle_players p where p.battle_id = b.id),
      'top', (select jsonb_agg(jsonb_build_object('email', p.email, 'score', p.score, 'team', p.team) order by p.score desc)
              from (select * from public.battle_players p where p.battle_id = b.id order by score desc limit 3) p),
      'awards', (select jsonb_agg(jsonb_build_object('key', a.key, 'email', p.email))
                 from public.battle_awards a join public.battle_players p on p.battle_id = a.battle_id and p.user_id = a.user_id where a.battle_id = b.id)
    ) order by b.created_at desc)
    from (select * from public.battles where owner is null and start_at is not null order by created_at desc limit 50) b), '[]'::jsonb);
end $$;

revoke all on function public.battle_view(uuid) from public, anon, authenticated;
revoke all on function public.battle_phase(public.battles) from public, anon;

-- ============================================================
-- ヨット（ひとりで遊んだ点数とランキング）
-- ============================================================
create table if not exists public.yacht_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid(),
  email text not null,
  score int not null,
  quiz_ok int not null default 0,
  quiz_n int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.yacht_scores enable row level security;
create index if not exists yacht_scores_time on public.yacht_scores (created_at desc);

create or replace function public.yacht_submit(p_score int, p_quiz_ok int, p_quiz_n int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  -- ヨットの最高点は 323 点（1〜6 で 105＋ボーナス 35、チョイス 30、フォーダイス 30、フルハウス 28、S 15、B 30、ヨット 50）
  if p_score not between 0 and 323 or p_quiz_n not between 0 and 100 or p_quiz_ok not between 0 and p_quiz_n then return; end if;
  insert into public.yacht_scores (user_id, email, score, quiz_ok, quiz_n)
  values (auth.uid(), lower(auth.jwt() ->> 'email'), p_score, p_quiz_ok, p_quiz_n);
end $$;

-- ランキング：1人いちばんよい点だけ（今週 or これまで）、上位 20 人
create or replace function public.yacht_ranking(p_period text default 'week')
returns table (email text, avatar text, score int, quiz_ok int, quiz_n int, me boolean)
language sql stable security definer set search_path = public as $$
  select s.email, (select pr.avatar from public.profiles pr where pr.user_id = s.user_id), s.score, s.quiz_ok, s.quiz_n, s.user_id = auth.uid()
  from (
    select distinct on (user_id) user_id, email, score, quiz_ok, quiz_n
    from public.yacht_scores
    where public.is_allowed()
      and (p_period <> 'week' or created_at >= date_trunc('week', now() at time zone 'Asia/Tokyo') at time zone 'Asia/Tokyo')
    order by user_id, score desc, quiz_ok desc, created_at
  ) s
  order by s.score desc, s.quiz_ok desc
  limit 20;
$$;

grant execute on function public.yacht_submit(int, int, int) to authenticated;
grant execute on function public.yacht_ranking(text) to authenticated;

-- ============================================================
-- みんなでヨット（合言葉のルームで順番に振る）
-- サイコロはサーバーで振る（ずるができないように）。点数もサーバーで計算する。
-- ============================================================
create table if not exists public.yacht_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  owner uuid not null default auth.uid(),
  status text not null default 'wait', -- wait / play / done / closed
  turn int not null default 0, -- 何人目の番か（seat）
  round int not null default 1, -- 何ターン目か（1〜12）
  dice int[] not null default '{1,1,1,1,1}',
  held boolean[] not null default '{f,f,f,f,f}',
  rolls int not null default 0, -- この番で振った回数
  -- 見ている人の確率クイズ用：直前に振り直したときの場面（振る前の目と残した目）
  scene_dice int[],
  scene_held boolean[],
  scene_no int not null default 0,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.yacht_rooms enable row level security;
create index if not exists yacht_rooms_code on public.yacht_rooms (code, created_at desc);

create table if not exists public.yacht_room_players (
  room_id uuid not null references public.yacht_rooms (id) on delete cascade,
  user_id uuid not null,
  email text not null,
  seat int not null,
  sheet jsonb not null default '{}'::jsonb,
  quiz_ok int not null default 0,
  quiz_n int not null default 0,
  quiz_seen int not null default 0, -- 答えたクイズの scene_no（同じ場面で2回数えない）
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
alter table public.yacht_room_players enable row level security;

-- 役の点数（アプリの engine.ts と同じ決まり）
create or replace function public.yacht_score(p_cat text, d int[])
returns int language plpgsql immutable as $$
declare
  c int[] := array[0, 0, 0, 0, 0, 0];
  s int := 0;
  v int;
  mx int;
  f int;
begin
  foreach v in array d loop c[v] := c[v] + 1; s := s + v; end loop;
  mx := (select max(x) from unnest(c) x);
  f := array_position(array['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'], p_cat);
  if f is not null then return c[f] * f; end if;
  case p_cat
    when 'choice' then return s;
    when 'four' then return case when mx >= 4 then s else 0 end;
    when 'full' then return case when 3 = any (c) and 2 = any (c) then s else 0 end;
    when 'sstr' then return case when (c[1] > 0 and c[2] > 0 and c[3] > 0 and c[4] > 0) or (c[2] > 0 and c[3] > 0 and c[4] > 0 and c[5] > 0) or (c[3] > 0 and c[4] > 0 and c[5] > 0 and c[6] > 0) then 15 else 0 end;
    when 'bstr' then return case when (c[1] > 0 and c[2] > 0 and c[3] > 0 and c[4] > 0 and c[5] > 0) or (c[2] > 0 and c[3] > 0 and c[4] > 0 and c[5] > 0 and c[6] > 0) then 30 else 0 end;
    when 'yacht' then return case when mx = 5 then 50 else 0 end;
    else raise exception '欄の名前がおかしいです';
  end case;
end $$;

create or replace function public.yacht_room_view(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  r public.yacht_rooms;
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  select * into r from public.yacht_rooms where id = p_id;
  if r.id is null then return null; end if;
  return jsonb_build_object(
    'id', r.id, 'code', r.code, 'status', r.status, 'host', r.owner = auth.uid(),
    'turn', r.turn, 'round', r.round, 'dice', to_jsonb(r.dice), 'held', to_jsonb(r.held), 'rolls', r.rolls,
    'scene', case when r.scene_no > 0 then jsonb_build_object('no', r.scene_no, 'dice', to_jsonb(r.scene_dice), 'held', to_jsonb(r.scene_held)) end,
    'players', coalesce((
      select jsonb_agg(jsonb_build_object(
        'user_id', p.user_id, 'email', p.email, 'seat', p.seat, 'sheet', p.sheet,
        'quiz_ok', p.quiz_ok, 'quiz_n', p.quiz_n, 'quiz_seen', p.quiz_seen, 'me', p.user_id = auth.uid(),
        'avatar', (select pr.avatar from public.profiles pr where pr.user_id = p.user_id)
      ) order by p.seat)
      from public.yacht_room_players p where p.room_id = r.id), '[]'::jsonb)
  );
end $$;

-- ルームを作る（4けたの合言葉）
create or replace function public.yacht_room_create()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_code text;
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  update public.yacht_rooms set status = 'closed' where owner = auth.uid() and status in ('wait', 'play');
  loop
    v_code := lpad((floor(random() * 10000))::int::text, 4, '0');
    exit when not exists (select 1 from public.yacht_rooms where code = v_code and status <> 'closed' and created_at > now() - interval '3 hours');
  end loop;
  insert into public.yacht_rooms (code) values (v_code) returning id into v_id;
  insert into public.yacht_room_players (room_id, user_id, email, seat) values (v_id, auth.uid(), lower(auth.jwt() ->> 'email'), 0);
  return public.yacht_room_view(v_id);
end $$;

-- 合言葉で入る（始まる前だけ・6人まで。もう入っているなら、そのまま見る）
create or replace function public.yacht_room_join(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.yacht_rooms;
  n int;
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  select * into r from public.yacht_rooms
  where code = p_code and status <> 'closed' and created_at > now() - interval '3 hours'
  order by created_at desc limit 1;
  if r.id is null then raise exception 'その合言葉のルームはありません'; end if;
  if exists (select 1 from public.yacht_room_players where room_id = r.id and user_id = auth.uid()) then
    return public.yacht_room_view(r.id);
  end if;
  if r.status <> 'wait' then raise exception 'もう始まっています'; end if;
  select count(*) into n from public.yacht_room_players where room_id = r.id;
  if n >= 6 then raise exception '6人でいっぱいです'; end if;
  insert into public.yacht_room_players (room_id, user_id, email, seat)
  values (r.id, auth.uid(), lower(auth.jwt() ->> 'email'), (select coalesce(max(seat), -1) + 1 from public.yacht_room_players where room_id = r.id));
  update public.yacht_rooms set updated_at = now() where id = r.id;
  return public.yacht_room_view(r.id);
end $$;

-- 自分が入っている、いちばん新しいルーム（画面を開き直したとき用）
create or replace function public.yacht_room_mine()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if not public.is_allowed() then return null; end if;
  select r.id into v_id from public.yacht_rooms r join public.yacht_room_players p on p.room_id = r.id
  where p.user_id = auth.uid() and r.status in ('wait', 'play') and r.created_at > now() - interval '3 hours'
  order by r.created_at desc limit 1;
  if v_id is null then return null; end if;
  return public.yacht_room_view(v_id);
end $$;

-- はじめる（作った人だけ）。順番は入った順
create or replace function public.yacht_room_start(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  if not exists (select 1 from public.yacht_rooms where id = p_id and owner = auth.uid() and status = 'wait') then
    return public.yacht_room_view(p_id);
  end if;
  -- 抜けた人がいても順番がとばないように、入った順に 0,1,2… とつけ直す
  update public.yacht_room_players p set seat = s.n
  from (select user_id, row_number() over (order by joined_at) - 1 as n from public.yacht_room_players where room_id = p_id) s
  where p.room_id = p_id and p.user_id = s.user_id;
  update public.yacht_rooms set status = 'play', turn = 0, round = 1, rolls = 0, held = '{f,f,f,f,f}', scene_no = 0, updated_at = now()
  where id = p_id;
  return public.yacht_room_view(p_id);
end $$;

-- 振る（自分の番だけ・1つの番で3回まで）。held は残す目
create or replace function public.yacht_room_roll(p_id uuid, p_held boolean[])
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.yacht_rooms;
  v_seat int;
  d int[];
  h boolean[];
  i int;
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  select * into r from public.yacht_rooms where id = p_id for update;
  select seat into v_seat from public.yacht_room_players where room_id = p_id and user_id = auth.uid();
  if r.status <> 'play' or v_seat is distinct from r.turn then raise exception 'いまはあなたの番ではありません'; end if;
  if r.rolls >= 3 then raise exception 'もう3回振りました'; end if;
  -- 1回目は全部振る
  h := case when r.rolls = 0 or p_held is null or array_length(p_held, 1) <> 5 then '{f,f,f,f,f}'::boolean[] else p_held end;
  d := r.dice;
  for i in 1..5 loop
    if not h[i] then d[i] := 1 + floor(random() * 6)::int; end if;
  end loop;
  update public.yacht_rooms set
    dice = d, held = h, rolls = r.rolls + 1, updated_at = now(),
    -- 1〜4個残して振り直したときは、見ている人のクイズの場面にする
    scene_dice = case when r.rolls >= 1 and (select count(*) from unnest(h) x where x) between 1 and 4 then r.dice else scene_dice end,
    scene_held = case when r.rolls >= 1 and (select count(*) from unnest(h) x where x) between 1 and 4 then h else scene_held end,
    scene_no = case when r.rolls >= 1 and (select count(*) from unnest(h) x where x) between 1 and 4 then scene_no + 1 else scene_no end
  where id = p_id;
  return public.yacht_room_view(p_id);
end $$;

-- 次の人の番へ（全員12欄うまったら終わり）
create or replace function public.yacht_room_next(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  n int;
  r public.yacht_rooms;
begin
  select * into r from public.yacht_rooms where id = p_id;
  select count(*) into n from public.yacht_room_players where room_id = p_id;
  if r.turn + 1 >= n then
    if r.round >= 12 then
      update public.yacht_rooms set status = 'done', rolls = 0, updated_at = now() where id = p_id;
      return;
    end if;
    update public.yacht_rooms set turn = 0, round = r.round + 1, rolls = 0, held = '{f,f,f,f,f}', updated_at = now() where id = p_id;
  else
    update public.yacht_rooms set turn = r.turn + 1, rolls = 0, held = '{f,f,f,f,f}', updated_at = now() where id = p_id;
  end if;
end $$;

-- 欄に点を書く（自分の番・1回以上振ったあと）
create or replace function public.yacht_room_score(p_id uuid, p_cat text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.yacht_rooms;
  p public.yacht_room_players;
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  select * into r from public.yacht_rooms where id = p_id for update;
  select * into p from public.yacht_room_players where room_id = p_id and user_id = auth.uid();
  if r.status <> 'play' or p.seat is distinct from r.turn then raise exception 'いまはあなたの番ではありません'; end if;
  if r.rolls < 1 then raise exception '先にサイコロを振ってください'; end if;
  if p.sheet ? p_cat then raise exception 'その欄はもう使いました'; end if;
  update public.yacht_room_players set sheet = sheet || jsonb_build_object(p_cat, public.yacht_score(p_cat, r.dice))
  where room_id = p_id and user_id = auth.uid();
  perform public.yacht_room_next(p_id);
  return public.yacht_room_view(p_id);
end $$;

-- 作った人が、止まっている人の番を代わりに進める（振っていれば点の高い欄、振っていなければ空いている欄に0点）
create or replace function public.yacht_room_skip(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.yacht_rooms;
  p public.yacht_room_players;
  v_cat text;
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  select * into r from public.yacht_rooms where id = p_id and owner = auth.uid() for update;
  if r.id is null or r.status <> 'play' then raise exception 'できません'; end if;
  select * into p from public.yacht_room_players where room_id = p_id and seat = r.turn;
  select c into v_cat from unnest(array['ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'choice', 'four', 'full', 'sstr', 'bstr', 'yacht']) with ordinality as t(c, o)
  where not (p.sheet ? c)
  order by case when r.rolls > 0 then public.yacht_score(c, r.dice) else 0 end desc, o
  limit 1;
  update public.yacht_room_players set sheet = sheet || jsonb_build_object(v_cat, case when r.rolls > 0 then public.yacht_score(v_cat, r.dice) else 0 end)
  where room_id = p_id and seat = r.turn;
  perform public.yacht_room_next(p_id);
  return public.yacht_room_view(p_id);
end $$;

-- 見ている人の確率クイズの結果（同じ場面は1回だけ数える）
create or replace function public.yacht_room_quiz(p_id uuid, p_no int, p_ok boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  update public.yacht_room_players set quiz_n = quiz_n + 1, quiz_ok = quiz_ok + case when p_ok then 1 else 0 end, quiz_seen = p_no
  where room_id = p_id and user_id = auth.uid() and quiz_seen < p_no
    and p_no <= (select scene_no from public.yacht_rooms where id = p_id);
end $$;

-- 抜ける（始まる前だけ）／作った人が閉じる
create or replace function public.yacht_room_leave(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_allowed() then raise exception 'メンバーのみ'; end if;
  if exists (select 1 from public.yacht_rooms where id = p_id and owner = auth.uid()) then
    update public.yacht_rooms set status = 'closed' where id = p_id;
  else
    delete from public.yacht_room_players p using public.yacht_rooms r
    where p.room_id = p_id and p.user_id = auth.uid() and r.id = p_id and r.status = 'wait';
  end if;
end $$;
