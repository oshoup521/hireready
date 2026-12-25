import { Columns2, Moon, Sun, X } from 'lucide-react'
import './Header.css'

/**
 * Header — App name, compare mode button and theme toggle.
 * (The tagline now lives in the Hero headline on the home screen.)
 * Props:
 *   theme            {string}   "dark" | "light"
 *   onToggleTheme    {function} called when the theme button is clicked
 *   compareMode      {bool}     true when compare mode is active
 *   onToggleCompare  {function} called when the compare button is clicked
 *   onLogoClick      {function} called when the logo/name is clicked — resets app
 */
export default function Header({ theme, onToggleTheme, compareMode, onToggleCompare, onLogoClick }) {
  return (
    <header className="site-header">
      {/* Inner wrapper keeps content aligned to the same max-width as the page */}
      <div className="header-inner">
        {/* Logo / app name — clickable, resets to the initial state */}
        <button
          className="header-left header-logo-btn"
          onClick={onLogoClick}
          type="button"
          aria-label="Go to home"
        >
          <img src="/logo.svg" alt="HireReady Logo" className="header-icon" />
          <span className="header-logo">HireReady</span>
        </button>

        <div className="header-actions">
          {/* Compare mode toggle */}
          <button
            className={`compare-toggle${compareMode ? ' compare-toggle--active' : ''}`}
            onClick={onToggleCompare}
            title={compareMode ? 'Back to single mode' : 'Compare resume against multiple JDs'}
            type="button"
          >
            {compareMode ? <X size={15} aria-hidden="true" /> : <Columns2 size={15} aria-hidden="true" />}
            <span>{compareMode ? 'Exit compare' : 'Compare'}</span>
          </button>

          {/* Theme toggle button */}
          <button
            className={`theme-toggle theme-toggle--${theme}`}
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {/* Both icons are rendered; CSS cross-fades + rotates between them */}
            <Sun size={16} className="theme-icon theme-icon--sun" aria-hidden="true" />
            <Moon size={16} className="theme-icon theme-icon--moon" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  )
}
