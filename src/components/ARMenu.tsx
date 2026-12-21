import { MODE_INFO, type ARMode, type ARSupport } from '../ar/capabilities';
import { Button } from './Button';
import { Icon } from './Icons';
import { Sheet } from './Sheet';

/** Lets the player (or a grown-up) pick an AR mode, with an honest description of each. */
export function ARMenu({ support, onStart, onClose }: { support: ARSupport | null; onStart: (m: ARMode) => void; onClose: () => void }) {
  const modes: ARMode[] = support ? (['webxr', 'surface', 'camera'] as ARMode[]).filter((m) => (m === 'webxr' ? support.webxr : m === 'surface' ? support.surface : support.camera)) : [];
  return (
    <Sheet title="Play in AR" onClose={onClose}>
      {!support && <p>Checking your device…</p>}
      {support && !support.secure && (
        <p className="mb-3 rounded-2xl bg-sun/30 p-3 text-sm font-semibold">AR and the camera need a secure (https://) link. Ask a grown-up to open the game with https.</p>
      )}
      {support && modes.length === 0 && (
        <p className="rounded-2xl bg-white p-4 text-lg font-semibold">This device can’t use AR or the camera here. You can keep playing in 3D!</p>
      )}
      <div className="flex flex-col gap-3">
        {modes.map((m, i) => (
          <div key={m} className="rounded-3xl bg-white p-4">
            <div className="flex items-center gap-2">
              <span className="grid size-10 place-items-center rounded-full bg-sky/20 text-sky">{m === 'camera' ? <Icon.Camera /> : <Icon.Cube />}</span>
              <h3 className="text-xl font-black">{MODE_INFO[m].title}</h3>
              {i === 0 && <span className="ml-auto rounded-full bg-leaf px-2 py-0.5 text-xs font-extrabold text-white">Best</span>}
            </div>
            <p className="mt-1 text-lg font-semibold">{MODE_INFO[m].kid}</p>
            <p className="mt-1 text-xs text-bark-soft">{MODE_INFO[m].honest}</p>
            <Button className="mt-3 w-full" variant={i === 0 ? 'primary' : 'secondary'} size="md" onClick={() => onStart(m)}>
              Start
            </Button>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-bark-soft">The camera picture stays on this device. Nothing is recorded or sent anywhere.</p>
    </Sheet>
  );
}
