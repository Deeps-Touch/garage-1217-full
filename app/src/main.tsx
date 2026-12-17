import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import LegacyStudio from './LegacyStudio'
import CarsGallery from './CarsGallery'

/** One origin, two complete modes:
 *  #/huajing (or no hash) = the proven Huajing S full studio, untouched engine (liveries, all panels, six seats, walk, drive, VR).
 *  #/cars (or car=<other>) = full-resolution 11-car collection with scene presets + per-car interior seat viewpoints.
 */
function Router() {
  const read = () => {
    const q = new URLSearchParams(location.search); const car = q.get('car')
    if (location.hash.startsWith('#/cars')) return 'cars'
    if (location.hash.startsWith('#/huajing')) return 'huajing'
    return car && car !== 'huajing' ? 'cars' : 'huajing'
  }
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const f = () => setRoute(read())
    window.addEventListener('hashchange', f); window.addEventListener('popstate', f)
    return () => { window.removeEventListener('hashchange', f); window.removeEventListener('popstate', f) }
  }, [])
  useEffect(() => {
    if (!location.hash) history.replaceState(null, '', '#/huajing')
    ;(window as unknown as { __studioRoute?: string }).__studioRoute = route
  }, [route])
  if (route === 'cars') return <CarsGallery />
  return <LegacyStudio onSwitchCar={() => { location.hash = '#/cars' }} />
}
const root = createRoot(document.getElementById('root')!)
root.render(<Router />)
if (import.meta.hot) import.meta.hot.dispose(() => root.unmount())
