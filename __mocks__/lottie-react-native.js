const React = require('react');
const {View} = require('react-native');

const LottieView = React.forwardRef((props, ref) => {
  React.useImperativeHandle(ref, () => ({
    play: jest.fn(),
    reset: jest.fn(),
    pause: jest.fn(),
    resume: jest.fn(),
  }));
  return React.createElement(View, {
    ...props,
    testID: props.testID || 'lottie-view-mock',
  });
});

LottieView.displayName = 'LottieView';

module.exports = LottieView;
module.exports.default = LottieView;
