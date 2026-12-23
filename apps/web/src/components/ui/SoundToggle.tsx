import { useState } from 'react';
import { isSoundOn, playSound, setSoundOn } from '@/lib/sounds';
import { IconButton } from './IconButton';

export function SoundToggle() {
  const [isOn, setIsOn] = useState(isSoundOn);

  return (
    <IconButton
      icon={isOn ? 'sound' : 'muted'}
      label={isOn ? 'Couper les sons' : 'Activer les sons'}
      onClick={() => {
        setSoundOn(!isOn);
        setIsOn(!isOn);
        // Sans effet si les sons viennent d'être coupés.
        playSound('right');
      }}
    />
  );
}
