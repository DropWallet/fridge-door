-- Allow 'path' card type for drawing tool strokes.
-- Run in Supabase Dashboard → SQL Editor after the main schema is applied.
-- If the DROP fails (constraint not found), check: SELECT conname FROM pg_constraint WHERE conrelid = 'public.cards'::regclass AND contype = 'c';

ALTER TABLE public.cards DROP CONSTRAINT IF EXISTS cards_type_check;
ALTER TABLE public.cards ADD CONSTRAINT cards_type_check CHECK (type IN ('text', 'link', 'image', 'path'));
