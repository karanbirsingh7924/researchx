import React from "react";
import { ArrowUp, Square } from "lucide-react";

const cn = (...classes) => classes.filter(Boolean).join(" ");

const Textarea = React.forwardRef(({ className, ...props }, ref) => (
  <textarea
    className={cn("flex w-full rounded-md border-none bg-transparent px-3 py-2.5 text-base text-gray-100 placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-50 min-h-[44px] resize-none", className)}
    ref={ref} rows={1} {...props}
  />
));
Textarea.displayName = "Textarea";

export const PromptInputBox = React.forwardRef((props, ref) => {
  const { onSend = () => {}, isLoading = false, placeholder = "What would you like to research?", className } = props;
  const [input, setInput] = React.useState("");
  const textareaRef = React.useRef(null);

  React.useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = "auto";
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 240)}px`;
  }, [input]);

  const handleSubmit = () => {
    if (input.trim()) {
      onSend(input);
      setInput("");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
  };

  const hasContent = input.trim() !== "";

  return (
    <div ref={ref} className={cn("rounded-3xl border border-[#1a2e3a] bg-[#0a1520] p-2 shadow-[0_8px_30px_rgba(0,0,0,0.4)] transition-all duration-300", isLoading && "border-cyan-500/50 shadow-[0_0_20px_rgba(0,255,247,0.08)]", className)}>
      <Textarea ref={textareaRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} disabled={isLoading} placeholder={placeholder} className="text-base" style={{ fontFamily: "'Outfit', sans-serif" }} />

      <div className="flex items-center justify-end p-0 pt-2">
        <button
          className={cn("h-8 w-8 rounded-full inline-flex items-center justify-center transition-all duration-200",
            hasContent ? "bg-cyan-400 hover:bg-cyan-300 text-[#020a0f]" : "bg-transparent text-[#4a6670]"
          )}
          onClick={handleSubmit}
          disabled={isLoading || !hasContent}
        >
          {isLoading ? <Square className="h-4 w-4 fill-current animate-pulse" /> : <ArrowUp className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
});
PromptInputBox.displayName = "PromptInputBox";
