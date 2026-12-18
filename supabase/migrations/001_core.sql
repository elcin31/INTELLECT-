begin;
create table public.records (
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 id text not null check(length(id) between 1 and 150),
 kind text not null check (kind in ('book','note','concept','research','edge','character','word','journal','program','lesson','card','review','bookmark','highlight','session','settings','source','collection','event','author')),
 title text not null check(length(title)<=5000), payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<4000000),
 deleted boolean not null default false, revision bigint not null default 1, changed_at timestamptz not null default now(),
 primary key(owner_id,id));
create index records_change on public.records(owner_id,changed_at,id);
create index records_kind on public.records(owner_id,kind) where not deleted;
create table public.associations(
 owner_id uuid not null, source_id text not null, target_id text not null, role text not null,
 primary key(owner_id,source_id,role,target_id),
 foreign key(owner_id,source_id) references public.records on delete cascade,
 foreign key(owner_id,target_id) references public.records on delete cascade);
create index associations_reverse on public.associations(owner_id,target_id);
create table public.tags(owner_id uuid not null, record_id text not null, tag text not null check(length(tag)<=256),
 primary key(owner_id,record_id,tag),foreign key(owner_id,record_id) references public.records on delete cascade);
create index tags_search on public.tags(owner_id,tag);
create table public.book_files(owner_id uuid not null,book_id text not null, sha256 text not null check(sha256 ~ '^[0-9a-f]{64}$'), primary key(owner_id,book_id),foreign key(owner_id,book_id) references public.records on delete cascade);
do $$ declare t text; begin
 foreach t in array array['records','associations','tags','book_files'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 execute format('create policy isolate on public.%I for all to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id)',t);
 end loop;
end $$;
create function public.save_record(doc jsonb,expected bigint) returns bigint language plpgsql security invoker set search_path='' as $$
declare uid uuid:=auth.uid(); rid text:=doc->>'id'; ver bigint;
begin
 if uid is null then raise insufficient_privilege; end if;
 if expected=0 then
 insert into public.records(owner_id,id,kind,title,payload,deleted) values(uid,rid,doc->>'kind',doc->>'title',doc-array['id','kind','title','dirty','rev','deleted'],coalesce((doc->>'deleted')::boolean,false)) on conflict do nothing returning revision into ver;
 else
 update public.records set title=doc->>'title',payload=doc-array['id','kind','title','dirty','rev','deleted'],deleted=coalesce((doc->>'deleted')::boolean,false),revision=revision+1,changed_at=clock_timestamp()
 where owner_id=uid and id=rid and revision=expected and kind=doc->>'kind' returning revision into ver;
 end if;
 if ver is null then return 0; end if;
 delete from public.tags where owner_id=uid and record_id=rid;
 insert into public.tags select uid,rid,trim(s) from regexp_split_to_table(doc->>'tags',',') s where trim(s)<>'' on conflict do nothing;
 delete from public.associations where owner_id=uid and source_id=rid;
 insert into public.associations select uid,rid,r.id,v.role from (values ('parent',doc->>'parent'),('target',doc->>'target')) v(role,reference) join public.records r on r.owner_id=uid and r.id=v.reference on conflict do nothing;
 return ver;
end $$;
revoke all on function public.save_record(jsonb,bigint) from public;
grant execute on function public.save_record(jsonb,bigint) to authenticated;
commit;
