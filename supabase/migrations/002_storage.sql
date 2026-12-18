begin;
insert into storage.buckets(id,name,public,file_size_limit)
values ('intellect-books','intellect-books',false,157286400);
create policy intellect_private_books on storage.objects for all to authenticated
using(bucket_id='intellect-books' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check(bucket_id='intellect-books' and name ~ '^[0-9a-f-]+/[0-9a-f]{64}$' and (storage.foldername(name))[1]=(select auth.uid())::text);
create function public.delete_my_intellect_account(expected_user uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or expected_user is distinct from auth.uid() then raise insufficient_privilege; end if;
 if exists(select from storage.objects where bucket_id='intellect-books' and split_part(name,'/',1)=expected_user::text) then raise exception 'Remove uploaded books first'; end if;
 delete from auth.users where id=expected_user;
end $$;
revoke all on function public.delete_my_intellect_account(uuid) from public;
grant execute on function public.delete_my_intellect_account(uuid) to authenticated;
commit;
