const firebaseStub = () => ({
  logEvent: async () => undefined,
  setAnalyticsCollectionEnabled: async () => undefined,
  setCrashlyticsCollectionEnabled: async () => undefined,
  setConsent: async () => undefined,
  recordError: () => undefined,
  log: () => undefined,
});

export default firebaseStub;
