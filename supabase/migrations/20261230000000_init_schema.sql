-- Couples Form: initial schema.
-- Roles, form builder, couple sessions, submissions, answers, scoring and RLS.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('admin', 'customer');
create type public.form_status as enum ('draft', 'published');
create type public.question_type as enum ('likert', 'single_choice', 'ranked_choice');
create type public.session_status as enum ('pending', 'partial', 'completed');
create type public.submission_status as enum ('in_progress', 'submitted');

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user, holds the application role
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now()
);

-- Every sign-up becomes a customer. Admins are promoted manually (see README).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Security definer so policies on other tables can check the role without recursing into
-- the profiles policies.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- forms / questions / question_options (form builder)
-- ---------------------------------------------------------------------------
create table public.forms (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  description text not null default '',
  status public.form_status not null default 'draft',
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create function public.touch_form()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger forms_touch
  before insert or update on public.forms
  for each row execute function public.touch_form();

-- Scoring per question type:
--   likert         points * (value - likert_min) / (likert_max - likert_min)
--   single_choice  score of the chosen option
--   ranked_choice  sum of option score * (max_selections - rank + 1) / max_selections
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.forms (id) on delete cascade,
  type public.question_type not null,
  prompt text not null check (length(trim(prompt)) > 0),
  position integer not null default 0,
  required boolean not null default true,
  -- Likert: points earned at the top of the scale.
  points numeric(8, 2) not null default 0 check (points >= 0),
  likert_min integer,
  likert_max integer,
  likert_min_label text,
  likert_max_label text,
  -- Ranked choice: how many options the respondent must order.
  min_selections integer,
  max_selections integer,
  created_at timestamptz not null default now(),
  unique (id, form_id),
  constraint questions_likert_scale check (
    type <> 'likert'
    or (likert_min is not null and likert_max is not null and likert_max > likert_min)
  ),
  constraint questions_ranked_bounds check (
    type <> 'ranked_choice'
    or (
      min_selections is not null and max_selections is not null
      and min_selections >= 2 and max_selections >= min_selections
    )
  )
);

create index questions_form_idx on public.questions (form_id, position);

create table public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  label text not null check (length(trim(label)) > 0),
  score numeric(8, 2) not null default 0 check (score >= 0),
  position integer not null default 0,
  unique (id, question_id)
);

create index question_options_question_idx on public.question_options (question_id, position);

-- ---------------------------------------------------------------------------
-- couple_sessions: one shared form instance for the two partners
-- ---------------------------------------------------------------------------
create table public.couple_sessions (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.forms (id) on delete cascade,
  label text not null default '',
  share_code text not null unique
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  status public.session_status not null default 'pending',
  partner_a_id uuid references public.profiles (id) on delete set null,
  partner_b_id uuid references public.profiles (id) on delete set null,
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (id, form_id),
  constraint couple_sessions_distinct_partners check (partner_a_id <> partner_b_id)
);

create index couple_sessions_form_idx on public.couple_sessions (form_id);
create index couple_sessions_partner_a_idx on public.couple_sessions (partner_a_id);
create index couple_sessions_partner_b_idx on public.couple_sessions (partner_b_id);

-- ---------------------------------------------------------------------------
-- submissions / answers
-- ---------------------------------------------------------------------------
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  form_id uuid not null,
  respondent_id uuid not null references public.profiles (id) on delete cascade,
  status public.submission_status not null default 'in_progress',
  total_score numeric(10, 2),
  max_score numeric(10, 2),
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  unique (session_id, respondent_id),
  unique (id, form_id),
  foreign key (session_id, form_id)
    references public.couple_sessions (id, form_id) on delete cascade
);

create index submissions_respondent_idx on public.submissions (respondent_id);

-- form_id is repeated so the foreign keys guarantee the question belongs to the form
-- being answered.
create table public.answers (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null,
  form_id uuid not null,
  question_id uuid not null,
  likert_value integer,
  score numeric(10, 2),
  created_at timestamptz not null default now(),
  unique (submission_id, question_id),
  unique (id, question_id),
  foreign key (submission_id, form_id)
    references public.submissions (id, form_id) on delete cascade,
  foreign key (question_id, form_id)
    references public.questions (id, form_id) on delete cascade
);

-- Chosen options. Single choice stores one row with rank 1; ranked choice stores one row
-- per option, rank 1 being the top priority.
create table public.answer_options (
  answer_id uuid not null,
  question_id uuid not null,
  option_id uuid not null,
  rank integer not null default 1 check (rank >= 1),
  primary key (answer_id, option_id),
  unique (answer_id, rank),
  foreign key (answer_id, question_id)
    references public.answers (id, question_id) on delete cascade,
  foreign key (option_id, question_id)
    references public.question_options (id, question_id) on delete cascade
);

create index answer_options_option_idx on public.answer_options (option_id);

-- ---------------------------------------------------------------------------
-- RPC: join a couple session with the shared code
-- ---------------------------------------------------------------------------
create function public.join_couple_session(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_session public.couple_sessions;
  v_submission uuid;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if public.is_admin() then
    raise exception 'admins_cannot_join';
  end if;

  select s.* into v_session
  from public.couple_sessions s
  join public.forms f on f.id = s.form_id and f.status = 'published'
  where s.share_code = upper(trim(p_code))
  for update of s;

  if not found then
    raise exception 'invalid_code';
  end if;

  if v_user is distinct from v_session.partner_a_id
     and v_user is distinct from v_session.partner_b_id then
    if v_session.partner_a_id is null then
      update public.couple_sessions set partner_a_id = v_user where id = v_session.id;
    elsif v_session.partner_b_id is null then
      update public.couple_sessions set partner_b_id = v_user where id = v_session.id;
    else
      raise exception 'session_full';
    end if;
  end if;

  insert into public.submissions (session_id, form_id, respondent_id)
  values (v_session.id, v_session.form_id, v_user)
  on conflict (session_id, respondent_id) do nothing;

  select id into v_submission
  from public.submissions
  where session_id = v_session.id and respondent_id = v_user;

  return v_submission;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: validate, score and close a submission. Scores are always computed here so a
-- respondent cannot set them.
-- ---------------------------------------------------------------------------
create function public.submit_submission(p_submission_id uuid)
returns public.submissions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sub public.submissions;
  v_submitted integer;
begin
  -- Serialise both partners on the session row so the completion count below sees the
  -- other partner's submission.
  perform 1
  from public.couple_sessions cs
  where cs.id = (
    select s.session_id from public.submissions s
    where s.id = p_submission_id and s.respondent_id = auth.uid()
  )
  for update;

  -- Answers are locked before the submission, the same order guard_open_submission uses
  -- for an edit, so a concurrent edit waits instead of deadlocking.
  perform 1
  from public.answers a
  join public.submissions s on s.id = a.submission_id
  where s.id = p_submission_id and s.respondent_id = auth.uid()
  for no key update of a;

  select * into v_sub
  from public.submissions
  where id = p_submission_id and respondent_id = auth.uid()
  for update;

  if not found then
    raise exception 'submission_not_found';
  end if;
  if v_sub.status = 'submitted' then
    raise exception 'already_submitted';
  end if;

  -- Every stored answer must be well formed, and every required question answered.
  if exists (
    select 1
    from public.questions q
    left join public.answers a on a.question_id = q.id and a.submission_id = v_sub.id
    left join lateral (
      select count(*) as picked, coalesce(max(ao.rank), 0) as max_rank
      from public.answer_options ao
      where ao.answer_id = a.id
    ) sel on true
    where q.form_id = v_sub.form_id
      and (q.required or a.id is not null)
      and not coalesce(
        case q.type
          when 'likert' then a.likert_value between q.likert_min and q.likert_max
          when 'single_choice' then sel.picked = 1
          when 'ranked_choice' then
            sel.picked between q.min_selections and q.max_selections
            and sel.max_rank = sel.picked
        end,
        false
      )
  ) then
    raise exception 'incomplete_answers';
  end if;

  update public.answers a
  set score = round(
    case q.type
      when 'likert' then
        q.points * (a.likert_value - q.likert_min) / (q.likert_max - q.likert_min)::numeric
      when 'single_choice' then (
        select o.score
        from public.answer_options ao
        join public.question_options o on o.id = ao.option_id
        where ao.answer_id = a.id
      )
      when 'ranked_choice' then (
        select sum(o.score * (q.max_selections - ao.rank + 1) / q.max_selections::numeric)
        from public.answer_options ao
        join public.question_options o on o.id = ao.option_id
        where ao.answer_id = a.id
      )
    end,
    2
  )
  from public.questions q
  where q.id = a.question_id and a.submission_id = v_sub.id;

  update public.submissions s
  set status = 'submitted',
      submitted_at = now(),
      total_score = coalesce(
        (select sum(a.score) from public.answers a where a.submission_id = s.id), 0
      ),
      max_score = public.form_max_score(s.form_id)
  where s.id = v_sub.id
  returning * into v_sub;

  select count(*) into v_submitted
  from public.submissions
  where session_id = v_sub.session_id and status = 'submitted';

  update public.couple_sessions
  set status = case when v_submitted >= 2 then 'completed' else 'partial' end::public.session_status,
      completed_at = case when v_submitted >= 2 then now() end
  where id = v_sub.session_id;

  return v_sub;
end;
$$;

-- Answers are frozen once the submission is closed. The row lock makes a concurrent edit wait
-- for submit_submission, so stored choices always match the recorded score. Admin and
-- service-role writes (e.g. cascading deletes) are not restricted.
create function public.guard_open_submission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row record;
  v_status public.submission_status;
begin
  if auth.uid() is null or public.is_admin() then
    return coalesce(new, old);
  end if;

  v_row := coalesce(new, old);
  if tg_table_name = 'answers' then
    select s.status into v_status
    from public.submissions s
    where s.id = v_row.submission_id
    for share;
  else
    select s.status into v_status
    from public.submissions s
    where s.id = (select a.submission_id from public.answers a where a.id = v_row.answer_id)
    for share;
  end if;

  if v_status = 'submitted' then
    raise exception 'submission_closed';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger answers_guard_open_submission
  before insert or update or delete on public.answers
  for each row execute function public.guard_open_submission();

create trigger answer_options_guard_open_submission
  before insert or update or delete on public.answer_options
  for each row execute function public.guard_open_submission();

-- Highest score a respondent can reach on a form.
create function public.form_max_score(p_form_id uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(round(
    case q.type
      when 'likert' then q.points
      when 'single_choice' then (
        select max(o.score) from public.question_options o where o.question_id = q.id
      )
      when 'ranked_choice' then (
        select sum(ranked.score * (q.max_selections - ranked.rank + 1) / q.max_selections::numeric)
        from (
          select o.score, row_number() over (order by o.score desc) as rank
          from public.question_options o
          where o.question_id = q.id
        ) ranked
        where ranked.rank <= q.max_selections
      )
    end,
    2
  )), 0)
  from public.questions q
  where q.form_id = p_form_id;
$$;

-- ---------------------------------------------------------------------------
-- Privileges. RLS decides which rows; grants decide which operations and columns.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.join_couple_session(text) to authenticated;
grant execute on function public.submit_submission(uuid) to authenticated;

grant select on public.profiles to authenticated;
-- The role column is not updatable through the API, so users cannot promote themselves.
grant update (full_name) on public.profiles to authenticated;

grant select, insert, update, delete on public.forms to authenticated;
grant select, insert, update, delete on public.questions to authenticated;
grant select, insert, update, delete on public.question_options to authenticated;
grant select, insert, update, delete on public.couple_sessions to authenticated;

-- Submissions are created and closed only through the RPCs above.
grant select on public.submissions to authenticated;

grant select, delete on public.answers to authenticated;
grant insert (id, submission_id, form_id, question_id, likert_value)
  on public.answers to authenticated;
grant update (likert_value) on public.answers to authenticated;
grant select, insert, update, delete on public.answer_options to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.forms enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.couple_sessions enable row level security;
alter table public.submissions enable row level security;
alter table public.answers enable row level security;
alter table public.answer_options enable row level security;

-- profiles
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- forms
create policy "forms: admin manages" on public.forms
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "forms: read published" on public.forms
  for select to authenticated
  using (status = 'published');

-- questions
create policy "questions: admin manages" on public.questions
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "questions: read published" on public.questions
  for select to authenticated
  using (
    exists (select 1 from public.forms f where f.id = form_id and f.status = 'published')
  );

-- question_options
create policy "question_options: admin manages" on public.question_options
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "question_options: read published" on public.question_options
  for select to authenticated
  using (
    exists (
      select 1
      from public.questions q
      join public.forms f on f.id = q.form_id
      where q.id = question_id and f.status = 'published'
    )
  );

-- couple_sessions: partners only see sessions they joined (joining goes through the RPC)
create policy "couple_sessions: admin manages" on public.couple_sessions
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "couple_sessions: partners read" on public.couple_sessions
  for select to authenticated
  using ((select auth.uid()) in (partner_a_id, partner_b_id));

-- submissions: each partner sees only their own; the admin sees both
create policy "submissions: read own or admin" on public.submissions
  for select to authenticated
  using (respondent_id = (select auth.uid()) or (select public.is_admin()));

-- answers: writable only while the respondent's submission is still open
create policy "answers: read own or admin" on public.answers
  for select to authenticated
  using (
    (select public.is_admin())
    or exists (
      select 1 from public.submissions s
      where s.id = submission_id and s.respondent_id = (select auth.uid())
    )
  );

create policy "answers: insert while open" on public.answers
  for insert to authenticated
  with check (
    exists (
      select 1 from public.submissions s
      where s.id = submission_id
        and s.respondent_id = (select auth.uid())
        and s.status = 'in_progress'
    )
  );

create policy "answers: update while open" on public.answers
  for update to authenticated
  using (
    exists (
      select 1 from public.submissions s
      where s.id = submission_id
        and s.respondent_id = (select auth.uid())
        and s.status = 'in_progress'
    )
  )
  with check (
    exists (
      select 1 from public.submissions s
      where s.id = submission_id
        and s.respondent_id = (select auth.uid())
        and s.status = 'in_progress'
    )
  );

create policy "answers: delete while open" on public.answers
  for delete to authenticated
  using (
    exists (
      select 1 from public.submissions s
      where s.id = submission_id
        and s.respondent_id = (select auth.uid())
        and s.status = 'in_progress'
    )
  );

-- answer_options
create policy "answer_options: read own or admin" on public.answer_options
  for select to authenticated
  using (
    (select public.is_admin())
    or exists (
      select 1
      from public.answers a
      join public.submissions s on s.id = a.submission_id
      where a.id = answer_id and s.respondent_id = (select auth.uid())
    )
  );

create policy "answer_options: write while open" on public.answer_options
  for all to authenticated
  using (
    exists (
      select 1
      from public.answers a
      join public.submissions s on s.id = a.submission_id
      where a.id = answer_id
        and s.respondent_id = (select auth.uid())
        and s.status = 'in_progress'
    )
  )
  with check (
    exists (
      select 1
      from public.answers a
      join public.submissions s on s.id = a.submission_id
      where a.id = answer_id
        and s.respondent_id = (select auth.uid())
        and s.status = 'in_progress'
    )
  );
