# Supabase Setup Notes

- We are running a self-hosted Supabase instance (not Supabase Cloud).
- URL: https://supabase.turklawai.com
- Instead of multiple projects, we organize apps as separate schemas inside one instance (e.g. app1, app2).
- When using the REST API, call them as schema_table (e.g. /rest/v1/app1_users).
- The same anon or service_role key works for all schemas.
