import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GRACE_SECONDS, useProctoring } from './useProctoring';

function createFakeStream() {
  const videoTrack = { readyState: 'live', muted: false, stop: vi.fn(), onended: null, onmute: null, onunmute: null };
  const audioTrack = { readyState: 'live', muted: false, stop: vi.fn(), onended: null, onmute: null, onunmute: null };
  return {
    videoTrack,
    audioTrack,
    getVideoTracks: () => [videoTrack],
    getAudioTracks: () => [audioTrack],
    getTracks: () => [videoTrack, audioTrack],
  };
}

describe('useProctoring', () => {
  let fakeStream;
  let fullscreenEl;

  beforeEach(() => {
    vi.useFakeTimers();
    fakeStream = createFakeStream();
    fullscreenEl = null;

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue(fakeStream),
      },
    });
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => fullscreenEl,
    });
    document.documentElement.requestFullscreen = vi.fn().mockImplementation(async () => {
      fullscreenEl = document.documentElement;
      document.dispatchEvent(new Event('fullscreenchange'));
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    fullscreenEl = null;
  });

  async function startHook(overrides = {}) {
    const onEvent = vi.fn();
    const onTerminate = vi.fn();
    const hook = renderHook(() => useProctoring({ enabled: true, onEvent, onTerminate, ...overrides }));
    await act(async () => {
      await hook.result.current.startProctoring();
    });
    return { ...hook, onEvent, onTerminate };
  }

  it('starts monitoring once camera, mic, and fullscreen are active', async () => {
    const { result } = await startHook();
    expect(result.current.ready).toBe(true);
    expect(result.current.cameraOn).toBe(true);
    expect(result.current.micOn).toBe(true);
    expect(result.current.fullscreen).toBe(true);
    expect(result.current.strikes).toBe(0);
  });

  it('warns on fullscreen exit and clears the warning when fullscreen returns', async () => {
    const { result, onEvent, onTerminate } = await startHook();

    act(() => {
      fullscreenEl = null;
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    expect(onEvent).toHaveBeenCalledWith('FULLSCREEN_EXIT');
    expect(result.current.strikes).toBe(1);
    expect(result.current.violation?.secondsLeft).toBe(GRACE_SECONDS);

    act(() => {
      fullscreenEl = document.documentElement;
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    expect(result.current.violation).toBeNull();
    expect(result.current.strikes).toBe(1);
    expect(onTerminate).not.toHaveBeenCalled();
  });

  it('terminates and stops media tracks when the grace countdown expires', async () => {
    const { result, onTerminate } = await startHook();

    act(() => {
      fullscreenEl = null;
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    act(() => {
      vi.advanceTimersByTime(GRACE_SECONDS * 1000);
    });

    expect(onTerminate).toHaveBeenCalledWith('FULLSCREEN_EXIT');
    expect(fakeStream.videoTrack.stop).toHaveBeenCalled();
    expect(fakeStream.audioTrack.stop).toHaveBeenCalled();
    expect(result.current.cameraOn).toBe(false);
  });

  it('terminates immediately on the third strike and never counts WINDOW_BLUR as a strike', async () => {
    const { result, onEvent, onTerminate } = await startHook();

    act(() => {
      window.dispatchEvent(new Event('blur'));
    });
    expect(onEvent).toHaveBeenCalledWith('WINDOW_BLUR');
    expect(result.current.strikes).toBe(0);

    for (let strike = 1; strike <= 2; strike++) {
      act(() => {
        fullscreenEl = null;
        document.dispatchEvent(new Event('fullscreenchange'));
      });
      act(() => {
        fullscreenEl = document.documentElement;
        document.dispatchEvent(new Event('fullscreenchange'));
      });
    }
    expect(result.current.strikes).toBe(2);
    expect(onTerminate).not.toHaveBeenCalled();

    act(() => {
      fakeStream.videoTrack.onended?.();
    });
    expect(onTerminate).toHaveBeenCalledWith('CAMERA_OFF');
    expect(fakeStream.audioTrack.stop).toHaveBeenCalled();
  });

  it('shows a helpful error when camera and microphone permission is denied', async () => {
    navigator.mediaDevices.getUserMedia.mockRejectedValueOnce(new Error('Permission denied'));
    const { result } = renderHook(() => useProctoring({ enabled: true, onEvent: vi.fn(), onTerminate: vi.fn() }));

    await act(async () => {
      const ok = await result.current.requestPermissions();
      expect(ok).toBe(false);
    });
    expect(result.current.error).toMatch(/Allow camera and microphone permissions/i);
    expect(result.current.ready).toBe(false);
  });
});
