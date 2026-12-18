begin;
-- Many-to-many membership is derived within the same transaction as the CAS write.
create table public.memberships(
 owner_id uuid not null,record_id text not null,
 category text not null check(category in ('collection','deck','module')),
 name text not null check(length(name) between 1 and 512),
 primary key(owner_id,category,name,record_id),
 foreign key(owner_id,record_id) references public.records on delete cascade
);
create index member_record on public.memberships(owner_id,record_id);
alter table public.memberships enable row level security;
revoke all on public.memberships from anon, authenticated;
grant select,insert,update,delete on public.memberships to authenticated;
create policy isolate on public.memberships for all to authenticated
using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);

create function public.index_memberships() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 delete from public.memberships where owner_id=new.owner_id and record_id=new.id;
 if new.deleted then return new; end if;
 if new.kind='book' then
 insert into public.memberships select new.owner_id,new.id,'collection',trim(label)
 from regexp_split_to_table(new.payload->>'collection',',') label where trim(label)<>'' on conflict do nothing;
 elsif new.kind='card' and trim(new.payload->>'collection')<>'' then
 insert into public.memberships values(new.owner_id,new.id,'deck',trim(new.payload->>'collection'));
 elsif new.kind='lesson' and trim(new.payload->>'module')<>'' then
 insert into public.memberships values(new.owner_id,new.id,'module',trim(new.payload->>'module'));
 end if;
 return new;
end $$;
create trigger records_memberships after insert or update on public.records
 for each row execute function public.index_memberships();
update public.records set payload=payload where kind in ('book','card','lesson');
create index active_due on public.records(owner_id,(payload->>'due')) where kind='card' and not deleted;
create index active_parent on public.records(owner_id,(payload->>'parent'),kind) where not deleted;
create index search_ru on public.records using gin(to_tsvector('russian'::regconfig,title || ' ' || coalesce(payload->>'body',''))) where not deleted;
-- Projections keep one version per entity and always apply caller RLS.
create view public.reading_progress with (security_invoker=true) as
 select owner_id,id as book_id,payload->>'chapter' as section_index,payload->>'offset' as section_offset,
 payload->>'progress' as progress,payload->>'status' as status,revision
 from public.records where kind='book' and not deleted;
create view public.lesson_progress with (security_invoker=true) as
 select owner_id,id as lesson_id,payload->>'parent' as program_id,payload->>'done' as done,payload->>'score' as score
 from public.records where kind='lesson' and not deleted;
create view public.knowledge_edges with (security_invoker=true) as
 select owner_id,id,payload->>'parent' as source_id,payload->>'target' as target_id,title as relationship
 from public.records where kind='edge' and not deleted;
create view public.collections with (security_invoker=true) as
 select distinct owner_id,name from public.memberships where category='collection';
create view public.flashcard_decks with (security_invoker=true) as
 select distinct owner_id,name from public.memberships where category='deck';
revoke all on public.reading_progress, public.lesson_progress, public.knowledge_edges,public.collections,public.flashcard_decks from anon, authenticated;
grant select on public.reading_progress, public.lesson_progress, public.knowledge_edges,public.collections,public.flashcard_decks to authenticated;
commit;
