-- +goose Up
UPDATE sys_config
SET value = jsonb_set(
        value::jsonb,
        '{home,hero,backgroundImage}',
        '{"url":"","opacity":0.16,"rotate":0,"scale":1,"blur":0,"position":"center"}'::jsonb,
        true
    )::text,
    updated_at = now()
WHERE config_key = 'site.theme_extend_info'
  AND value IS NOT NULL
  AND btrim(value) <> ''
  AND jsonb_typeof(value::jsonb) = 'object'
  AND (value::jsonb #> '{home,hero,backgroundImage}') IS NULL;

-- +goose Down
UPDATE sys_config
SET value = (value::jsonb #- '{home,hero,backgroundImage}')::text,
    updated_at = now()
WHERE config_key = 'site.theme_extend_info';
