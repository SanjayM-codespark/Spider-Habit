import { withBase } from '../../lib/routes'
import './Footer.css'

function Footer({ appName }) {
  return (
    <footer className="footer">
      <span className="footer__copy">
        © {new Date().getFullYear()} {appName} Admin. All rights reserved.
      </span>
      <nav className="footer__links" aria-label="Footer">
        <a href={withBase('/support')}>Support</a>
        <a href={withBase('/privacy')}>Privacy</a>
        <a href={withBase('/terms')}>Terms</a>
      </nav>
    </footer>
  )
}

export default Footer