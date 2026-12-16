import { useCallback, useEffect, useRef, useState } from 'react';
import { playBattleCue } from '@/lib/duel/battleAudioFx';
import type { DuelNarrationResult } from '@/lib/duel/types';

export function useDuelNarrator(narration: DuelNarrationResult | null) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [rate, setRate] = useState<number>(1.05);
  const [pitch, setPitch] = useState<number>(1.0);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [activeTurnIndex, setActiveTurnIndex] = useState<number | null>(null);
  const cancelledRef = useRef<boolean>(false);

  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!isSupported) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (!selectedVoiceURI && list.length > 0) {
        const english = list.find((v) => v.lang.startsWith('en')) ?? list[0];
        setSelectedVoiceURI(english.voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [isSupported, selectedVoiceURI]);

  const stop = useCallback(() => {
    cancelledRef.current = true;
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsPaused(false);
    setActiveTurnIndex(null);
  }, [isSupported]);

  useEffect(() => {
    return () => {
      if (isSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSupported]);

  const speakTurnAt = useCallback(
    (index: number) => {
      if (!narration || index >= narration.turns.length) {
        setIsSpeaking(false);
        setIsPaused(false);
        setActiveTurnIndex(null);
        return;
      }

      const item = narration.turns[index];
      setActiveTurnIndex(index);
      playBattleCue(item.cue, sfxEnabled);

      if (!isSupported) {
        return;
      }

      const utter = new SpeechSynthesisUtterance(item.text);
      const voice = voices.find((v) => v.voiceURI === selectedVoiceURI);
      if (voice) utter.voice = voice;
      utter.rate = rate;
      utter.pitch = pitch;

      utter.onend = () => {
        if (!cancelledRef.current) {
          speakTurnAt(index + 1);
        }
      };
      utter.onerror = () => {
        setIsSpeaking(false);
        setIsPaused(false);
      };

      window.speechSynthesis.speak(utter);
    },
    [isSupported, narration, pitch, rate, selectedVoiceURI, sfxEnabled, voices]
  );

  const play = useCallback(
    (startIndex = 0) => {
      if (!narration || narration.turns.length === 0) return;
      if (isSupported) {
        window.speechSynthesis.cancel();
      }
      cancelledRef.current = false;
      setIsSpeaking(true);
      setIsPaused(false);
      speakTurnAt(startIndex);
    },
    [isSupported, narration, speakTurnAt]
  );

  const pause = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, [isSupported]);

  const resume = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, [isSupported]);

  return {
    isSupported,
    voices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    rate,
    setRate,
    pitch,
    setPitch,
    sfxEnabled,
    setSfxEnabled,
    isSpeaking,
    isPaused,
    activeTurnIndex,
    play,
    pause,
    resume,
    stop,
  };
}
