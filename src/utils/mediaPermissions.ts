export type MediaPermState = 'granted' | 'denied' | 'prompt' | 'unknown';

export interface MediaPermissionStatus {
  camera: MediaPermState;
  microphone: MediaPermState;
}

export async function queryMediaPermissions(): Promise<MediaPermissionStatus> {
  const result: MediaPermissionStatus = {
    camera: 'unknown',
    microphone: 'unknown',
  };

  if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
    return result;
  }

  try {
    const cam = await navigator.permissions.query({
      name: 'camera' as PermissionName,
    });
    result.camera = cam.state;
  } catch {
    // Browser does not support querying camera permission
  }

  try {
    const mic = await navigator.permissions.query({
      name: 'microphone' as PermissionName,
    });
    result.microphone = mic.state;
  } catch {
    // Browser does not support querying microphone permission
  }

  return result;
}

function stopTracks(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach((t) => t.stop());
}

export async function requestCameraAndMicAccess(): Promise<{
  cameraGranted: boolean;
  micGranted: boolean;
  error?: string;
}> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return {
      cameraGranted: false,
      micGranted: false,
      error:
        'Browser media devices API is unavailable here. Please open the app over HTTPS in a modern browser.',
    };
  }

  // First attempt: single prompt for both camera and microphone
  try {
    const combined = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: 'user' },
      audio: true,
    });
    const hasCam = combined.getVideoTracks().length > 0;
    const hasMic = combined.getAudioTracks().length > 0;
    stopTracks(combined);
    return { cameraGranted: hasCam, micGranted: hasMic };
  } catch (err) {
    const errName = err instanceof DOMException ? err.name : '';
    const errMsg = err instanceof Error ? err.message : String(err);

    // If explicitly blocked by user/browser policy, return actionable instructions
    if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
      return {
        cameraGranted: false,
        micGranted: false,
        error:
          'Permission was blocked or dismissed. Click the camera/lock icon in your browser address bar, set Camera and Microphone to Allow, and try again.',
      };
    }

    // Fallback: request microphone and camera separately in case one device is missing
    let micGranted = false;
    let cameraGranted = false;
    let lastError = errMsg;

    try {
      const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true });
      micGranted = audioOnly.getAudioTracks().length > 0;
      stopTracks(audioOnly);
    } catch (audioErr) {
      lastError =
        audioErr instanceof Error ? audioErr.message : String(audioErr);
    }

    try {
      const videoOnly = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      });
      cameraGranted = videoOnly.getVideoTracks().length > 0;
      stopTracks(videoOnly);
    } catch (videoErr) {
      lastError =
        videoErr instanceof Error ? videoErr.message : String(videoErr);
    }

    if (micGranted || cameraGranted) {
      return {
        cameraGranted,
        micGranted,
        error:
          !cameraGranted
            ? 'Microphone allowed, but no camera was accessible.'
            : !micGranted
              ? 'Camera allowed, but no microphone was accessible.'
              : undefined,
      };
    }

    return {
      cameraGranted: false,
      micGranted: false,
      error: `Could not access camera or microphone: ${lastError}`,
    };
  }
}
