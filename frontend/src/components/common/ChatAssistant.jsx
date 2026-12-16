import { useEffect, useRef, useState } from 'react';
import {
  MessageCircleHeart,
  X,
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Loader2,
  Sparkles,
  PhoneCall,
} from 'lucide-react';
import api from '../../services/api';

const INITIAL_SUGGESTIONS = [
  'View all services',
  'Check available slots',
  'Joint pain help',
  'Payment & COD options',
];

const ChatAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Hello! I am your ElderWell Care Assistant. Type or tap the microphone to speak — turn on Hands-Free mode for continuous voice conversation.',
    },
  ]);
  const [suggestions, setSuggestions] = useState(INITIAL_SUGGESTIONS);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(false);

  const endRef = useRef(null);
  const recognitionRef = useRef(null);
  const messagesRef = useRef(messages);
  const loadingRef = useRef(loading);
  const handsFreeRef = useRef(handsFree);
  const voiceEnabledRef = useRef(voiceEnabled);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  useEffect(() => {
    handsFreeRef.current = handsFree;
  }, [handsFree]);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) setSpeechSupported(true);

    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const stopListening = () => {
    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    setIsListening(false);
  };

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition || loadingRef.current) return;

    stopListening();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    let finalTranscript = '';

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += chunk + ' ';
        } else {
          interim += chunk;
        }
      }
      setInput((finalTranscript + interim).trim());
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
      const spoken = finalTranscript.trim();
      if (spoken) {
        sendMessage(spoken);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const speakText = (text) => {
    if (!voiceEnabledRef.current || !('speechSynthesis' in window)) {
      if (handsFreeRef.current) {
        setTimeout(() => startListening(), 400);
      }
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = String(text).replace(/[•*#]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 0.95;
    utterance.pitch = 1;

    utterance.onend = () => {
      if (handsFreeRef.current) {
        setTimeout(() => startListening(), 350);
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (textToSend) => {
    const cleaned = String(textToSend ?? input).trim();
    if (!cleaned || loadingRef.current) return;

    const userMsg = { sender: 'user', text: cleaned };
    const updatedHistory = [...messagesRef.current, userMsg];
    setMessages(updatedHistory);
    setInput('');
    setLoading(true);
    loadingRef.current = true;

    try {
      const { data } = await api.post('/chat', {
        message: cleaned,
        history: updatedHistory.slice(-6),
      });
      const replyText =
        data.reply || 'I am here to help with ElderWell services and appointments.';
      setMessages((prev) => [...prev, { sender: 'bot', text: replyText }]);
      if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
        setSuggestions(data.suggestions);
      }
      loadingRef.current = false;
      setLoading(false);
      speakText(replyText);
    } catch (err) {
      const errText =
        err.response?.data?.message ||
        'I had trouble connecting right now. Please try again in a moment.';
      setMessages((prev) => [...prev, { sender: 'bot', text: errText }]);
      loadingRef.current = false;
      setLoading(false);
    }
  };

  const toggleHandsFree = () => {
    const next = !handsFree;
    setHandsFree(next);
    handsFreeRef.current = next;
    if (next) {
      setVoiceEnabled(true);
      voiceEnabledRef.current = true;
      startListening();
    } else {
      stopListening();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {isOpen && (
        <div className="mb-3 w-[calc(100vw-2.5rem)] sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[78vh] animate-scale-in">
          {/* Header */}
          <div className="bg-primary px-4 py-3.5 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-white/20 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="text-base font-bold leading-tight">ElderWell Assistant</p>
                <p className="text-xs text-emerald-100">
                  {handsFree ? 'Hands-Free Voice Active' : 'Text & Voice Support'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleHandsFree}
                  title="Hands-Free Voice Conversation"
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1 transition ${
                    handsFree
                      ? 'bg-white text-primary'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  {handsFree ? 'Stop Call' : 'Hands-Free'}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const next = !voiceEnabled;
                  setVoiceEnabled(next);
                  if (!next && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                  }
                }}
                title={voiceEnabled ? 'Mute voice replies' : 'Enable voice replies'}
                aria-label="Toggle voice output"
                className="rounded-lg p-2 hover:bg-white/15 transition"
              >
                {voiceEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setHandsFree(false);
                  stopListening();
                  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                }}
                aria-label="Close chat"
                className="rounded-lg p-2 hover:bg-white/15 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-surface">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm sm:text-base whitespace-pre-line leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-primary text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-ink rounded-bl-sm shadow-sm'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-white border border-slate-200 px-4 py-3 text-sm text-ink-muted flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  Thinking...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Suggestion Chips */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => sendMessage(s)}
                className="shrink-0 rounded-full border border-emerald-200 bg-primary-light px-3 py-1 text-xs font-semibold text-primary hover:bg-emerald-100 transition"
              >
                {s}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            {speechSupported && (
              <button
                type="button"
                onClick={() => (isListening ? stopListening() : startListening())}
                title={isListening ? 'Stop listening' : 'Speak your question'}
                aria-label="Voice input"
                className={`rounded-xl p-2.5 transition shrink-0 ${
                  isListening
                    ? 'bg-red-600 text-white animate-pulse'
                    : 'bg-slate-100 text-ink hover:bg-slate-200'
                }`}
              >
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
            )}

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isListening ? 'Listening... speak clearly' : 'Ask about services, slots...'}
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-primary focus:outline-none"
            />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="rounded-xl bg-primary p-2.5 text-white hover:bg-primary-hover transition disabled:opacity-50 shrink-0"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Open ElderWell Care Assistant"
        className="ml-auto flex items-center gap-2.5 rounded-full bg-primary px-5 py-3.5 text-white font-semibold shadow-lg hover:bg-primary-hover hover:scale-105 active:scale-95 transition-all"
      >
        {isOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <>
            <MessageCircleHeart className="w-6 h-6" />
            <span className="hidden sm:inline text-base">Care Assistant</span>
          </>
        )}
      </button>
    </div>
  );
};

export default ChatAssistant;