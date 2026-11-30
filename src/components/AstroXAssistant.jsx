import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./AstroXAssistant.css";

function AstroXAssistant() {
  const location = useLocation();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState("hinglish");
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [input, setInput] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [lastAnswer, setLastAnswer] = useState("");

  const [messages, setMessages] = useState([
    {
      id: 1,
      role: "assistant",
      text: "Hey! I'm AstroX. Speak naturally. I can open website pages, explain them when you ask, and answer your space questions."
    }
  ]);

  const recognitionRef = useRef(null);
  const requestRef = useRef(0);
  const messageIdRef = useRef(1);
  const messagesEndRef = useRef(null);
  const busyRef = useRef(false);

  const addMessage = useCallback((role, text) => {
    messageIdRef.current += 1;
    setMessages((previous) => [
      ...previous,
      { id: messageIdRef.current, role, text }
    ]);
  }, []);

  const getCurrentPage = useCallback(() => {
    const path = location.pathname.toLowerCase();
    if (path === "/explore-space") return "explore-space";
    if (path === "/earth") return "earth";
    return "home";
  }, [location.pathname]);

  const getSpeechLanguage = useCallback(() => {
    return language === "en" ? "en-IN" : "hi-IN";
  }, [language]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });
  }, [messages]);

  const stopSpeaking = useCallback(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsPaused(false);
  }, []);

  const speak = useCallback((text) => {
    if (!text || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = getSpeechLanguage();
    utterance.rate = 0.95;
    utterance.pitch = 1;

    setLastAnswer(text);

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    window.speechSynthesis.speak(utterance);
  }, [getSpeechLanguage]);

  const replyAndSpeak = useCallback((message) => {
    addMessage("assistant", message);
    speak(message);
  }, [addMessage, speak]);

  const pauseSpeaking = () => {
    if (window.speechSynthesis?.speaking) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  const resumeSpeaking = () => {
    if (window.speechSynthesis?.paused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    }
  };

  const repeatAnswer = () => {
    if (lastAnswer) speak(lastAnswer);
  };

  const normalizeCommand = (text) => {
    return String(text || "")
      .toLowerCase()
      .replace(/[\u2018\u2019']/g, "")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  };

  // Detect a page only when the user is actually asking AstroX to open/navigate.
  // This prevents "Tell me about Earth" from accidentally changing the page.
  const getNavigationRequest = (text) => {
    const q = normalizeCommand(text);

    const navigationIntent =
      /\b(open|go to|goto|navigate|take me|show me|switch to|visit|launch)\b/.test(q) ||
      /\b(kholo|khol do|le chalo|dikhao|jao)\b/.test(q);

    if (!navigationIntent) return null;

    let destination = null;

    if (/\b(explore space|explorer space|explore scape|explorer scape|space explorer|space exploration)\b/.test(q)) {
      destination = {
        name: "explore-space",
        path: "/explore-space",
        label: "Explore Space"
      };
    } else if (/\b(earth page|planet earth|earth)\b/.test(q)) {
      destination = {
        name: "earth",
        path: "/earth",
        label: "Earth"
      };
    } else if (/\b(home page|homepage|home|main page|landing page)\b/.test(q)) {
      destination = {
        name: "home",
        path: "/",
        label: "Home"
      };
    }

    if (!destination) return null;

    const explainIntent =
      /\b(explain|describe|tell me about|what is|how does|show and explain)\b/.test(q) ||
      /\b(samjhao|samjha do|batao|explain karo)\b/.test(q);

    return { ...destination, explain: explainIntent };
  };

  // Called only if the user explicitly says "open ... and explain".
  const explainPageAfterOpening = async (destination, originalQuestion) => {
    const requestId = ++requestRef.current;
    busyRef.current = true;
    setIsThinking(true);

    try {
      const response = await fetch("http://localhost:5000/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question:
            `The user has opened the ${destination.label} page of AstroX. ` +
            `Explain this page using the actual AstroX website context. ` +
            `Describe its purpose, visible features and what the user can explore. ` +
            `Do not claim features that are not present. Original request: ${originalQuestion}`,
          language,
          currentPage: destination.name
        })
      });

      if (!response.ok) {
        throw new Error(`Backend returned HTTP ${response.status}`);
      }

      const data = await response.json();
      if (requestId !== requestRef.current) return;

      const explanation =
        data.answer || data.response || data.reply || data.message;

      if (!explanation) {
        throw new Error(data.error || "The backend returned an empty explanation.");
      }

      addMessage("assistant", explanation);
      speak(explanation);
    } catch (error) {
      console.error("AstroX page explanation error:", error);

      if (requestId !== requestRef.current) return;

      const message =
        "The page is open, but I couldn't get its explanation right now. Please check the AstroX backend.";
      addMessage("assistant", message);
      speak(message);
    } finally {
      if (requestId === requestRef.current) {
        busyRef.current = false;
        setIsThinking(false);
      }
    }
  };

  // Direct website actions: no Gemini request for simple OPEN commands.
  const handleLocalCommand = (text) => {
    const q = normalizeCommand(text);
    const navigation = getNavigationRequest(text);

    if (navigation) {
      if (location.pathname !== navigation.path) {
        navigate(navigation.path);
      }

      const openingMessage = `Okay, I'm opening ${navigation.label} for you.`;
      addMessage("assistant", openingMessage);
      speak(openingMessage);

      // Only call Gemini when the user explicitly asks for an explanation.
      if (navigation.explain) {
        explainPageAfterOpening(navigation, text);
      }

      return true;
    }

    // Go back
    if (
      /^(go back|back|previous page|go to previous page|return back)$/.test(q) ||
      /\b(pichhe jao|peeche jao|wapas jao)\b/.test(q)
    ) {
      navigate(-1);
      replyAndSpeak("Going back to the previous page.");
      return true;
    }

    // Stop speaking
    if (
      /^(stop|stop speaking|stop talking|quiet|be quiet)$/.test(q) ||
      /\b(chup ho jao|bolna band karo|bolna band)\b/.test(q)
    ) {
      stopSpeaking();
      addMessage("assistant", "Okay, I've stopped speaking.");
      return true;
    }

    // Pause
    if (
      /^(pause|wait|hold on|pause speaking)$/.test(q) ||
      q.includes("thoda ruko")
    ) {
      pauseSpeaking();
      addMessage("assistant", "Okay, paused. Say continue when you're ready.");
      return true;
    }

    // Resume
    if (
      /^(resume|continue|go ahead|continue speaking)$/.test(q) ||
      q.includes("aage batao")
    ) {
      resumeSpeaking();
      return true;
    }

    // Repeat
    if (
      /^(repeat|repeat that|say again|repeat answer)$/.test(q) ||
      q.includes("dobara bolo")
    ) {
      repeatAnswer();
      return true;
    }

    // Scroll down
    if (
      /\b(scroll down|go down|move down|scroll to bottom)\b/.test(q) ||
      q.includes("neeche jao")
    ) {
      window.scrollBy({
        top: window.innerHeight * 0.75,
        behavior: "smooth"
      });
      replyAndSpeak("Scrolling down for you.");
      return true;
    }

    // Scroll up
    if (
      /\b(scroll up|go up|move up|scroll to top)\b/.test(q) ||
      q.includes("upar jao")
    ) {
      window.scrollBy({
        top: -window.innerHeight * 0.75,
        behavior: "smooth"
      });
      replyAndSpeak("Scrolling up for you.");
      return true;
    }

    // Zoom in
    if (/\b(zoom in|zoom closer)\b/.test(q)) {
      window.dispatchEvent(
        new CustomEvent("astrox:command", {
          detail: { action: "zoom", direction: "in" }
        })
      );
      replyAndSpeak("Zooming in.");
      return true;
    }

    // Zoom out
    if (/\b(zoom out|zoom away)\b/.test(q)) {
      window.dispatchEvent(
        new CustomEvent("astrox:command", {
          detail: { action: "zoom", direction: "out" }
        })
      );
      replyAndSpeak("Zooming out.");
      return true;
    }

    return false;
  };

  // Gemini handles normal astronomy questions and general conversation.
  const askAstroX = async (question) => {
    const cleanQuestion = String(question || "").trim();
    if (!cleanQuestion || busyRef.current) return;

    addMessage("user", cleanQuestion);
    setInput("");
    setLiveTranscript("");

    if (handleLocalCommand(cleanQuestion)) return;

    const requestId = ++requestRef.current;
    busyRef.current = true;
    setIsThinking(true);
    stopSpeaking();

    try {
      const response = await fetch("http://localhost:5000/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: cleanQuestion,
          language,
          currentPage: getCurrentPage()
        })
      });

      if (!response.ok) {
        throw new Error(`Backend returned HTTP ${response.status}`);
      }

      const agent = await response.json();
      if (requestId !== requestRef.current) return;

      const reply =
        agent.answer || agent.response || agent.reply || agent.message;

      if (!reply) {
        throw new Error(agent.error || "The backend returned an empty answer.");
      }

      const destinations = {
        home: "/",
        "explore-space": "/explore-space",
        earth: "/earth"
      };

      if (
        ["navigate", "navigate_explain", "focus_planet"].includes(agent.action)
      ) {
        const destination =
          agent.destination ||
          (agent.action === "focus_planet" ? "explore-space" : "");

        const path = destinations[destination];

        if (path) {
          if (location.pathname !== path) {
            navigate(path, {
              state: {
                agentAction: {
                  ...agent,
                  language,
                  originalQuestion: cleanQuestion
                }
              }
            });
          }
        }
      }

      if (agent.action === "scroll") {
        window.scrollBy({
          top:
            agent.scrollDirection === "up"
              ? -window.innerHeight * 0.75
              : window.innerHeight * 0.75,
          behavior: "smooth"
        });
      }

      addMessage("assistant", reply);
      if (agent.speak !== false) speak(reply);
    } catch (error) {
      console.error("AstroX AI error:", error);

      if (requestId !== requestRef.current) return;

      const errorMessage =
        "I couldn't get an AI response right now. Please check that the AstroX backend is running on port 5000 and that the Gemini API is configured.";

      addMessage("assistant", errorMessage);
      speak(errorMessage);
    } finally {
      if (requestId === requestRef.current) {
        busyRef.current = false;
        setIsThinking(false);
      }
    }
  };

  // Browser speech recognition
  const startListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      addMessage(
        "assistant",
        "Voice recognition is not supported in this browser. Please use Chrome or Edge."
      );
      return;
    }

    stopSpeaking();
    setLiveTranscript("");

    const recognition = new SpeechRecognition();
    recognition.lang = getSpeechLanguage();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += transcript;
        } else {
          interimText += transcript;
        }
      }

      setLiveTranscript(finalText || interimText);

      if (finalText.trim()) {
        askAstroX(finalText.trim());
      }
    };

    recognition.onerror = (event) => {
      console.error("Microphone error:", event.error);
      setIsListening(false);

      if (event.error === "not-allowed") {
        addMessage(
          "assistant",
          "Please allow microphone access in your browser settings."
        );
      } else if (event.error === "no-speech") {
        setLiveTranscript("I didn't hear anything. Please try again.");
      }
    };

    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (error) {
      console.error("Microphone start error:", error);
      setIsListening(false);
    }
  };

  const submitMessage = (event) => {
    event.preventDefault();
    askAstroX(input);
  };

  const handleSuggestion = (question) => {
    askAstroX(question);
  };

  const closeAssistant = () => {
    if (isListening) recognitionRef.current?.stop();
    requestRef.current += 1;
    busyRef.current = false;
    setIsThinking(false);
    stopSpeaking();
    setIsOpen(false);
  };

  useEffect(() => {
    return () => {
      requestRef.current += 1;

      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        try {
          recognitionRef.current.stop();
        } catch (error) {
          console.warn("Recognition cleanup:", error);
        }
      }

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const orbState = isListening
    ? "listening"
    : isThinking
    ? "thinking"
    : isSpeaking
    ? "speaking"
    : "";

  const statusText = isListening
    ? "Listening to your command..."
    : isThinking
    ? "Preparing your answer..."
    : isPaused
    ? "Voice paused"
    : isSpeaking
    ? "AstroX is speaking..."
    : "Ready to explore with you";

  return (
    <div className="astrox-global-assistant">
      {!isOpen && (
        <button
          className={`astrox-floating-orb ${orbState}`}
          onClick={() => setIsOpen(true)}
          aria-label="Open AstroX assistant"
          title="Talk to AstroX"
        >
          <span className="astrox-orb-glow" />
          <span className="astrox-orb-core">✦</span>
          <span className="astrox-orb-ring" />
          <span className="astrox-launch-label">AstroX</span>
        </button>
      )}

      {isOpen && (
        <section className="astrox-assistant-panel">
          <header className="astrox-panel-header">
            <div className="astrox-brand">
              <div className="astrox-brand-symbol">✦</div>
              <div>
                <h2>AstroX</h2>
                <span>YOUR AI SPACE COMPANION</span>
              </div>
            </div>

            <div className="astrox-header-actions">
              <span className="astrox-agent-status">
                <i />
                AI ACTIVE
              </span>

              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                aria-label="Choose language"
              >
                <option value="en">English</option>
                <option value="hinglish">Hinglish</option>
                <option value="hi">Hindi</option>
              </select>

              <button
                className="astrox-close"
                onClick={closeAssistant}
                aria-label="Close AstroX"
              >
                ×
              </button>
            </div>
          </header>

          <div className="astrox-panel-content">
            <div className="astrox-voice-intro">
              <span className="astrox-kicker">VOICE-FIRST AI AGENT</span>
              <h3>
                Your universe.
                <span> Your commands.</span>
              </h3>
              <p>
                Talk to AstroX to explore planets, understand space and
                control your journey.
              </p>
            </div>

            <div className={`astrox-orb-stage ${orbState}`}>
              <div className="astrox-orbit astrox-orbit-one" />
              <div className="astrox-orbit astrox-orbit-two" />
              <div className="astrox-orb-halo" />

              <button
                className={`astrox-main-orb ${orbState}`}
                onClick={startListening}
                disabled={isThinking}
                aria-label={isListening ? "Stop listening" : "Talk to AstroX"}
              >
                <span className="astrox-orb-inner-glow" />
                <span className="astrox-orb-star">✦</span>
                <span className="astrox-orb-wave wave-one" />
                <span className="astrox-orb-wave wave-two" />
              </button>
            </div>

            <div className="astrox-status-line">
              <span className={orbState ? "active" : ""} />
              {statusText}
            </div>

            <div className="astrox-transcript">
              <span>{isListening ? "HEARING YOU" : "VOICE INPUT"}</span>
              <p>
                {liveTranscript ||
                  (isListening
                    ? "I'm listening. Speak naturally..."
                    : "Tap the orb and say what you want to explore.")}
              </p>
            </div>

            <button
              className={`astrox-talk-button ${isListening ? "active" : ""}`}
              onClick={startListening}
              disabled={isThinking}
            >
              <span>{isListening ? "■" : "🎙"}</span>
              {isListening ? "STOP LISTENING" : "TALK TO ASTROX"}
            </button>

            <div className="astrox-voice-controls">
              <button onClick={repeatAnswer} disabled={!lastAnswer}>
                ↻ Repeat
              </button>
              <button onClick={pauseSpeaking} disabled={!isSpeaking}>
                Ⅱ Pause
              </button>
              <button onClick={resumeSpeaking} disabled={!isPaused}>
                ▶ Resume
              </button>
              <button
                onClick={stopSpeaking}
                disabled={!isSpeaking && !isPaused}
              >
                ■ Stop
              </button>
            </div>

            <div className="astrox-chat-section">
              <div className="astrox-chat-heading">
                <div>
                  <span className="astrox-kicker">CONVERSATION</span>
                  <h4>Talk with AstroX</h4>
                </div>
                <span className="astrox-chat-count">
                  {messages.length} messages
                </span>
              </div>

              <div className="astrox-chat-messages">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`astrox-message ${message.role}`}
                  >
                    <span className="astrox-message-avatar">
                      {message.role === "user" ? "YOU" : "✦"}
                    </span>

                    <div className="astrox-message-bubble">
                      <span>
                        {message.role === "user" ? "You" : "AstroX"}
                      </span>
                      <p>{message.text}</p>
                    </div>
                  </div>
                ))}

                {isThinking && (
                  <div className="astrox-message assistant">
                    <span className="astrox-message-avatar">✦</span>
                    <div className="astrox-message-bubble astrox-thinking">
                      <span>AstroX</span>
                      <p>
                        Thinking<span>.</span><span>.</span><span>.</span>
                      </p>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              <div className="astrox-suggestions">
                <span>TRY ASKING</span>
                <div className="astrox-suggestion-list">
                  {[
                    "Open Home Page",
                    "Open Explore Space",
                    "Open Explore Space and explain it",
                    "Take me to Earth",
                    "Explain the Solar System",
                    "Tell me about Mars"
                  ].map((command) => (
                    <button
                      key={command}
                      onClick={() => handleSuggestion(command)}
                      disabled={isThinking}
                    >
                      {command}
                    </button>
                  ))}
                </div>
              </div>

              <form className="astrox-text-input" onSubmit={submitMessage}>
                <input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Type a message or ask anything..."
                  disabled={isThinking}
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isThinking}
                  aria-label="Send message"
                >
                  ➤
                </button>
              </form>
            </div>
          </div>

          <footer className="astrox-panel-footer">
            <span>✦ ASTROX AI</span>
            <span>VOICE • ACTION • DISCOVERY</span>
          </footer>
        </section>
      )}
    </div>
  );
}

export default AstroXAssistant;
