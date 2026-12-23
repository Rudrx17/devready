import { useEffect, useRef } from 'react';
import { AlertTriangle, Camera, CameraOff, Maximize2, Mic, MicOff, ShieldCheck } from 'lucide-react';
import { GRACE_SECONDS, MAX_STRIKES } from '../hooks/useProctoring';
import { button } from './RoundLayout';

export function WebcamPreview({ stream, className, label = 'Live camera preview' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream || null;
  }, [stream]);
  if (!stream) return null;
  return <video ref={ref} className={className} muted autoPlay playsInline aria-label={label} />;
}

export function ProctoringGate({ proctoring, onExit }) {
  const { stream, cameraOn, micOn, fullscreen, micLevel, error, requestPermissions, startProctoring } = proctoring;
  return <section className="pc-gate" aria-labelledby="proctoring-gate-title">
    <div>
      <h2 id="proctoring-gate-title">Proctored round setup</h2>
      <ul className="pc-rules">
        <li>Keep your <strong>camera and microphone on</strong> for the entire round.</li>
        <li>Stay in <strong>fullscreen mode</strong> and keep this tab active.</li>
        <li>Exiting fullscreen, switching tabs, or disabling camera/mic gives a <strong>{GRACE_SECONDS}-second warning</strong> (max <strong>{MAX_STRIKES} strikes</strong>).</li>
        <li>Reaching {MAX_STRIKES} strikes or letting the warning timer expire automatically ends the round as <strong>Terminated</strong>.</li>
      </ul>
      <div className="pc-privacy">
        <ShieldCheck size={18} />
        <p><strong>Privacy-first check:</strong> Video and audio stay inside your browser. Nothing is recorded or uploaded — only rule-status events are logged.</p>
      </div>
      {error && <p role="alert" className="dr-error" style={{ marginTop: 12 }}>{error}</p>}
      <div className="pc-gate-actions">
        {(!cameraOn || !micOn) && <button type="button" className="dr-secondary" onClick={requestPermissions}>Enable camera &amp; microphone</button>}
        <button type="button" className={button} onClick={startProctoring}>
          <Maximize2 size={16} /> I agree — enter fullscreen &amp; start
        </button>
        <button type="button" className="dr-secondary" onClick={onExit}>Back to rounds</button>
      </div>
    </div>
    <div className="pc-preview-box">
      <div className="pc-video-wrap">
        {stream ? <WebcamPreview stream={stream} className="pc-video" /> : <span>Camera preview will appear here</span>}
      </div>
      <div className="pc-checks">
        <span className={'pc-chip ' + (cameraOn ? 'ok' : '')}>{cameraOn ? <Camera size={14} /> : <CameraOff size={14} />} Camera {cameraOn ? 'ready' : 'off'}</span>
        <span className={'pc-chip ' + (micOn ? 'ok' : '')}>{micOn ? <Mic size={14} /> : <MicOff size={14} />} Mic {micOn ? 'ready' : 'off'}</span>
        <span className={'pc-chip ' + (fullscreen ? 'ok' : '')}><Maximize2 size={14} /> Fullscreen {fullscreen ? 'on' : 'pending'}</span>
      </div>
      <label className="pc-meter">Microphone level
        <progress max={100} value={micLevel} aria-label="Microphone level" />
      </label>
    </div>
  </section>;
}

export function ProctoringBar({ proctoring }) {
  const { stream, cameraOn, micOn, strikes, toast } = proctoring;
  return <>
    <div className="pc-live-bar" aria-label="Proctoring status">
      <div className="pc-corner">
        <WebcamPreview stream={stream} className="pc-mini-video" label="Active webcam self-view" />
        <div className="pc-checks">
          <span className={'pc-chip ' + (cameraOn ? 'ok' : 'warn')}>{cameraOn ? <Camera size={13} /> : <CameraOff size={13} />} Cam {cameraOn ? 'on' : 'off'}</span>
          <span className={'pc-chip ' + (micOn ? 'ok' : 'warn')}>{micOn ? <Mic size={13} /> : <MicOff size={13} />} Mic {micOn ? 'on' : 'muted'}</span>
          <span className={'pc-chip ' + (strikes > 0 ? 'warn' : '')}>Strikes {strikes} / {MAX_STRIKES}</span>
        </div>
      </div>
      <small style={{ color: 'var(--muted)' }}>Proctored mode · browser-only monitoring</small>
    </div>
    {toast && <p className="pc-toast" role="status">{toast}</p>}
  </>;
}

export function ProctoringOverlay({ violation, strikes, onRecover, onEnd }) {
  if (!violation) return null;
  return <div className="pc-overlay" role="alertdialog" aria-modal="true" aria-labelledby="pc-warning-title">
    <div className="pc-modal">
      <AlertTriangle size={34} color="#9e2a1c" style={{ margin: '0 auto' }} />
      <h2 id="pc-warning-title">Proctoring warning ({strikes} / {MAX_STRIKES})</h2>
      <p>{violation.message}</p>
      <div className="pc-countdown" aria-live="assertive">{violation.secondsLeft}s</div>
      <p style={{ fontSize: 13, color: 'var(--muted)' }}>Restore compliance before the timer reaches 0, or this round will end automatically.</p>
      <div className="pc-modal-actions">
        <button type="button" className={button} onClick={onRecover}>Fix &amp; resume round</button>
        <button type="button" className="dr-secondary" onClick={onEnd}>End round now</button>
      </div>
    </div>
  </div>;
}
