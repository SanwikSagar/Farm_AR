import { Canvas, type RootState } from '@react-three/fiber';
import { useCallback, useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';
import { useAR } from '../ar/arStore';
import { cameraErrorMessage, startCamera, stopCamera } from '../ar/camera';
import { detectAR, MODE_INFO, type ARMode, type ARSupport } from '../ar/capabilities';
import { requestOrientationPermission, startOrientation, waitForOrientation, type OrientationTracker } from '../ar/orientation';
import { startWebXR, type XRHandles } from '../ar/webxr';
import { audio } from '../audio/AudioEngine';
import { speak } from '../audio/speech';
import { ARMenu } from '../components/ARMenu';
import { Button, IconButton } from '../components/Button';
import { FeedbackPanel } from '../components/FeedbackPanel';
import { FoodTray } from '../components/FoodTray';
import { Icon } from '../components/Icons';
import { ErrorBoundary } from '../components/LoadingScreen';
import { NutritionPanel } from '../components/NutritionPanel';
import { QuizCard } from '../components/QuizCard';
import { Sheet } from '../components/Sheet';
import { SpeakButton } from '../components/SpeakButton';
import { getAnimal, getFood } from '../game/content';
import { useGame } from '../game/store';
import type { Animal } from '../game/types';
import { CameraRig, SurfaceRig, WebXRRig } from '../three/ARRigs';
import { Environment, Lights, useStageCamera } from '../three/Environment';
import { FeedingWorld } from '../three/FeedingWorld';
import { setModelRenderer } from '../three/models';
import { useContextRecovery } from '../three/useContextRecovery';

function ThreeDRig({ petHeight }: { petHeight: number }) {
  useStageCamera(petHeight);
  return <Environment />;
}

interface SceneProps {
  animal: Animal;
  mode: ARMode | null;
  xr: XRHandles | null;
  orientation: React.RefObject<OrientationTracker | null>;
  surface: React.RefObject<HTMLDivElement | null>;
  petHeight: number;
  onPetHeight: (h: number) => void;
  placed: boolean;
}

function SceneContent({ animal, mode, xr, orientation, surface, petHeight, onPetHeight, placed }: SceneProps) {
  const world = (interactive: boolean) => <FeedingWorld animal={animal} surface={surface} interactive={interactive} onPetHeight={onPetHeight} />;
  if (mode === 'webxr' && xr)
    return (
      <WebXRRig xr={xr} petHeight={petHeight} realHeightM={animal.realHeightM}>
        {world(placed)}
      </WebXRRig>
    );
  if (mode === 'surface')
    return (
      <SurfaceRig orientation={orientation} petHeight={petHeight} realHeightM={animal.realHeightM}>
        {world(placed)}
      </SurfaceRig>
    );
  if (mode === 'camera') return <CameraRig petHeight={petHeight}>{world(true)}</CameraRig>;
  return (
    <>
      <ThreeDRig petHeight={petHeight} />
      {world(true)}
    </>
  );
}

export function FeedingScene() {
  const animal = getAnimal(useGame((s) => s.animalId) ?? '');
  const foodId = useGame((s) => s.foodId);
  const phase = useGame((s) => s.phase);
  const reactionDone = useGame((s) => s.reactionDone);
  const round = useGame((s) => s.round);
  const { selectFood, go, closeFeedback, answerQuiz, finishRound } = useGame.getState();
  const food = foodId ? getFood(foodId) : undefined;

  const ar = useAR();
  const surface = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const gl = useRef<THREE.WebGLRenderer | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const orientation = useRef<OrientationTracker | null>(null);
  const [xr, setXr] = useState<XRHandles | null>(null);
  const [support, setSupport] = useState<ARSupport | null>(null);
  const [petHeight, setPetHeight] = useState(1);
  const [menu, setMenu] = useState(false);
  const [info, setInfo] = useState(false);
  const busy = useRef(false);
  const [canvasKey, onCanvasCreated] = useContextRecovery(
    useCallback(({ gl: renderer }: RootState) => {
      gl.current = renderer;
      renderer.setClearColor(0x000000, 0);
      setModelRenderer(renderer);
    }, []),
  );

  useEffect(() => {
    detectAR().then(setSupport);
  }, []);

  const stopAR = useCallback(async () => {
    const { mode } = useAR.getState();
    if (!mode) return;
    useAR.getState().reset();
    orientation.current?.stop();
    orientation.current = null;
    setXr((h) => {
      void h?.end();
      return null;
    });
    stopCamera(video.current, stream.current);
    stream.current = null;
  }, []);

  useEffect(() => () => void stopAR(), [stopAR]);

  const startAR = async (mode: ARMode) => {
    // iOS only shows the motion-sensor permission prompt if asked straight from the tap.
    const motionAllowed = mode === 'surface' ? requestOrientationPermission() : null;
    if (busy.current) return;
    busy.current = true;
    setMenu(false);
    await stopAR();
    useAR.getState().set({ mode, status: 'starting', message: mode === 'webxr' ? 'Starting AR…' : 'Opening the camera…', placed: mode === 'camera' });
    try {
      if (mode === 'webxr') {
        if (!gl.current || !surface.current) throw new Error('renderer not ready');
        const h = await startWebXR(gl.current, surface.current);
        h.session.addEventListener('end', () => void stopAR(), { once: true });
        setXr(h);
        speak('Move your phone slowly to find the floor.');
      } else {
        stream.current = await startCamera(video.current!);
        if (mode === 'surface') {
          await motionAllowed;
          // Trust real sensor data rather than the permission answer (browsers differ here).
          const tracker = startOrientation();
          if (await waitForOrientation(tracker)) {
            orientation.current = tracker;
            speak('Point your phone down at the floor or a table.');
          } else {
            tracker.stop();
            useAR.getState().set({ mode: 'camera', placed: true });
            speak('This device has no motion sensors, so here is camera play instead.');
          }
        }
      }
      useAR.getState().set({ status: 'running', message: '' });
    } catch (e) {
      console.warn('AR start failed', e);
      orientation.current?.stop();
      orientation.current = null;
      stopCamera(video.current, stream.current);
      stream.current = null;
      setXr(null);
      useAR.getState().set({
        mode: null,
        status: 'error',
        message: mode === 'webxr' ? "AR couldn't start on this device. You can still play in 3D!" : cameraErrorMessage(e),
      });
    } finally {
      busy.current = false;
    }
  };

  // Spoken instructions for children who can't read yet.
  useEffect(() => {
    if (phase !== 'feeding' || !animal) return;
    if (food) speak(`Drag the ${food.name.toLowerCase()} into the bowl!`);
  }, [food, phase, animal]);

  if (!animal) return null;
  const inAR = !!ar.mode && ar.status !== 'error';
  const videoOn = ar.mode === 'surface' || ar.mode === 'camera';
  const needsPlacing = (ar.mode === 'webxr' || ar.mode === 'surface') && !ar.placed;
  const showFeedback = phase === 'feedback' && reactionDone && round.outcome;
  const showQuiz = phase === 'quiz' && round.question;

  let hint = '';
  if (ar.status === 'starting') hint = ar.message || 'Starting…';
  else if (ar.mode === 'webxr' && !ar.placed) hint = ar.surfaceFound ? 'Found it! Tap “Put pet here”.' : 'Move your phone slowly to find the floor.';
  else if (ar.mode === 'surface' && !ar.placed) hint = ar.surfaceFound ? 'Found a spot! Tap “Put pet here”.' : 'Point your phone down at the floor or a table.';
  else if (phase === 'feeding' && !round.eaten) hint = food ? `Drag the ${food.name.toLowerCase()} into the bowl!` : 'Pick a food from the basket!';

  return (
    <div className={`screen-in relative h-full overflow-hidden ${videoOn ? 'bg-black' : inAR ? '' : 'sky-bg'}`}>
      <video ref={video} className={`absolute inset-0 size-full object-cover ${videoOn ? '' : 'hidden'}`} playsInline muted />

      <ErrorBoundary
        fallback={(reset) => (
          <div className="absolute inset-0 grid place-items-center p-6 text-center">
            <div className="rounded-3xl bg-white p-5 shadow-soft">
              <p className="mb-3 text-lg font-bold">Oops, the 3D view had a hiccup.</p>
              <Button onClick={reset}>Try again</Button>
            </div>
          </div>
        )}
      >
        <Canvas
          key={canvasKey}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          dpr={[1, 1.75]}
          camera={{ fov: 42, near: 0.05, far: 60 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
          onCreated={onCanvasCreated}
        >
          <Lights />
          <SceneContent
            key={`${ar.mode ?? '3d'}-${xr ? 'x' : ''}`}
            animal={animal}
            mode={ar.status === 'running' || ar.mode === 'camera' ? ar.mode : null}
            xr={xr}
            orientation={orientation}
            surface={surface}
            petHeight={petHeight}
            onPetHeight={setPetHeight}
            placed={ar.placed}
          />
        </Canvas>
      </ErrorBoundary>

      {/* Touch layer + all UI. Also the WebXR DOM-overlay root, so the same UI shows in AR. */}
      <div ref={surface} className="absolute inset-0 flex flex-col" style={{ touchAction: 'none' }}>
        <header className="pointer-events-auto flex items-center gap-2 px-3 safe-top">
          <IconButton
            label={inAR ? 'Exit AR' : 'Back to foods'}
            onClick={() => {
              if (inAR) void stopAR();
              else go('foods');
            }}
          >
            {inAR ? <Icon.Close /> : <Icon.Back />}
          </IconButton>
          <div className="flex min-w-0 flex-1 items-center justify-center">
            <span className="truncate rounded-full bg-white/85 px-4 py-2 font-display text-lg font-black shadow-pop backdrop-blur">
              {inAR && ar.mode ? MODE_INFO[ar.mode].title : `Feed ${animal.name}`}
            </span>
          </div>
          <IconButton label="Food facts" disabled={!food} onClick={() => setInfo(true)}>
            <Icon.Info />
          </IconButton>
          {!inAR && (
            <IconButton
              label="Play in AR"
              variant="sky"
              onClick={() => {
                setMenu(true);
                speak('Play in AR! Ask a grown-up to help.');
              }}
            >
              <Icon.Cube />
            </IconButton>
          )}
        </header>

        {ar.status === 'error' && (
          <div className="pointer-events-auto pop-in mx-auto mt-3 flex max-w-sm items-center gap-2 rounded-3xl bg-white px-4 py-3 shadow-soft">
            <p className="flex-1 font-semibold">{ar.message}</p>
            <IconButton label="OK" onClick={() => useAR.getState().reset()}>
              <Icon.Check />
            </IconButton>
          </div>
        )}

        {ar.mode === 'camera' && ar.status === 'running' && (
          <p className="pointer-events-none mx-auto mt-2 max-w-xs rounded-2xl bg-bark/60 px-3 py-1.5 text-center text-xs font-semibold text-white">
            Camera Play: your pet doesn’t stick to the real world. Use the arrows to move it.
          </p>
        )}

        {hint && !showFeedback && !showQuiz && (
          <div key={hint} data-ui className="pointer-events-auto pop-in mx-auto mt-3 flex max-w-[92%] items-center gap-2 rounded-3xl bg-white/95 py-2 pr-2 pl-4 shadow-soft">
            <p className="text-lg font-extrabold">{hint}</p>
            <SpeakButton text={hint} />
          </div>
        )}

        <div className="flex-1" />

        {/* AR controls */}
        {inAR && ar.status === 'running' && !showFeedback && !showQuiz && (
          <div data-ui className="pointer-events-auto mx-auto mb-2 flex flex-wrap items-center justify-center gap-2 px-3">
            {needsPlacing && (
              <>
                {ar.mode === 'surface' && (
                  <div className="flex rounded-full bg-white/90 p-1 shadow-pop" role="group" aria-label="Where is your pet?">
                    {(['floor', 'table'] as const).map((h) => (
                      <button
                        key={h}
                        type="button"
                        aria-pressed={ar.surfaceHeight === h}
                        onClick={() => {
                          audio.play('tap');
                          useAR.getState().set({ surfaceHeight: h });
                        }}
                        className={`press rounded-full px-4 py-2 font-display font-extrabold capitalize ${ar.surfaceHeight === h ? 'bg-leaf text-white' : 'text-bark'}`}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                )}
                <Button disabled={!ar.surfaceFound} onClick={() => useAR.getState().requestPlace()} sound="select">
                  Put pet here
                </Button>
              </>
            )}
            {!needsPlacing && (
              <>
                <IconButton label="Turn left" variant="ghost" onClick={() => useAR.getState().set({ rotation: ar.rotation - 30 })}>
                  <Icon.Rotate style={{ transform: 'scaleX(-1)' }} />
                </IconButton>
                <IconButton label="Turn right" variant="ghost" onClick={() => useAR.getState().set({ rotation: ar.rotation + 30 })}>
                  <Icon.Rotate />
                </IconButton>
                <IconButton label="Smaller" variant="ghost" onClick={() => useAR.getState().set({ sizeBoost: Math.max(0.5, ar.sizeBoost / 1.25) })}>
                  <Icon.Minus />
                </IconButton>
                <IconButton label="Bigger" variant="ghost" onClick={() => useAR.getState().set({ sizeBoost: Math.min(4, ar.sizeBoost * 1.25) })}>
                  <Icon.Plus />
                </IconButton>
                {(ar.mode === 'webxr' || ar.mode === 'surface') && (
                  <IconButton label="Move pet" variant="ghost" onClick={() => useAR.getState().set({ placed: false })}>
                    <Icon.Move />
                  </IconButton>
                )}
                {ar.mode === 'camera' &&
                  (['left', 'up', 'down', 'right'] as const).map((d) => (
                    <IconButton
                      key={d}
                      label={`Move ${d}`}
                      variant="ghost"
                      onClick={() => {
                        const o = ar.offset;
                        const step = 0.2;
                        useAR.getState().set({ offset: { x: o.x + (d === 'left' ? -step : d === 'right' ? step : 0), z: o.z + (d === 'up' ? -step : d === 'down' ? step : 0) } });
                      }}
                    >
                      <Icon.Arrow dir={d} />
                    </IconButton>
                  ))}
                <IconButton label="Reset" variant="ghost" onClick={() => useAR.getState().set({ rotation: 0, sizeBoost: 1, offset: { x: 0, z: 0 } })}>
                  <Icon.Reset />
                </IconButton>
              </>
            )}
          </div>
        )}

        {!inAR && phase === 'feeding' && !food && !round.eaten && (
          <div className="pointer-events-none relative mx-auto h-0 w-full max-w-lg">
            <div className="drag-hint absolute right-[38%] bottom-4">
              <Icon.Hand size={46} />
            </div>
          </div>
        )}

        {showFeedback || showQuiz ? (
          <div className="pointer-events-none flex justify-center">
            {showFeedback && round.outcome && <FeedbackPanel outcome={round.outcome} onNext={closeFeedback} />}
            {showQuiz && round.question && <QuizCard question={round.question} answer={round.answer} onAnswer={answerQuiz} onDone={finishRound} />}
          </div>
        ) : (
          <FoodTray
            animalId={animal.id}
            selectedId={foodId}
            disabled={phase !== 'feeding' || !!round.eaten || needsPlacing}
            onSelect={(id) => {
              selectFood(id);
              audio.play('select');
            }}
          />
        )}

        {info && food && (
          <Sheet title={food.name} onClose={() => setInfo(false)}>
            <NutritionPanel food={food} animal={animal} />
          </Sheet>
        )}
      </div>

      {menu && <ARMenu support={support} onStart={(m) => void startAR(m)} onClose={() => setMenu(false)} />}
    </div>
  );
}
