alter table medora.documents
  add column if not exists extraction_status text not null default 'pending',
  add column if not exists extracted_text_key text,
  add column if not exists extracted_page_count integer,
  add column if not exists extraction_method text;

alter table medora.documents
  drop constraint if exists documents_extraction_status_check;

alter table medora.documents
  add constraint documents_extraction_status_check
  check (extraction_status in ('pending', 'completed', 'no_text', 'failed'));

alter table medora.documents
  add constraint documents_extracted_page_count_check
  check (extracted_page_count is null or extracted_page_count between 1 and 30);

comment on column medora.documents.extracted_text_key is
  'Private Storage object key for OCR/text extraction output. Never expose a public URL.';
comment on column medora.documents.extraction_status is
  'Server-side extraction state; text output is stored only in the private documents bucket.';
