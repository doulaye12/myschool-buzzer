import { useEffect, useState } from 'react';
import { HomePage } from './pages/HomePage';
import { HostPage } from './pages/HostPage';
import { PlayPage } from './pages/PlayPage';
import { ProjectionPage } from './pages/ProjectionPage';

type Route = 'home' | 'host' | 'play' | 'projection';

function parseRoute(): Route {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash.startsWith('host')) return 'host';
  if (hash.startsWith('play')) return 'play';
  if (hash.startsWith('projection')) return 'projection';
  return 'home';
}

export function App() {
  const [route, setRoute] = useState<Route>(parseRoute);

  useEffect(() => {
    const onHash = () => setRoute(parseRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  switch (route) {
    case 'host':
      return <HostPage />;
    case 'play':
      return <PlayPage />;
    case 'projection':
      return <ProjectionPage />;
    default:
      return <HomePage />;
  }
}
