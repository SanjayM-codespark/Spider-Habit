INSERT INTO app_settings (key, value, updated_at)
VALUES (
    'jwt_secret',
    md5(random()::text || clock_timestamp()::text || txid_current()::text),
    CURRENT_TIMESTAMP
)
ON CONFLICT (key) DO UPDATE
SET value = CASE
        WHEN TRIM(COALESCE(app_settings.value, '')) = '' THEN EXCLUDED.value
        ELSE app_settings.value
    END,
    updated_at = CASE
        WHEN TRIM(COALESCE(app_settings.value, '')) = '' THEN EXCLUDED.updated_at
        ELSE app_settings.updated_at
    END;

INSERT INTO app_settings (key, value, updated_at)
VALUES ('jwt_expires_in', '1h', CURRENT_TIMESTAMP)
ON CONFLICT (key) DO UPDATE
SET value = CASE
        WHEN TRIM(COALESCE(app_settings.value, '')) = '' THEN EXCLUDED.value
        ELSE app_settings.value
    END,
    updated_at = CASE
        WHEN TRIM(COALESCE(app_settings.value, '')) = '' THEN EXCLUDED.updated_at
        ELSE app_settings.updated_at
    END;
