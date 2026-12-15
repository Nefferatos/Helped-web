-- Rename an audience group (contact tag) across every contact for one agency.
-- When the destination tag already exists on a contact, keep one copy.
CREATE OR REPLACE FUNCTION public.rename_whatsapp_marketing_contact_tag(
  p_agency_id integer,
  p_old_tag text,
  p_new_tag text
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  affected_count integer;
BEGIN
  IF p_agency_id IS NULL OR p_agency_id < 1
    OR p_old_tag IS NULL OR length(btrim(p_old_tag)) = 0
    OR p_new_tag IS NULL OR length(btrim(p_new_tag)) = 0
    OR length(p_old_tag) > 80 OR length(p_new_tag) > 80
    OR left(p_old_tag, 2) = '__'
    OR left(p_new_tag, 2) = '__' THEN
    RAISE EXCEPTION 'Invalid WhatsApp contact group tag' USING ERRCODE = '22023';
  END IF;

  UPDATE public.whatsapp_marketing_contacts AS contact
  SET tags = ARRAY(
        SELECT DISTINCT tag_value
        FROM unnest(array_replace(contact.tags, p_old_tag, p_new_tag)) AS tags(tag_value)
        ORDER BY tag_value
      ),
      updated_at = now()
  WHERE contact.agency_id = p_agency_id
    AND contact.tags @> ARRAY[p_old_tag]::text[];

  GET DIAGNOSTICS affected_count = ROW_COUNT;

  UPDATE public.whatsapp_marketing_campaigns AS campaign
  SET contact_tags = ARRAY(
        SELECT DISTINCT tag_value
        FROM unnest(array_replace(campaign.contact_tags, p_old_tag, p_new_tag)) AS tags(tag_value)
        ORDER BY tag_value
      ),
      updated_at = now()
  WHERE campaign.agency_id = p_agency_id
    AND campaign.contact_tags @> ARRAY[p_old_tag]::text[];

  RETURN affected_count;
END;
$$;

REVOKE ALL ON FUNCTION public.rename_whatsapp_marketing_contact_tag(integer, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rename_whatsapp_marketing_contact_tag(integer, text, text) TO service_role;
