'use client';

/** Speaks educational text with the browser's own voice, only when asked. */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Icon } from './icons';

const supported = () => 'speechSynthesis' in window;
const never = () => () => {};

export function ReadAloud({ text }: { text: string }) {
  const can = useSyncExternalStore(never, supported, () => false);
  const [state, setState] = useState<'idle' | 'speaking' | 'paused'>('idle');

  // Moving to another moment, or leaving, stops the voice.
  useEffect(
    () => () => {
      if (supported()) window.speechSynthesis.cancel();
    },
    [text],
  );

  if (!can) return null;
  const speak = () => {
    const voice = window.speechSynthesis;
    voice.cancel();
    const line = new SpeechSynthesisUtterance(text);
    // A voice on the device keeps the text on the device.
    line.voice = voice.getVoices().find((v) => v.localService && v.lang.startsWith('en')) ?? null;
    line.lang = 'en';
    line.rate = 0.95;
    line.onend = line.onerror = () => setState('idle');
    voice.speak(line);
    setState('speaking');
  };
  return (
    <div className="flex gap-1.5" role="group" aria-label="Read aloud">
      {state === 'idle' ? (
        <button className="chip" onClick={speak}>
          <Icon name="speaker" /> Read aloud
        </button>
      ) : (
        <>
          <button
            className="chip"
            onClick={() => {
              if (state === 'paused') window.speechSynthesis.resume();
              else window.speechSynthesis.pause();
              setState(state === 'paused' ? 'speaking' : 'paused');
            }}
          >
            <Icon name={state === 'paused' ? 'play' : 'pause'} /> {state === 'paused' ? 'Resume' : 'Pause'}
          </button>
          <button
            className="chip"
            onClick={() => {
              window.speechSynthesis.cancel();
              setState('idle');
            }}
          >
            <Icon name="stop" /> Stop
          </button>
        </>
      )}
    </div>
  );
}
