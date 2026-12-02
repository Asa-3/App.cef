-- Issue #114: pin the trigger function search_path without changing behavior.
-- This migration is already applied remotely as version 20261201231528.
ALTER FUNCTION public.block_image_messages() SET search_path = '';

-- Rollback (restores the previous mutable search_path warning; use only if required):
-- ALTER FUNCTION public.block_image_messages() RESET search_path;
