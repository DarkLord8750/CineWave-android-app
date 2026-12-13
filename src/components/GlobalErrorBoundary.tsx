import React from 'react';
import {
  View,
  Button,
  Text,
  ScrollView,
  Dimensions,
  Clipboard,
} from 'react-native';
import useThemeStore from '../lib/zustand/themeStore';
import TVTouchable from './tv/TVTouchable';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Application from 'expo-application';
import * as Updates from 'expo-updates';
import {getEmbeddedAppExtra} from '../lib/appBuildConfig';
import {showAppDialog} from '../lib/zustand/appDialogStore';
import {getCrashlytics, isFirebaseNativeReady} from '../lib/utils/firebaseSafe';
import {hideBootSplash} from '../lib/utils/bootSplash';
import BrandLogo from './ui/BrandLogo';

interface GlobalErrorBoundaryProps {
  children: React.ReactNode;
  startup?: boolean;
}

interface GlobalErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
  showDetails: boolean;
}

export default class GlobalErrorBoundary extends React.Component<
  GlobalErrorBoundaryProps,
  GlobalErrorBoundaryState
> {
  constructor(props: GlobalErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    };
  }

  static getDerivedStateFromError(
    error: Error,
  ): Partial<GlobalErrorBoundaryState> {
    return {
      hasError: true,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    error = this.state.error ?? error;
    console.error(' Global Error Boundary caught an error:', error);
    console.error('Error Info:', errorInfo);

    this.setState({
      errorInfo,
    });

    hideBootSplash().catch(() => {});

    // Log error details for debugging
    this.logErrorDetails(error, errorInfo);

    // Report to Crashlytics
    try {
      const hasFirebase =
        Boolean(getEmbeddedAppExtra().hasFirebase) &&
        isFirebaseNativeReady();
      if (hasFirebase) {
        const crashlytics = getCrashlytics();
        crashlytics &&
          crashlytics().setAttributes({
            app_version: String(Application.nativeApplicationVersion || ''),
            build_version: String(Application.nativeBuildVersion || ''),
          });
        crashlytics && crashlytics().recordError(error);
      }
    } catch {}
  }

  logErrorDetails = (error: Error, errorInfo: React.ErrorInfo) => {
    const errorDetails = {
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      appVersion: Application.nativeApplicationVersion,
      buildVersion: Application.nativeBuildVersion,
    };

    console.log('📝 Error Details:', JSON.stringify(errorDetails, null, 2));
  };

  handleRestart = async () => {
    try {
      // Try to reload the app using Expo Updates
      if (Updates.isEnabled) {
        await Updates.reloadAsync();
      } else {
        // Fallback: reset the error boundary state
        this.resetError();
      }
    } catch (reloadError) {
      console.error('Failed to reload app:', reloadError);
      this.resetError();
    }
  };

  resetError = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    });
  };

  showErrorReport = () => {
    const {error, errorInfo} = this.state;
    if (!error) {
      return;
    }

    const errorReport = `
App Version: ${Application.nativeApplicationVersion}
Build: ${Application.nativeBuildVersion}
Time: ${new Date().toLocaleString()}

Error: ${error.message}

Stack Trace:
${error.stack}

Component Stack:
${errorInfo?.componentStack || 'Not available'}
    `;

    showAppDialog({
      title: 'Error Report',
      message:
        'Error details have been logged to console. You can copy this information for support.',
      variant: 'error',
      actions: [
        {
          label: 'Copy report',
          onPress: () => Clipboard.setString(errorReport),
        },
        {label: 'OK', variant: 'primary'},
      ],
    });
  };

  toggleDetails = () => {
    this.setState(prevState => ({
      showDetails: !prevState.showDetails,
    }));
  };

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.startup) {
        // The app's theme, navigation and dialog host may have failed to mount.
        return (
          <View style={{flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#121212'}}>
            <Text style={{color: 'white', fontSize: 20, marginBottom: 16}}>
              CineWave couldn’t open this time.
            </Text>
            <Button title="Try again" onPress={this.resetError} />
          </View>
        );
      }
      return (
        <ErrorFallbackUI
          error={this.state.error}
          errorInfo={this.state.errorInfo}
          showDetails={this.state.showDetails}
          onRestart={this.handleRestart}
          onReset={this.resetError}
          onToggleDetails={this.toggleDetails}
          onShowReport={this.showErrorReport}
        />
      );
    }

    return this.props.children;
  }
}

interface ErrorFallbackUIProps {
  error: Error;
  errorInfo: React.ErrorInfo | null;
  showDetails: boolean;
  onRestart: () => void;
  onReset: () => void;
  onToggleDetails: () => void;
  onShowReport: () => void;
}

const ErrorFallbackUI: React.FC<ErrorFallbackUIProps> = ({
  error,
  errorInfo,
  showDetails,
  onRestart,
  onReset,
  onToggleDetails,
  onShowReport,
}) => {
  const {primary} = useThemeStore();
  const {width} = Dimensions.get('window');
  const isTablet = width > 768;

  const accent =
    primary && primary.toUpperCase() !== '#FFFFFF' ? primary : '#FFFFFF';
  const primaryTextColor = accent.toUpperCase() === '#FFFFFF' ? '#000000' : '#FFFFFF';

  return (
    <View style={{flex: 1, backgroundColor: '#000000'}}>
      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={{
          padding: isTablet ? 32 : 20,
          minHeight: '100%',
          justifyContent: 'center',
          alignSelf: 'center',
          maxWidth: 560,
          width: '100%',
        }}>
        <View className="items-center mb-7">
          <View
            style={{
              width: 76,
              height: 76,
              borderRadius: 24,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
              backgroundColor: 'rgba(255, 55, 95, 0.14)',
              borderWidth: 1,
              borderColor: 'rgba(255, 55, 95, 0.28)',
            }}>
            <Ionicons name="warning" size={38} color="#FF453A" />
          </View>

          <Text
            style={{
              color: '#F5F5F7',
              fontSize: 24,
              fontWeight: '700',
              letterSpacing: -0.4,
              textAlign: 'center',
              marginBottom: 8,
            }}>
            Something went wrong
          </Text>

          <Text
            style={{
              color: '#98989F',
              fontSize: 15,
              textAlign: 'center',
              lineHeight: 22,
            }}>
            CineWave encountered an unexpected issue on this screen.
          </Text>
        </View>

        <View
          style={{
            backgroundColor: '#111113',
            borderColor: 'rgba(255, 255, 255, 0.10)',
            borderWidth: 1,
            borderRadius: 18,
            padding: 16,
            marginBottom: 18,
          }}>
          <Text style={{color: '#FF6961', fontSize: 13, fontWeight: '600', marginBottom: 6}}>
            Error Details
          </Text>
          <Text style={{color: '#F5F5F7', fontSize: 14, lineHeight: 20}}>
            {error.message || 'Unknown error occurred'}
          </Text>
        </View>

        {showDetails && (
          <View
            style={{
              backgroundColor: '#111113',
              borderColor: 'rgba(255, 255, 255, 0.10)',
              borderWidth: 1,
              borderRadius: 18,
              padding: 16,
              marginBottom: 18,
            }}>
            <Text style={{color: '#F5F5F7', fontSize: 13, fontWeight: '600', marginBottom: 6}}>
              Technical Details
            </Text>
            <ScrollView className="max-h-36">
              <Text style={{color: '#98989F', fontSize: 11, fontFamily: 'monospace'}}>
                {error.stack}
              </Text>
              {errorInfo?.componentStack && (
                <Text style={{color: '#6E6E73', fontSize: 11, fontFamily: 'monospace', marginTop: 8}}>
                  Component Stack:{'\n'}
                  {errorInfo.componentStack}
                </Text>
              )}
            </ScrollView>
          </View>
        )}

        <View style={{gap: 12}}>
          <TVTouchable
            hasTVPreferredFocus
            onPress={onRestart}
            style={{
              backgroundColor: accent,
              borderRadius: 999,
              paddingVertical: 15,
              paddingHorizontal: 24,
              alignItems: 'center',
            }}
            activeOpacity={0.85}>
            <View className="flex-row items-center">
              <Ionicons name="refresh" size={20} color={primaryTextColor} />
              <Text style={{color: primaryTextColor, fontWeight: '700', fontSize: 16, marginLeft: 8}}>
                Restart CineWave
              </Text>
            </View>
          </TVTouchable>

          <TVTouchable
            onPress={onReset}
            style={{
              backgroundColor: '#1C1C1E',
              borderColor: 'rgba(255, 255, 255, 0.14)',
              borderWidth: 1,
              borderRadius: 999,
              paddingVertical: 15,
              paddingHorizontal: 24,
              alignItems: 'center',
            }}
            activeOpacity={0.85}>
            <View className="flex-row items-center">
              <Ionicons name="arrow-back" size={20} color="#F5F5F7" />
              <Text style={{color: '#F5F5F7', fontWeight: '600', fontSize: 16, marginLeft: 8}}>
                Try Again
              </Text>
            </View>
          </TVTouchable>

          <View className="flex-row" style={{gap: 10}}>
            <TVTouchable
              onPress={onToggleDetails}
              style={{
                flex: 1,
                backgroundColor: '#141416',
                borderColor: 'rgba(255, 255, 255, 0.10)',
                borderWidth: 1,
                borderRadius: 999,
                paddingVertical: 12,
                paddingHorizontal: 16,
                alignItems: 'center',
              }}
              activeOpacity={0.8}>
              <View className="flex-row items-center">
                <Ionicons
                  name={showDetails ? 'eye-off' : 'eye'}
                  size={16}
                  color="#98989F"
                />
                <Text style={{color: '#98989F', fontSize: 13, fontWeight: '600', marginLeft: 8}}>
                  {showDetails ? 'Hide' : 'Show'} Details
                </Text>
              </View>
            </TVTouchable>

            <TVTouchable
              onPress={onShowReport}
              style={{
                flex: 1,
                backgroundColor: '#141416',
                borderColor: 'rgba(255, 255, 255, 0.10)',
                borderWidth: 1,
                borderRadius: 999,
                paddingVertical: 12,
                paddingHorizontal: 16,
                alignItems: 'center',
              }}
              activeOpacity={0.8}>
              <View className="flex-row items-center">
                <Ionicons name="copy-outline" size={16} color="#98989F" />
                <Text style={{color: '#98989F', fontSize: 13, fontWeight: '600', marginLeft: 8}}>
                  Copy Report
                </Text>
              </View>
            </TVTouchable>
          </View>
        </View>

        <View
          style={{
            alignItems: 'center',
            marginTop: 28,
            paddingTop: 18,
            borderTopWidth: 1,
            borderTopColor: 'rgba(255,255,255,0.08)',
            gap: 10,
          }}>
          <BrandLogo variant="horizontal" height={20} tone="dark" />
          <Text style={{color: '#8E8E93', fontSize: 12, textAlign: 'center'}}>
            CineWave {Application.nativeApplicationVersion} ({Application.nativeBuildVersion})
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};
