import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MaidReferralChatbot from "@/components/MaidReferralChatbot";
import { useBrowserChatVoice } from "@/hooks/useBrowserChatVoice";

const VOICE_KEY = "test:chat-voice";
const originalScrollTo = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollTo");

describe("browser chat voice", () => {
  const speechSynthesis = { speak: vi.fn(), cancel: vi.fn() };

  beforeEach(() => {
    window.localStorage.clear();
    speechSynthesis.speak.mockClear();
    speechSynthesis.cancel.mockClear();
    Object.defineProperty(HTMLElement.prototype, "scrollTo", { configurable: true, value: vi.fn() });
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
    if (originalScrollTo) Object.defineProperty(HTMLElement.prototype, "scrollTo", originalScrollTo);
    else Reflect.deleteProperty(HTMLElement.prototype, "scrollTo");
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

  it("uses the configured Fish Audio endpoint instead of browser speech", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      blob: vi.fn().mockResolvedValue(new Blob(["audio"], { type: "audio/mpeg" })),
    });
    const play = vi.fn().mockResolvedValue(undefined);
    const createObjectURL = vi.fn().mockReturnValue("blob:fish-audio");
    const revokeObjectURL = vi.fn();
    class MockAudio {
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      src: string;
      pause = vi.fn();
      play = play;

      constructor(src: string) {
        this.src = src;
      }
    }

    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("Audio", MockAudio);
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });

    const { result } = renderHook(() => useBrowserChatVoice(VOICE_KEY, {
      speechEndpoint: "/api/ai/receptionist/speak",
    }));

    await act(async () => {
      expect(result.current.speak("**Hello**\n- welcome to chat.")).toBe(true);
      await waitFor(() => expect(play).toHaveBeenCalledOnce());
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/ai/receptionist/speak",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ text: "Hello welcome to chat." }),
      }),
    );
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(speechSynthesis.speak).not.toHaveBeenCalled();
  });

  it("does not switch to browser speech when Fish Audio fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: vi.fn().mockResolvedValue({ error: "Fish Audio is unavailable." }),
    }));
    const { result } = renderHook(() => useBrowserChatVoice(VOICE_KEY, {
      speechEndpoint: "/api/ai/receptionist/speak",
    }));

    act(() => {
      result.current.speak("A text reply.");
    });
    await waitFor(() => expect(result.current.error).toContain("Fish Audio is unavailable."));

    expect(speechSynthesis.speak).not.toHaveBeenCalled();
  });

  it("uses Fish Audio for the FDW applicant chatbot", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: vi.fn().mockResolvedValue({ error: "Fish Audio is unavailable." }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<MaidReferralChatbot />);
    fireEvent.click(screen.getByRole("button", { name: "Open applicant assistant" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
      "/api/ai/receptionist/speak",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ text: "Hi! I can answer questions about the FDW application and documents. You can also use the button below to refer a friend." }),
      }),
    ));
    expect(speechSynthesis.speak).not.toHaveBeenCalled();
  });
});
