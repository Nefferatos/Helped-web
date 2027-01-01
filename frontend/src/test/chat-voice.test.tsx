import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useBrowserChatVoice } from "@/hooks/useBrowserChatVoice";

const VOICE_KEY = "test:chat-voice";

describe("browser chat voice", () => {
  const speechSynthesis = { speak: vi.fn(), cancel: vi.fn() };

  beforeEach(() => {
    window.localStorage.clear();
    speechSynthesis.speak.mockClear();
    speechSynthesis.cancel.mockClear();
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: speechSynthesis });
    vi.stubGlobal("SpeechSynthesisUtterance", class {
      lang = "";
      rate = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((event: { error: string }) => void) | null = null;
      constructor(readonly text: string) {}
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    delete (window as Window & { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
  });

  it("speaks cleaned assistant replies and cancels speech when muted", () => {
    const { result } = renderHook(() => useBrowserChatVoice(VOICE_KEY));

    act(() => {
      expect(result.current.speak("**Hello**\n- Welcome to chat.")).toBe(true);
    });
    expect(speechSynthesis.speak).toHaveBeenCalledTimes(1);
    expect(speechSynthesis.speak.mock.calls[0][0].text).toBe("Hello Welcome to chat.");

    act(() => {
      expect(result.current.toggle()).toBe(false);
    });
    expect(window.localStorage.getItem(VOICE_KEY)).toBe("false");
    expect(speechSynthesis.cancel).toHaveBeenCalled();
    expect(result.current.speak("This should stay silent.")).toBe(false);
  });
});
