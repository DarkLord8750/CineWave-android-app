let activeToastTimer: ReturnType<typeof setTimeout> | undefined;

function showWebToast(message: string, durationMs: number): void {
  const doc = (globalThis as {document?: any}).document;
  if (!doc) {
    return;
  }
  const id = '__cinewave_web_toast__';
  let el = doc.getElementById(id);
  if (!el) {
    el = doc.createElement('div');
    el.id = id;
    Object.assign(el.style, {
      position: 'fixed',
      bottom: '92px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: 'rgba(13, 20, 36, 0.92)',
      color: '#F8FAFC',
      border: '1px solid rgba(255, 255, 255, 0.16)',
      backdropFilter: 'blur(14px)',
      borderRadius: '999px',
      padding: '10px 18px',
      fontSize: '13px',
      fontWeight: '600',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
      zIndex: '99999',
      pointerEvents: 'none',
      transition: 'opacity 180ms ease',
    });
    doc.body.appendChild(el);
  }
  el.textContent = message;
  el.style.opacity = '1';
  if (activeToastTimer) {
    clearTimeout(activeToastTimer);
  }
  activeToastTimer = setTimeout(() => {
    if (el) {
      el.style.opacity = '0';
    }
  }, durationMs);
}

export const Toast = {
  SHORT: 0,
  LONG: 1,
  show(message: string, duration = 0) {
    console.info('[CineWave]', message);
    showWebToast(message, duration === 1 ? 3500 : 2000);
  },
};
