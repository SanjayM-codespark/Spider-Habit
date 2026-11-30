import { useCallback, useEffect, useState } from 'react'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Alert from '../components/ui/Alert'
import { getSettings, updateServerSettings } from '../services/settings'
import { clearSession } from '../lib/auth'
import { AUTH_EVENTS } from '../lib/api'
import './Settings.css'

function ServerSettings() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [disabled, setDisabled] = useState(false)
  const [form, setForm] = useState({
    smtp_host: '',
    smtp_port: '587',
    smtp_secure: false,
    smtp_user: '',
    smtp_pass: '',
    smtp_from: '',
    jwt_secret: '',
    jwt_expires_in: '1h',
    smtp_pass_configured: false,
    jwt_secret_configured: false,
  })

  const load = useCallback(() => {
    return getSettings()
      .then((data) => {
        setForm({
          smtp_host: data?.smtp_host ?? '',
          smtp_port: String(data?.smtp_port ?? '587'),
          smtp_secure: String(data?.smtp_secure ?? 'false') === 'true',
          smtp_user: data?.smtp_user ?? '',
          smtp_pass: '',
          smtp_from: data?.smtp_from ?? '',
          jwt_secret: '',
          jwt_expires_in: data?.jwt_expires_in ?? '1h',
          smtp_pass_configured: Boolean(data?.smtp_pass_configured),
          jwt_secret_configured: Boolean(data?.jwt_secret_configured),
        })
      })
      .catch((err) => setError(err.message || 'Failed to load settings.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  function setField(field) {
    return (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const port = String(form.smtp_port).trim()
    if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
      setError('SMTP port must be a number between 1 and 65535.')
      return
    }
    if (!/^\d+(s|m|h|d)?$/.test(String(form.jwt_expires_in).trim())) {
      setError('Token lifetime must look like 60, 30m, 12h or 7d.')
      return
    }
    if (form.jwt_secret && form.jwt_secret.length < 16) {
      setError('JWT secret must be at least 16 characters.')
      return
    }

    setSaving(true)
    setDisabled(true)
    try {
      const data = await updateServerSettings({
        smtp_host: form.smtp_host.trim(),
        smtp_port: port,
        smtp_secure: form.smtp_secure ? 'true' : 'false',
        smtp_user: form.smtp_user.trim(),
        smtp_pass: form.smtp_pass,
        smtp_from: form.smtp_from.trim(),
        jwt_secret: form.jwt_secret,
        jwt_expires_in: String(form.jwt_expires_in).trim(),
      })

      setForm((prev) => ({
        ...prev,
        smtp_pass: '',
        jwt_secret: '',
        smtp_pass_configured: Boolean(prev.smtp_pass.trim()) || prev.smtp_pass_configured,
        jwt_secret_configured: Boolean(prev.jwt_secret.trim()) || prev.jwt_secret_configured,
      }))

      if (data?.jwt_secret_changed) {
        setSuccess('JWT secret changed. You will be signed out; sign in again to continue.')
        window.setTimeout(() => {
          clearSession()
          window.dispatchEvent(new CustomEvent(AUTH_EVENTS.UNAUTHORIZED))
        }, 1800)
        return
      }

      setSuccess('Server settings saved successfully.')
      window.setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.message || 'Failed to save server settings.')
    } finally {
      setSaving(false)
      setDisabled(false)
    }
  }

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h2 className="page__title">Server Settings</h2>
          <p className="page__subtitle">Email delivery and JWT signing used by the backend.</p>
        </div>
      </div>

      {loading ? (
        <div className="card">
          <p className="settings__state">Loading settings...</p>
        </div>
      ) : (
        <div className="card settings__card">
          {error && (
            <Alert className="settings__alert" onDismiss={() => setError('')}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert type="success" className="settings__alert" onDismiss={() => setSuccess('')}>
              {success}
            </Alert>
          )}

          <Alert type="info" className="settings__alert">
            Saved values override the backend .env file. Passwords and secrets are never displayed.
          </Alert>

          <form className="settings__form" onSubmit={handleSubmit}>
            <h3 className="card__title">SMTP Email</h3>

            <div className="settings__grid">
              <Input
                label="SMTP Host"
                value={form.smtp_host}
                onChange={setField('smtp_host')}
                placeholder="smtp.example.com"
                disabled={disabled}
              />
              <Input
                label="SMTP Port"
                type="number"
                min="1"
                max="65535"
                value={form.smtp_port}
                onChange={setField('smtp_port')}
                placeholder="587"
                disabled={disabled}
              />
            </div>

            <label className="settings__checkbox">
              <input
                type="checkbox"
                checked={form.smtp_secure}
                onChange={(event) => setForm((prev) => ({ ...prev, smtp_secure: event.target.checked }))}
                disabled={disabled}
              />
              <span>Use implicit SSL/TLS (usually port 465)</span>
            </label>

            <div className="settings__grid">
              <Input
                label="SMTP Username"
                value={form.smtp_user}
                onChange={setField('smtp_user')}
                placeholder="no-reply@example.com"
                disabled={disabled}
              />
              <Input
                label="From Address"
                value={form.smtp_from}
                onChange={setField('smtp_from')}
                placeholder="Spider Habit <no-reply@example.com>"
                hint="Leave blank to use the SMTP username."
                disabled={disabled}
              />
            </div>

            <Input
              label="SMTP Password"
              type="password"
              value={form.smtp_pass}
              onChange={setField('smtp_pass')}
              placeholder={form.smtp_pass_configured ? 'Saved — leave blank to keep' : 'Enter the SMTP password'}
              hint={form.smtp_pass_configured ? 'A password is configured. Leave blank to keep it.' : 'Stored in the backend and never displayed.'}
              autoComplete="new-password"
              disabled={disabled}
            />

            <h3 className="card__title">JWT Signing</h3>

            <div className="settings__grid">
              <Input
                label="Token Lifetime"
                value={form.jwt_expires_in}
                onChange={setField('jwt_expires_in')}
                placeholder="1h"
                hint="Examples: 60, 30m, 12h, 7d"
                disabled={disabled}
              />
            </div>

            <Input
              label="JWT Secret"
              type="password"
              value={form.jwt_secret}
              onChange={setField('jwt_secret')}
              placeholder={form.jwt_secret_configured ? 'Saved — leave blank to keep' : 'Enter at least 16 characters'}
              hint={form.jwt_secret_configured ? 'A secret is configured. Leave blank to keep it.' : 'Changing this signs out all admins.'}
              autoComplete="new-password"
              disabled={disabled}
            />

            <div className="settings__actions">
              <Button type="submit" loading={saving}>
                {saving ? 'Saving...' : 'Save Settings'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default ServerSettings
