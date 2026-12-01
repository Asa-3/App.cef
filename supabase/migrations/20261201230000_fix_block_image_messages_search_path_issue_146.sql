-- Issue #146: fix the mutable search_path reported for the image-blocking trigger.
-- The function is SECURITY INVOKER and only reads NEW.kind; no object lookup is needed.
-- Preserve the trigger, function body, and business behavior.
ALTER FUNCTION public.block_image_messages() SET search_path = '';

-- Rollback (restores the previous mutable search_path warning; use only if required):
-- ALTER FUNCTION public.block_image_messages() RESET search_path;
