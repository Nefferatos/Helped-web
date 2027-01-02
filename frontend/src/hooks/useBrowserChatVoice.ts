import { useCallback, useEffect, useRef, useState } from "react";

type ChatVoiceOptions = {
  speechEndpoint?: string;
};

const readVoicePreference = (storageKey: string) => {
  try {
    return window.localStorage.getItem(storageKey) !== "false";
  } catch {
    return true;
  }
};

export const useBrowserChatVoice = (storageKey: string, options: ChatVoiceOptions = {}) => {
  const speechEndpoint = options.speechEndpoint;
  const [enabled, setEnabled] = useState(() => readVoicePreference(storageKey));
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState("");
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioObjectUrlRef = useRef<string | null>(null);
  const speechRequestRef = useRef<AbortController | null>(null);
  const speechGenerationRef = useRef(0);

  const stop = useCallback(() => {
    speechGenerationRef.current += 1;
    speechRequestRef.current?.abort();
    speechRequestRef.current = null;
    utteranceRef.current = null;
    const audio = audioRef.current;
    audioRef.current = null;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.src = "";
    }
    if (audioObjectUrlRef.current) {
      URL.revokeObjectURL(audioObjectUrlRef.current);
      audioObjectUrlRef.current = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  const speak = useCallback((text: string, forcePlayback = false) => {
    const speechText = text
      .replace(/^\s*#{1,6}\s*/gm, "")
      .replace(/^\s*[-*•]\s+/gm, "")
      .replace(/^\s*>\s?/gm, "")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/__([^_]+)__/g, "$1")
      .replace(/\*([^*\n]+)\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\s+/g, " ")
      .trim();

    if ((!enabled && !forcePlayback) || !speechText) return false;

    if (speechEndpoint) {
      stop();
      setError("");
      setIsSpeaking(true);
      const generation = speechGenerationRef.current;
      const controller = new AbortController();
      speechRequestRef.current = controller;

      void (async () => {
        let audio: HTMLAudioElement | null = null;
        let audioUrl: string | null = null;
        const releasePlayback = () => {
          if (audio && audioRef.current === audio) {
            audio.onended = null;
            audio.onerror = null;
            audio.pause();
            audio.src = "";
            audioRef.current = null;
          }
          if (audioUrl && audioObjectUrlRef.current === audioUrl) {
            URL.revokeObjectURL(audioUrl);
            audioObjectUrlRef.current = null;
          }
        };

        try {
          const response = await fetch(speechEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: speechText }),
            signal: controller.signal,
          });
          if (!response.ok) {
            const result = await response.json().catch(() => ({})) as { error?: string };
            throw new Error(result.error || `Voice generation failed (${response.status}).`);
          }
          const audioBlob = await response.blob();
          if (!audioBlob.size) throw new Error("The voice service returned empty audio.");
          if (generation !== speechGenerationRef.current) return;

          audioUrl = URL.createObjectURL(audioBlob);
          audioObjectUrlRef.current = audioUrl;
          audio = new Audio(audioUrl);
          audioRef.current = audio;
          audio.onended = () => {
            if (generation !== speechGenerationRef.current || audioRef.current !== audio) return;
            releasePlayback();
            setIsSpeaking(false);
          };
          audio.onerror = () => {
            if (generation !== speechGenerationRef.current || audioRef.current !== audio) return;
            releasePlayback();
            setIsSpeaking(false);
            setError("Fish Audio playback failed. You can still read the chat reply.");
          };
          await audio.play();
        } catch (speechError) {
          if (generation !== speechGenerationRef.current || controller.signal.aborted) return;
          releasePlayback();
          setIsSpeaking(false);
          setError(
            speechError instanceof Error
              ? `Fish Audio voice is unavailable: ${speechError.message}`
              : "Fish Audio voice is unavailable. You can still read the chat reply.",
          );
        } finally {
          if (speechRequestRef.current === controller) speechRequestRef.current = null;
        }
      })();
      return true;
    }

    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
      setError("Voice playback is not supported in this browser. You can still read the chat replies.");
      return false;
    }

    stop();
    setError("");
    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.lang = document.documentElement.lang || navigator.language || "en-SG";
    utterance.rate = 1;
    utterance.onstart = () => {
      if (utteranceRef.current === utterance) setIsSpeaking(true);
    };
    utterance.onend = () => {
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setIsSpeaking(false);
      }
    };
    utterance.onerror = (event) => {
      if (utteranceRef.current !== utterance || event.error === "canceled" || event.error === "interrupted") return;
      utteranceRef.current = null;
      setIsSpeaking(false);
      setError("Voice playback could not start. You can still read the chat reply.");
    };

    utteranceRef.current = utterance;
    try {
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      utteranceRef.current = null;
      setIsSpeaking(false);
      setError("Voice playback could not start. You can still read the chat reply.");
      return false;
    }
  }, [enabled, speechEndpoint, stop]);

  const toggle = useCallback(() => {
    const nextEnabled = !enabled;
    setEnabled(nextEnabled);
    setError("");
    try {
      window.localStorage.setItem(storageKey, String(nextEnabled));
    } catch {
      setError("This browser could not save your voice preference.");
    }
    if (!nextEnabled) stop();
    return nextEnabled;
  }, [enabled, stop, storageKey]);

  useEffect(() => () => {
    speechGenerationRef.current += 1;
    speechRequestRef.current?.abort();
    audioRef.current?.pause();
    audioRef.current = null;
    if (audioObjectUrlRef.current) URL.revokeObjectURL(audioObjectUrlRef.current);
    if (utteranceRef.current && "speechSynthesis" in window) window.speechSynthesis.cancel();
    utteranceRef.current = null;
  }, []);

  return { enabled, isSpeaking, error, speak, stop, toggle };
};
