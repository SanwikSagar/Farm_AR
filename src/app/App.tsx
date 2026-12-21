import { lazy, Suspense, useEffect, useState } from 'react';
import { audio } from '../audio/AudioEngine';
import { setVoiceEnabled } from '../audio/speech';
import { LoadingScreen } from '../components/LoadingScreen';
import { SettingsSheet } from '../components/SettingsSheet';
import { useGame } from '../game/store';
import { PetSelectionScene } from '../scenes/PetSelectionScene';
import { hasWebGL2 } from '../utils/support';

function NoWebGLScreen() {
  return (
    <main className="app-height grid place-items-center sky-bg p-6 text-center">
      <div className="max-w-sm rounded-3xl bg-white p-6 shadow-soft">
        <h1 className="mb-2 text-3xl font-black">Feed &amp; Learn</h1>
        <p className="text-lg font-semibold">This browser can’t show the 3D pets.</p>
        <p className="mt-3 text-sm text-bark-soft">
          Please update your browser, or open the game in a recent Chrome, Safari (iOS 15 or newer), Firefox, Edge or Samsung Internet. If it’s already up to date, turn on “hardware acceleration” in the browser settings.
        </p>
      </div>
    </main>
  );
}

// Screens after the first one are split into their own chunks and loaded on demand.
const FoodSelectionScene = lazy(() => import('../scenes/FoodSelectionScene').then((m) => ({ default: m.FoodSelectionScene })));
const FeedingScene = lazy(() => import('../scenes/FeedingScene').then((m) => ({ default: m.FeedingScene })));
const ResultsScene = lazy(() => import('../scenes/ResultsScene').then((m) => ({ default: m.ResultsScene })));

export function App() {
  const screen = useGame((s) => s.screen);
  const settings = useGame((s) => s.settings);
  const settingsOpen = useGame((s) => s.settingsOpen);
  const hasAnimal = useGame((s) => !!s.animalId);
  const [webgl] = useState(hasWebGL2);

  useEffect(() => {
    audio.setVolumes(settings.music, settings.sfx);
    setVoiceEnabled(settings.voice);
  }, [settings]);

  // Browsers only allow sound after the first tap (older iOS needs touchend/click, not pointerdown).
  useEffect(() => {
    const unlock = () => audio.unlock();
    const events = ['pointerdown', 'touchend', 'click', 'keydown'];
    events.forEach((e) => window.addEventListener(e, unlock, { passive: true }));
    const onVis = () => audio.suspend(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      events.forEach((e) => window.removeEventListener(e, unlock));
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // Preload the next screens while the child picks a pet.
  useEffect(() => {
    const t = setTimeout(() => {
      void import('../scenes/FoodSelectionScene');
      void import('../scenes/FeedingScene');
      void import('../scenes/ResultsScene');
    }, 1500);
    return () => clearTimeout(t);
  }, []);

  const current = !hasAnimal ? 'pets' : screen;

  if (!webgl) return <NoWebGLScreen />;

  return (
    <main className="app-height mx-auto w-full overflow-hidden">
      <Suspense fallback={<LoadingScreen />}>
        {current === 'pets' && <PetSelectionScene />}
        {current === 'foods' && <FoodSelectionScene />}
        {current === 'feeding' && <FeedingScene />}
        {current === 'results' && <ResultsScene />}
      </Suspense>
      {settingsOpen && <SettingsSheet />}
    </main>
  );
}
