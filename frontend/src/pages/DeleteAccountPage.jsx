import { useState } from 'react'
import { withBase } from '../lib/routes'
import { requestDeleteAccount } from '../services/account'
import './DeleteAccountPage.css'

function DeleteAccountPage({ appName }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (loading) return

    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const result = await requestDeleteAccount(email.trim(), password)
      setSuccess(result?.message || 'Account deleted successfully.')
      setEmail('')
      setPassword('')
    } catch (err) {
      setError(err.message || 'Failed to delete account.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="delete-account">
      <nav className="delete-account__bar">
        <a className="delete-account__brand" href={withBase('/')}>
          {appName}
        </a>
      </nav>
      <main className="delete-account__body">
        <article className="delete-account__card">
          <h1 className="delete-account__title">Delete Account</h1>
          <p className="delete-account__lead">
            Follow these steps to delete your Spider Habit account.
          </p>

          <ol className="delete-account__steps">
            <li>Open the Spider Habit mobile app and log in.</li>
            <li>Go to <strong>Settings</strong>.</li>
            <li>Tap <strong>DELETE ACCOUNT</strong> and confirm.</li>
          </ol>

          <p className="delete-account__note">
            You can also request deletion from this page using your registered email and password.
          </p>

          <form className="delete-account__form" onSubmit={handleSubmit}>
            <label className="delete-account__label">
              Email
              <input
                className="delete-account__input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>

            <label className="delete-account__label">
              Password
              <input
                className="delete-account__input"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>

            {error && <p className="delete-account__status delete-account__status--error">{error}</p>}
            {success && <p className="delete-account__status delete-account__status--success">{success}</p>}

            <button className="delete-account__submit" type="submit" disabled={loading}>
              {loading ? 'Deleting...' : 'Delete Account'}
            </button>
          </form>

          <p className="delete-account__small">
            Deleting your account removes app access and schedules account removal per our retention policy.
          </p>
        </article>
      </main>
    </div>
  )
}

export default DeleteAccountPage
