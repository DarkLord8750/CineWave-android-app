import React from 'react';
import {View} from 'react-native';

const NullComponent = ({children}: {children?: React.ReactNode}) =>
  children ? React.createElement(View, null, children) : null;

export const Host = NullComponent;
export const Switch = NullComponent;
export const LoadingIndicator = NullComponent;
export const Slider = NullComponent;
export const Button = NullComponent;
export const FilledTonalButton = NullComponent;
export const OutlinedButton = NullComponent;
export const TextButton = NullComponent;
export const Text = NullComponent;
export const BasicAlertDialog = NullComponent;
export const RNHostView = NullComponent;
export const TimePickerDialog = NullComponent;
export const ModalBottomSheet = NullComponent;
export const TextField = NullComponent;
export const OutlinedTextField = NullComponent;
export const Box = NullComponent;
export const Column = NullComponent;
export const Row = NullComponent;
export const DropdownMenu = NullComponent;
export const DropdownMenuItem = NullComponent;
export const ExposedDropdownMenuBox = NullComponent;

export const getMaterialColors = () => ({});
export const isDynamicColorAvailable = false;

export const fillMaxWidth = () => ({});
export const padding = () => ({});
export const size = () => ({});
export const clip = () => ({});
export const menuAnchor = () => ({});
export const defaultMinSize = () => ({});
export const Shapes = {
  RoundedCorner: () => ({}),
};

export default {
  Host,
  Switch,
  LoadingIndicator,
  Slider,
  Button,
  getMaterialColors,
  isDynamicColorAvailable,
};
