import { Icon } from './Icons';
import { speak } from '../audio/speech';
import { audio } from '../audio/AudioEngine';

/** Small round button that reads text aloud – for children who are still learning to read. */
export function SpeakButton({ text, className = '' }: { text: string; className?: string }) {
  return (
    <button
      type="button"
      aria-label="Read aloud"
      title="Read aloud"
      onClick={(e) => {
        e.stopPropagation();
        audio.play('tap');
        speak(text, true);
      }}
      className={`press grid size-11 shrink-0 place-items-center rounded-full bg-sky/20 text-sky ${className}`}
    >
      <Icon.Speaker size={22} />
    </button>
  );
}
