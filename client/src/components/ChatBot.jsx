import { useState } from "react";
import { MessageCircle, X, Send, Bot, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { sendGridsevaChat, createGridsevaTicket } from "@/lib/api";

const suggestions = [
  "Reset password",
  "VPN help",
  "Network issues",
  "Software installation",
];

export const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "Hi! I'm your AI assistant. How can I help you today?",
      sender: "bot",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => `chat-${Date.now()}`);
  const gridsevaFE = (import.meta.env && import.meta.env.VITE_GRIDSEVA_FE_URL) || "http://localhost:3002";

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMessage = { id: Date.now(), text: input, sender: "user" };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);
    try {
      const bot = await sendGridsevaChat(userMessage.text, sessionId);
      const botMessage = { id: Date.now() + 1, text: bot.content, sender: "bot", suggestions: bot.suggestions || [], kbArticles: bot.kbArticles || [] };
      setMessages((prev) => [...prev, botMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    const lower = suggestion.toLowerCase();
    if (lower.includes("create ticket")) {
      const lastUser = [...messages].reverse().find((m) => m.sender === "user");
      const desc = lastUser?.text || "general issue";
      (async () => {
        const res = await createGridsevaTicket("Chatbot Request", desc, "user-1");
        const msg = res.success
          ? `✅ Ticket created: ${res.ticketId}. I've routed it to the right team.`
          : `❌ Couldn't create ticket right now. Please try again later.`;
        setMessages((prev) => [...prev, { id: Date.now(), text: msg, sender: "bot" }]);
        if (res.success) window.dispatchEvent(new CustomEvent("tickets-updated"));
      })();
      return;
    }
    if (lower.includes("apply solution")) {
      const lastBot = [...messages].reverse().find((m) => m.sender === "bot");
      const msg = lastBot?.text?.includes("•")
        ? "Please follow the listed steps above. If it still doesn't work, choose 'Create Ticket'."
        : "I'll share steps once available. If you need, choose 'Create Ticket'.";
      setMessages((prev) => [...prev, { id: Date.now(), text: msg, sender: "bot" }]);
      return;
    }
    setInput(suggestion);
  };

  return (
    <>
      {/* Chat Widget Button */}
      <Button
        onClick={() => window.open(((import.meta.env && import.meta.env.VITE_GRIDSEVA_FE_URL) || "http://localhost:3002"), "_blank")}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg hover:shadow-xl transition-all z-50"
        size="icon"
      >
        <MessageCircle className="w-6 h-6" />
      </Button>

      {/* Chat Window */}
      {isOpen && (
        <Card className="fixed bottom-24 right-6 w-96 h-[500px] flex flex-col shadow-2xl z-50 animate-slide-up">
          {/* Header */}
          <div className="bg-primary text-primary-foreground p-4 rounded-t-lg flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-foreground/20 rounded-full flex items-center justify-center">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold">AI Assistant</h3>
              <p className="text-xs text-primary-foreground/80">Always here to help</p>
            </div>
          </div>

          <div className="flex-1">
            <iframe src={gridsevaFE} className="w-full h-full border-0" />
          </div>

          <div className="p-4 border-t border-border"></div>
        </Card>
      )}
    </>
  );
};
