import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

// StrictMode is left off on purpose: GSAP intro tweens run once on mount.
createRoot(document.getElementById('root')).render(<App />)
