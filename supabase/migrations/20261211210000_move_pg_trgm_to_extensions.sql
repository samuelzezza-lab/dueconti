-- pg_trgm is relocatable; move it out of the exposed public schema. The database search_path includes extensions.
alter extension pg_trgm set schema extensions;