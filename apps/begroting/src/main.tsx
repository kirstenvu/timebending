import {StrictMode, useState} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import OptInGate from './components/OptInGate.tsx';
import { hasValidAccess } from './utils/subscriptionGate';
import './index.css';

function Root() {
  // hasValidAccess() checkt zowel "heeft ooit het formulier ingevuld" als
  // "is niet inmiddels uitgeschreven (en al 30 dagen niet opnieuw gecheckt)".
  const [unlocked, setUnlocked] = useState(() => hasValidAccess());

  if (!unlocked) {
    return <OptInGate onComplete={() => setUnlocked(true)} />;
  }

  return <App />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
