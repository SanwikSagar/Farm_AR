/** Which AR experiences this device/browser can run. Never throws. */
export interface ARSupport {
  secure: boolean;
  webxr: boolean;
  camera: boolean;
  /** Motion sensors + camera: marker-free "Floor AR" (works on iOS too). */
  surface: boolean;
}

export type ARMode = 'webxr' | 'surface' | 'camera';

let cached: Promise<ARSupport> | null = null;

export function detectAR(): Promise<ARSupport> {
  cached ??= (async () => {
    const secure = typeof window !== 'undefined' && window.isSecureContext;
    const camera = secure && !!navigator.mediaDevices?.getUserMedia;
    let webxr = false;
    try {
      webxr = secure && !!navigator.xr && (await navigator.xr.isSessionSupported('immersive-ar'));
    } catch {
      webxr = false;
    }
    return { secure, webxr, camera, surface: camera && 'DeviceOrientationEvent' in window };
  })();
  return cached;
}

export const MODE_INFO: Record<ARMode, { title: string; kid: string; honest: string }> = {
  webxr: {
    title: 'Real AR',
    kid: 'Put your pet on the floor or a table!',
    honest: 'Finds real flat surfaces with WebXR. Your pet stays in place, even when you walk around.',
  },
  surface: {
    title: 'Floor AR',
    kid: 'Point at the floor or a table and place your pet!',
    honest: "Uses the phone's motion sensors – no picture to print. Your pet stays put when you turn the phone, but walking around isn't tracked. Pick Floor or Table for the best size.",
  },
  camera: {
    title: 'Camera Play',
    kid: 'See your pet with the camera!',
    honest: "Shows your pet over the camera picture. It doesn't stick to the real world – move it with the buttons.",
  },
};
