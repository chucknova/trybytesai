import { SpeakerHighIcon, SpeakerSlashIcon } from '@phosphor-icons/react';
import { useSyncExternalStore } from 'react';
import { isMuted, setMuted, subscribeToMuted } from '../sound/player';
import { IconButton } from './IconButton';

export function MuteButton() {
  const muted = useSyncExternalStore(subscribeToMuted, isMuted);
  return (
    <IconButton
      icon={muted ? SpeakerSlashIcon : SpeakerHighIcon}
      label={muted ? 'Turn sound on' : 'Turn sound off'}
      onTap={() => setMuted(!muted)}
    />
  );
}
