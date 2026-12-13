const win = (globalThis as {window?: any}).window;

export const RTCPeerConnection =
  win && 'RTCPeerConnection' in win
    ? win.RTCPeerConnection
    : class WebRTCPeerConnectionStub {};

export const RTCSessionDescription =
  win && 'RTCSessionDescription' in win
    ? win.RTCSessionDescription
    : class WebRTCSessionDescriptionStub {};

export const RTCIceCandidate =
  win && 'RTCIceCandidate' in win
    ? win.RTCIceCandidate
    : class WebRTCIceCandidateStub {};

export default {
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
};
