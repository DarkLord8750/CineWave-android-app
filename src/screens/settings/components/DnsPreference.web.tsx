import React from 'react';
import SettingsRow from '../../../components/ui/SettingsRow';

const DnsPreference = () => (
  <SettingsRow
    title="Managed by Browser"
    description="DNS and proxy settings are controlled by your browser/OS in web development preview."
    icon="shield-lock-outline"
    divider={false}
  />
);

export default DnsPreference;
