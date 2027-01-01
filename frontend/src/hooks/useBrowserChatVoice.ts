import { useCallback, useEffect, useRef, useState } from "react";

const readVoicePreference = (storageKey: string) => {
  try {
    return window.localStorage.getItem(storageKey) !== "false";
  } catch {
    return true;
  }
};

export const useBrowserChatVoice = (storageKey: string) => {
  const [enabled, setEnabled] = useState(() => readVoicePreference(storageKey));
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState("");
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = useCallback(() => {
    utteranceRef.current = null;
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
  }, [enabled, stop]);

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
    if (utteranceRef.current && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      utteranceRef.current = null;
    }
  }, []);

  return { enabled, isSpeaking, error, speak, stop, toggle };
};
