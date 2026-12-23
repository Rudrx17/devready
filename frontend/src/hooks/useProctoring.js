import { useCallback, useEffect, useRef, useState } from 'react';

export const MAX_STRIKES = 3;
export const GRACE_SECONDS = 10;

export const EVENT_LABELS = {
  FULLSCREEN_EXIT: 'Exited fullscreen',
  TAB_SWITCH: 'Switched tab or minimized window',
  WINDOW_BLUR: 'Left assessment window',
  CAMERA_OFF: 'Camera turned off',
  MIC_MUTED: 'Microphone muted',
  PASTE: 'Pasted text',
  FAST_CORRECT: 'Hard question answered in under 5s',
  NO_RUN_PASTE: 'Passed coding without running samples after large paste',
  SECOND_LOGIN: 'Signed in from another session during round',
  PROCTORING_TERMINATED: 'Round ended by proctoring rule',
  STRIKE_LIMIT: 'Reached violation limit',
};

const VIOLATION_MESSAGES = {
  FULLSCREEN_EXIT: 'You exited fullscreen mode. Return to fullscreen to continue your round.',
  TAB_SWITCH: 'You switched tabs or minimized the window. Stay on this screen to continue.',
  CAMERA_OFF: 'Your camera stopped or was disabled. Re-enable your camera to continue.',
  MIC_MUTED: 'Your microphone stopped or was muted. Re-enable your microphone to continue.',
};

export function useProctoring({ enabled, onEvent, onTerminate }) {
  const [ready, setReady] = useState(false);
  const [stream, setStream] = useState(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [error, setError] = useState('');
  const [strikes, setStrikes] = useState(0);
  const [violation, setViolation] = useState(null);
  const [toast, setToast] = useState('');

  const streamRef = useRef(null);
  const audioRef = useRef(null);
  const meterRef = useRef(null);
  const graceRef = useRef(null);
  const toastRef = useRef(null);
  const strikesRef = useRef(0);
  const violationRef = useRef(null);
  const stoppedRef = useRef(false);
  const onEventRef = useRef(onEvent);
  const onTerminateRef = useRef(onTerminate);

  useEffect(() => {
    onEventRef.current = onEvent;
    onTerminateRef.current = onTerminate;
  }, [onEvent, onTerminate]);

  const cameraRef = useRef(false);
  const micRef = useRef(false);
  const fullscreenRef = useRef(false);
  const clearGrace = useCallback(() => {
    if (graceRef.current) {
      clearInterval(graceRef.current);
      graceRef.current = null;
    }
  }, []);

  const clearViolationIfRecovered = useCallback(() => {
    if (violationRef.current && fullscreenRef.current && cameraRef.current && micRef.current && !document.hidden) {
      clearGrace();
      violationRef.current = null;
      setViolation(null);
    }
  }, [clearGrace]);

  const stopMedia = useCallback(() => {
    stoppedRef.current = true;
    clearGrace();
    if (toastRef.current) {
      clearTimeout(toastRef.current);
      toastRef.current = null;
    }
    if (meterRef.current) {
      clearInterval(meterRef.current);
      meterRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.close?.().catch(() => {});
      audioRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        track.onmute = null;
        track.onunmute = null;
        track.stop();
      });
      streamRef.current = null;
    }
    setStream(null);
    setCameraOn(false);
    setMicOn(false);
    setMicLevel(0);
    setViolation(null);
    violationRef.current = null;
  }, [clearGrace]);

  const terminateWith = useCallback((reason) => {
    if (stoppedRef.current) return;
    stopMedia();
    onTerminateRef.current?.(reason);
  }, [stopMedia]);

  const triggerViolation = useCallback((reason) => {
    if (!enabled || !ready || stoppedRef.current) return;
    if (violationRef.current) return;
    onEventRef.current?.(reason);
    const nextStrikes = strikesRef.current + 1;
    strikesRef.current = nextStrikes;
    setStrikes(nextStrikes);
    if (nextStrikes >= MAX_STRIKES) {
      terminateWith(reason);
      return;
    }
    let secondsLeft = GRACE_SECONDS;
    const next = { reason, message: VIOLATION_MESSAGES[reason] || 'Rule violation detected.', secondsLeft };
    violationRef.current = next;
    setViolation(next);
    clearGrace();
    graceRef.current = setInterval(() => {
      secondsLeft -= 1;
      if (secondsLeft <= 0) {
        clearGrace();
        terminateWith(reason);
        return;
      }
      const updated = { ...violationRef.current, secondsLeft };
      violationRef.current = updated;
      setViolation(updated);
    }, 1000);
  }, [enabled, ready, clearGrace, terminateWith]);

  const startMicMeter = useCallback((mediaStream) => {
    if (meterRef.current) clearInterval(meterRef.current);
    if (audioRef.current) audioRef.current.close?.().catch(() => {});
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(mediaStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      audioRef.current = ctx;
      meterRef.current = setInterval(() => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((sum, v) => sum + v, 0) / data.length;
        setMicLevel(Math.min(100, Math.round(avg * 1.8)));
      }, 180);
    } catch {
      // Skip live level meter when AudioContext is unavailable.
    }
  }, []);

  const attachTracks = useCallback((mediaStream) => {
    const video = mediaStream.getVideoTracks()[0];
    const audio = mediaStream.getAudioTracks()[0];
    const camLive = Boolean(video && video.readyState === 'live' && !video.muted);
    const micLive = Boolean(audio && audio.readyState === 'live' && !audio.muted);
    cameraRef.current = camLive;
    micRef.current = micLive;
    setCameraOn(camLive);
    setMicOn(micLive);
    if (video) {
      video.onended = () => {
        cameraRef.current = false;
        setCameraOn(false);
        triggerViolation('CAMERA_OFF');
      };
      video.onmute = () => {
        cameraRef.current = false;
        setCameraOn(false);
        triggerViolation('CAMERA_OFF');
      };
      video.onunmute = () => {
        cameraRef.current = true;
        setCameraOn(true);
        clearViolationIfRecovered();
      };
    }
    if (audio) {
      audio.onended = () => {
        micRef.current = false;
        setMicOn(false);
        triggerViolation('MIC_MUTED');
      };
      audio.onmute = () => {
        micRef.current = false;
        setMicOn(false);
        triggerViolation('MIC_MUTED');
      };
      audio.onunmute = () => {
        micRef.current = true;
        setMicOn(true);
        clearViolationIfRecovered();
      };
    }
    clearViolationIfRecovered();
  }, [triggerViolation, clearViolationIfRecovered]);

  const requestPermissions = useCallback(async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera and microphone access is not supported in this browser.');
      return false;
    }
    try {
      stoppedRef.current = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => {
          t.onended = null;
          t.onmute = null;
          t.onunmute = null;
          t.stop();
        });
      }
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = mediaStream;
      setStream(mediaStream);
      attachTracks(mediaStream);
      startMicMeter(mediaStream);
      return true;
    } catch {
      setError('Allow camera and microphone permissions to enter a proctored round.');
      setCameraOn(false);
      setMicOn(false);
      return false;
    }
  }, [attachTracks, startMicMeter]);

  // Keep track event handlers synced with latest `ready` state.
  useEffect(() => {
    if (streamRef.current) attachTracks(streamRef.current);
  }, [ready, attachTracks]);

  const startProctoring = useCallback(async () => {
    setError('');
    if (!cameraOn || !micOn) {
      const ok = await requestPermissions();
      if (!ok) return false;
    }
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        setError('Fullscreen mode is required to start a proctored round. Click again and allow fullscreen.');
        return false;
      }
    }
    fullscreenRef.current = Boolean(document.fullscreenElement);
    setFullscreen(fullscreenRef.current);
    setReady(true);
    return true;
  }, [cameraOn, micOn, requestPermissions]);

  const recover = useCallback(async () => {
    setError('');
    if (!cameraRef.current || !micRef.current) await requestPermissions();
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
        fullscreenRef.current = Boolean(document.fullscreenElement);
        setFullscreen(fullscreenRef.current);
      } catch {
        setError('Click again to re-enter fullscreen.');
      }
    }
    clearViolationIfRecovered();
  }, [requestPermissions, clearViolationIfRecovered]);

  // Listen to browser focus, visibility, and fullscreen events while proctoring is active.
  useEffect(() => {
    if (!enabled) return;
    const onFullscreen = () => {
      const active = Boolean(document.fullscreenElement);
      fullscreenRef.current = active;
      setFullscreen(active);
      if (ready && !active) triggerViolation('FULLSCREEN_EXIT');
      else if (active) clearViolationIfRecovered();
    };
    const onVisibility = () => {
      if (!ready) return;
      if (document.hidden) triggerViolation('TAB_SWITCH');
      else clearViolationIfRecovered();
    };
    const onBlur = () => {
      if (!ready || stoppedRef.current || violationRef.current) return;
      onEventRef.current?.('WINDOW_BLUR');
      setToast('Stay on the assessment window. Repeated tab switches or leaving fullscreen count as strikes.');
      if (toastRef.current) clearTimeout(toastRef.current);
      toastRef.current = setTimeout(() => setToast(''), 4000);
    };
    document.addEventListener('fullscreenchange', onFullscreen);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreen);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
    };
  }, [enabled, ready, triggerViolation, clearViolationIfRecovered]);

  // Always release media tracks and timers on unmount.
  useEffect(() => () => stopMedia(), [stopMedia]);

  return {
    ready,
    stream,
    cameraOn,
    micOn,
    fullscreen,
    micLevel,
    error,
    strikes,
    violation,
    toast,
    requestPermissions,
    startProctoring,
    recover,
    stopMedia,
  };
}
