import React, {useCallback, useEffect, useRef, useState} from 'react';
import {View} from 'react-native';
import {SANDBOX_RUNTIME} from '../lib/sandbox/generated/sandboxRuntime.generated';
import {sandboxBridge} from '../lib/sandbox/sandboxBridge';
import {buildSandboxHtml} from '../lib/sandbox/sandboxHtml';

interface SandboxIframeElement {
  contentWindow?: {
    postMessage?: (message: unknown, targetOrigin: string) => void;
  } | null;
}

const getBrowserWindow = (): {
  addEventListener?: (type: string, listener: (e: any) => void) => void;
  removeEventListener?: (type: string, listener: (e: any) => void) => void;
} | undefined => (globalThis as {window?: any}).window;

function buildWebSandboxSrcDoc(): string {
  const baseHtml = buildSandboxHtml(SANDBOX_RUNTIME);
  const bridgeScript = `<script>
window.ReactNativeWebView = {
  postMessage: function(data) {
    try {
      window.parent.postMessage({ __cinewaveSandboxMsg: true, data: String(data) }, '*');
    } catch (e) {}
  }
};
window.addEventListener('message', function(event) {
  if (event && event.data && event.data.type === '__cinewaveSandboxInject' && typeof event.data.script === 'string') {
    try {
      (0, eval)(event.data.script);
    } catch (e) {
      try {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', message: e && e.message ? e.message : String(e) }));
      } catch (err) {}
    }
  }
});
</script>`;
  return baseHtml.replace('</head>', `${bridgeScript}\n</head>`);
}

const SANDBOX_SRCDOC = buildWebSandboxSrcDoc();

const ProviderSandboxHost = () => {
  const iframeRef = useRef<SandboxIframeElement | null>(null);
  const hostIdRef = useRef<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const inject = useCallback((script: string) => {
    try {
      iframeRef.current?.contentWindow?.postMessage?.(
        {type: '__cinewaveSandboxInject', script},
        '*',
      );
    } catch {}
  }, []);

  const remount = useCallback(() => {
    setReloadKey(current => current + 1);
  }, []);

  useEffect(() => {
    const win = getBrowserWindow();
    const onWindowMessage = (event: {data?: {__cinewaveSandboxMsg?: boolean; data?: unknown}}) => {
      if (
        event?.data?.__cinewaveSandboxMsg === true &&
        typeof event.data.data === 'string'
      ) {
        sandboxBridge.handleSandboxMessage(
          event.data.data,
          hostIdRef.current ?? undefined,
        );
      }
    };
    win?.addEventListener?.('message', onWindowMessage);

    const hostId = sandboxBridge.register(inject, remount, 'foreground');
    hostIdRef.current = hostId;
    return () => {
      win?.removeEventListener?.('message', onWindowMessage);
      hostIdRef.current = null;
      sandboxBridge.unregister(hostId);
    };
  }, [inject, remount]);

  return (
    <View
      pointerEvents="none"
      style={{width: 0, height: 0, opacity: 0, position: 'absolute'}}>
      {React.createElement('iframe', {
        key: reloadKey,
        ref: iframeRef,
        title: 'CineWave Provider Sandbox',
        srcDoc: SANDBOX_SRCDOC,
        sandbox: 'allow-scripts',
        style: {width: 0, height: 0, border: 'none'},
      })}
    </View>
  );
};

export default ProviderSandboxHost;
