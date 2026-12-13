import React, {forwardRef, useImperativeHandle, useRef} from 'react';
import {View, type StyleProp, type ViewStyle} from 'react-native';

export type WebViewMessageEvent = {
  nativeEvent: {
    data: string;
    url?: string;
  };
};

interface WebIframeElement {
  contentWindow?: {
    history?: {back?: () => void; forward?: () => void};
    location?: {reload?: () => void};
    postMessage?: (msg: unknown, targetOrigin: string) => void;
  } | null;
}

export interface WebViewProps {
  source?: {uri?: string; html?: string; baseUrl?: string};
  style?: StyleProp<ViewStyle>;
  onMessage?: (event: WebViewMessageEvent) => void;
  onNavigationStateChange?: (state: {
    url: string;
    canGoBack: boolean;
    canGoForward: boolean;
    loading: boolean;
    title: string;
  }) => void;
  onLoadEnd?: () => void;
  [key: string]: any;
}

export const WebView = forwardRef<any, WebViewProps>(
  ({source, style, onNavigationStateChange, onLoadEnd}, ref) => {
    const iframeRef = useRef<WebIframeElement | null>(null);

    useImperativeHandle(ref, () => ({
      goBack: () => {
        try {
          iframeRef.current?.contentWindow?.history?.back?.();
        } catch {}
      },
      goForward: () => {
        try {
          iframeRef.current?.contentWindow?.history?.forward?.();
        } catch {}
      },
      reload: () => {
        try {
          iframeRef.current?.contentWindow?.location?.reload?.();
        } catch {}
      },
      injectJavaScript: (script: string) => {
        try {
          iframeRef.current?.contentWindow?.postMessage?.(
            {type: 'inject', script},
            '*',
          );
        } catch {}
      },
    }));

    return (
      <View style={[{flex: 1, overflow: 'hidden'}, style]}>
        {React.createElement('iframe', {
          ref: iframeRef,
          src: source?.uri,
          srcDoc: source?.html,
          sandbox: 'allow-scripts allow-forms allow-popups',
          style: {
            border: 'none',
            width: '100%',
            height: '100%',
          },
          onLoad: () => {
            onLoadEnd?.();
            onNavigationStateChange?.({
              url: source?.uri || source?.baseUrl || 'about:blank',
              canGoBack: false,
              canGoForward: false,
              loading: false,
              title: '',
            });
          },
        })}
      </View>
    );
  },
);

export default WebView;
