import { sileo } from 'sileo';
import { playSound, type SoundName } from '@/components/ui/sound';

type Message = Parameters<typeof sileo.success>[0];

/**
 * The app's messages, each with its sound: a message is how a result is told, so the result's
 * sound belongs to it. Success takes another cue where one fits better (a copied link), or
 * `null` where the press that led to it has already been heard (a delete).
 */
export const notify = {
  success: (message: Message, sound: SoundName | null = 'success') => {
    if (sound) playSound(sound);
    return sileo.success(message);
  },
  error: (message: Message) => {
    playSound('error');
    return sileo.error(message);
  },
  warning: (message: Message) => {
    playSound('warning');
    return sileo.warning(message);
  },
};
