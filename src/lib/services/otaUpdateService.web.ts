import {Toast} from '../../platform/feedback';
import {getBuildCommitSha} from '../appBuildConfig';
import {showAppDialog} from '../zustand/appDialogStore';

export type VegaOtaMetadata = {
  commitSha?: string;
  shortSha?: string;
  commitUrl?: string;
  runId?: string;
  runUrl?: string;
  releaseTag?: string;
  releaseUrl?: string;
  releaseNotes?: string;
  channel?: string;
  bundleSha256?: string;
};

export function getInstalledOtaMetadata(): VegaOtaMetadata | undefined {
  return undefined;
}

export function formatOtaProvenanceMarkdown(): string {
  return 'OTA updates are disabled in browser development preview.';
}

export function showInstalledOtaDetails(): void {
  const sha = getBuildCommitSha();
  showAppDialog({
    title: 'Web Development Preview',
    message: sha
      ? `Running browser preview (commit ${sha.slice(0, 7)}). OTA bundle updates apply to native mobile/TV builds only.`
      : 'Running browser development preview. OTA bundle updates apply to native mobile/TV builds only.',
    actions: [{label: 'OK'}],
  });
}

export async function checkForOtaUpdate(options?: {
  silent?: boolean;
  showNoUpdateToast?: boolean;
}): Promise<boolean> {
  if (!options?.silent && options?.showNoUpdateToast) {
    Toast.show('OTA checks are disabled in browser dev preview', Toast.SHORT);
  }
  return false;
}
