import React, { useState, useEffect, useRef } from 'react';
import { Download, FileText, BookOpen, Sparkles, ExternalLink, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { PromptInputBox } from './ui/ai-prompt-box';
import AgentPlan from './ui/agent-plan';

/* ───── Floating Particles ───── */
const Particle = ({ delay, duration, size, x, color }) => (
  <motion.div
    className="absolute rounded-full pointer-events-none"
    style={{ width: size, height: size, left: `${x}%`, bottom: -20, background: color, filter: 'blur(1px)' }}
    animate={{ y: [0, -window.innerHeight - 100], rotate: [0, 720], opacity: [0, 1, 1, 0] }}
    transition={{ duration, delay, repeat: Infinity, ease: "linear" }}
  />
);

const ParticleField = () => {
  const particles = React.useMemo(() =>
    Array.from({ length: 30 }, (_, i) => ({
      id: i, delay: Math.random() * 10, duration: 12 + Math.random() * 15,
      size: 2 + Math.random() * 4, x: Math.random() * 100,
      color: ['rgba(0,255,247,0.4)', 'rgba(16,255,160,0.35)', 'rgba(0,150,255,0.3)', 'rgba(0,255,200,0.25)'][Math.floor(Math.random() * 4)]
    })), []);
  return <div className="fixed inset-0 overflow-hidden pointer-events-none">{particles.map(p => <Particle key={p.id} {...p} />)}</div>;
};

/* ───── Background ───── */
const Background = () => (
  <div className="fixed inset-0 overflow-hidden" style={{ background: 'radial-gradient(ellipse at 50% 0%, #091520 0%, #020a0f 60%, #000305 100%)' }}>
    <div className="grid-pattern absolute inset-0 opacity-50" />
    <div className="glow-orb absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-cyan-500/15" />
    <div className="glow-orb absolute top-1/3 -right-20 w-[500px] h-[500px] rounded-full bg-emerald-500/10" style={{ animationDelay: '3s' }} />
    <div className="glow-orb absolute -bottom-20 left-1/3 w-[400px] h-[400px] rounded-full bg-blue-500/8" style={{ animationDelay: '6s' }} />
    {/* Data stream lines */}
    {Array.from({ length: 8 }).map((_, i) => (
      <motion.div key={`stream-${i}`} className="absolute w-px h-32"
        style={{ left: `${10 + i * 12}%`, top: '-10%', background: `linear-gradient(180deg, transparent, rgba(0,255,247,${0.03 + Math.random() * 0.04}), transparent)` }}
        animate={{ y: ['-10vh', '110vh'] }}
        transition={{ duration: 8 + Math.random() * 12, delay: Math.random() * 6, repeat: Infinity, ease: "linear" }}
      />
    ))}
    {/* Stars — now cold blue/cyan tint */}
    {Array.from({ length: 60 }).map((_, i) => (
      <div key={i} className="absolute rounded-full" style={{
        width: Math.random() > 0.8 ? 2 : 1, height: Math.random() > 0.8 ? 2 : 1,
        top: `${Math.random() * 100}%`, left: `${Math.random() * 100}%`,
        background: Math.random() > 0.5 ? '#00fff7' : '#7dd3fc',
        opacity: 0.08 + Math.random() * 0.2, animation: `twinkle ${3 + Math.random() * 5}s ease-in-out infinite`, animationDelay: `${Math.random() * 5}s`
      }} />
    ))}
  </div>
);

/* ───── Typewriter Effect ───── */
const Typewriter = ({ text, className }) => {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);
  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => { if (i <= text.length) { setDisplayed(text.slice(0, i)); i++; } else { setDone(true); clearInterval(timer); } }, 80);
    return () => clearInterval(timer);
  }, [text]);
  return <span className={className}>{displayed}<span className={`${done ? 'opacity-0' : 'animate-pulse'}`} style={{ color: '#00fff7' }}>|</span></span>;
};

/* ───── Animated Counter ───── */
const Counter = ({ value }) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0; const step = Math.ceil(value / 20);
    const timer = setInterval(() => { start += step; if (start >= value) { setCount(value); clearInterval(timer); } else setCount(start); }, 30);
    return () => clearInterval(timer);
  }, [value]);
  return <span>{count}</span>;
};

/* ───── Research Task Helpers ───── */
const createResearchTasks = () => [
  { id: "1", title: "Initialize Research Pipeline", status: "pending", subtasks: [
    { id: "1.1", title: "Validate search query", description: "Checking parameters", status: "pending" },
    { id: "1.2", title: "Connect to research APIs", description: "Establishing connections", status: "pending" },
  ]},
  { id: "2", title: "Fetch Research Papers", status: "pending", subtasks: [
    { id: "2.1", title: "Search Google Scholar", description: "Querying for papers", status: "pending", tools: ["scholarly"] },
    { id: "2.2", title: "Extract metadata", description: "Collecting titles, authors, abstracts", status: "pending", tools: ["parser"] },
    { id: "2.3", title: "Save to CSV", description: "Structuring results", status: "pending", tools: ["pandas"] },
  ]},
  { id: "3", title: "AI Analysis & Synopsis", status: "pending", subtasks: [
    { id: "3.1", title: "Select relevant papers", description: "Ranking papers", status: "pending" },
    { id: "3.2", title: "Generate title & introduction", description: "Academic writing", status: "pending", tools: ["llama-3.3"] },
    { id: "3.3", title: "Write literature review", description: "Synthesizing findings", status: "pending", tools: ["llama-3.3"] },
    { id: "3.4", title: "Generate methodology & outcomes", description: "Creating sections", status: "pending", tools: ["llama-3.3"] },
  ]},
  { id: "4", title: "Compile Results", status: "pending", subtasks: [
    { id: "4.1", title: "Generate Word document", description: "Creating DOCX", status: "pending", tools: ["python-docx"] },
    { id: "4.2", title: "Finalize results", description: "Preparing display", status: "pending" },
  ]},
];

const updateTasks = (tasks, taskId, subtaskId, newStatus) =>
  tasks.map(task => {
    if (task.id === taskId) {
      if (subtaskId) {
        const subs = task.subtasks.map(st => st.id === subtaskId ? { ...st, status: newStatus } : st);
        return { ...task, subtasks: subs, status: subs.every(s => s.status === "completed") ? "completed" : subs.some(s => s.status === "in-progress") ? "in-progress" : task.status };
      }
      return { ...task, status: newStatus, subtasks: newStatus === "completed" ? task.subtasks.map(st => ({ ...st, status: "completed" })) : task.subtasks };
    }
    return task;
  });

/* ───── Paper Card ───── */
const PaperCard = ({ paper, index }) => (
  <motion.div
    className="card-glow group p-5 rounded-2xl bg-white/[0.03] backdrop-blur-sm border border-cyan-500/[0.08] hover:bg-cyan-500/[0.04] transition-all duration-500 cursor-pointer"
    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06, type: "spring", stiffness: 300, damping: 30 }}
    whileHover={{ y: -2, transition: { duration: 0.2 } }}
  >
    <h3 className="text-sm text-gray-100 mb-2 group-hover:text-cyan-300 transition-colors leading-snug" style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 600 }}>{paper.Title}</h3>
    <p className="text-xs text-gray-500 line-clamp-3 leading-relaxed mb-3">{paper.Abstract}</p>
    <div className="flex items-center justify-between">
      <span className="text-[10px] text-gray-600 truncate max-w-[70%]">{paper.Authors}</span>
      <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">{paper.Year}</span>
    </div>
    {paper.URL && paper.URL !== 'N/A' && (
      <a href={paper.URL} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center gap-1 text-[10px] text-emerald-400 hover:text-emerald-300 transition-colors">
        <ExternalLink className="w-3 h-3" /> View Paper
      </a>
    )}
  </motion.div>
);

/* ───── Synopsis Section ───── */
const SynopsisBlock = ({ label, content, index }) => (
  <motion.div
    className="mb-5 relative pl-4 border-l-2 border-cyan-500/20 hover:border-cyan-400/50 transition-colors duration-300"
    initial={{ opacity: 0, x: 10 }}
    whileInView={{ opacity: 1, x: 0 }}
    viewport={{ once: true }}
    transition={{ delay: index * 0.05 }}
  >
    <div className="flex items-center gap-2 mb-2">
      <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-500 border border-cyan-500/15 font-mono tabular-nums" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
        {String(index + 1).padStart(2, '0')}
      </span>
      <h3 className="text-xs uppercase tracking-[0.15em] text-cyan-300" style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }}>{label}</h3>
    </div>
    <p className="text-[13px] text-gray-400 leading-[1.7] whitespace-pre-line">{content}</p>
  </motion.div>
);

/* ═══════════════════════════════════════ MAIN ═══════════════════════════════════════ */
const ResearchX = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [papers, setPapers] = useState([]);
  const [synopsis, setSynopsis] = useState(null);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [researchTasks, setResearchTasks] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const resultsRef = useRef(null);

  const scrollToResults = () => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const handleSearch = async (message) => {
    const query = message.trim();
    if (!query) return;
    setSearchQuery(query);
    setIsLoading(true);
    setError(null); setPapers([]); setSynopsis(null); setShowResults(false);
    let tasks = createResearchTasks();
    setResearchTasks(tasks);

    try {
      // Step 1
      tasks = updateTasks(tasks, "1", null, "in-progress");
      tasks = updateTasks(tasks, "1", "1.1", "in-progress"); setResearchTasks([...tasks]);
      await new Promise(r => setTimeout(r, 400));
      tasks = updateTasks(tasks, "1", "1.1", "completed");
      tasks = updateTasks(tasks, "1", "1.2", "in-progress"); setResearchTasks([...tasks]);
      await new Promise(r => setTimeout(r, 300));
      tasks = updateTasks(tasks, "1", "1.2", "completed");
      tasks = updateTasks(tasks, "1", null, "completed"); setResearchTasks([...tasks]);

      // Step 2
      tasks = updateTasks(tasks, "2", null, "in-progress");
      tasks = updateTasks(tasks, "2", "2.1", "in-progress"); setResearchTasks([...tasks]);
      const fetchRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/fetch-papers/`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, max_results: 10 }),
      });
      tasks = updateTasks(tasks, "2", "2.1", "completed");
      tasks = updateTasks(tasks, "2", "2.2", "in-progress"); setResearchTasks([...tasks]);
      if (!fetchRes.ok) throw new Error((await fetchRes.json().catch(() => ({}))).detail || 'Failed to fetch papers');
      const fetchData = await fetchRes.json();
      if (!fetchData.papers?.length) throw new Error('No papers found');
      tasks = updateTasks(tasks, "2", "2.2", "completed");
      tasks = updateTasks(tasks, "2", "2.3", "in-progress"); setResearchTasks([...tasks]);
      setPapers(fetchData.papers);
      await new Promise(r => setTimeout(r, 300));
      tasks = updateTasks(tasks, "2", "2.3", "completed");
      tasks = updateTasks(tasks, "2", null, "completed"); setResearchTasks([...tasks]);

      // Step 3
      tasks = updateTasks(tasks, "3", null, "in-progress");
      tasks = updateTasks(tasks, "3", "3.1", "in-progress"); setResearchTasks([...tasks]);
      const analyzeRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/analyze-papers/`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, max_results: 10 }),
      });
      tasks = updateTasks(tasks, "3", "3.1", "completed");
      tasks = updateTasks(tasks, "3", "3.2", "in-progress"); setResearchTasks([...tasks]);
      if (!analyzeRes.ok) throw new Error((await analyzeRes.json().catch(() => ({}))).detail || 'Analysis failed');
      const analyzeData = await analyzeRes.json();
      tasks = updateTasks(tasks, "3", "3.2", "completed");
      tasks = updateTasks(tasks, "3", "3.3", "in-progress"); setResearchTasks([...tasks]);
      await new Promise(r => setTimeout(r, 200));
      tasks = updateTasks(tasks, "3", "3.3", "completed");
      tasks = updateTasks(tasks, "3", "3.4", "in-progress"); setResearchTasks([...tasks]);
      await new Promise(r => setTimeout(r, 200));
      tasks = updateTasks(tasks, "3", "3.4", "completed");
      tasks = updateTasks(tasks, "3", null, "completed"); setResearchTasks([...tasks]);
      if (analyzeData.synopsis) setSynopsis(analyzeData.synopsis);

      // Step 4
      tasks = updateTasks(tasks, "4", null, "in-progress");
      tasks = updateTasks(tasks, "4", "4.1", "in-progress"); setResearchTasks([...tasks]);
      await new Promise(r => setTimeout(r, 400));
      tasks = updateTasks(tasks, "4", "4.1", "completed");
      tasks = updateTasks(tasks, "4", "4.2", "in-progress"); setResearchTasks([...tasks]);
      await new Promise(r => setTimeout(r, 300));
      tasks = updateTasks(tasks, "4", null, "completed"); setResearchTasks([...tasks]);

      setShowResults(true);
      setTimeout(scrollToResults, 500);
    } catch (err) {
      setError(err.message);
      setResearchTasks(prev => prev.map(t => ({ ...t, status: t.status === "in-progress" ? "failed" : t.status, subtasks: t.subtasks.map(st => ({ ...st, status: st.status === "in-progress" ? "failed" : st.status })) })));
    } finally { setIsLoading(false); }
  };

  const handleDownload = async (type) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/download/${encodeURIComponent(type)}/${encodeURIComponent(searchQuery)}`);
      if (!res.ok) throw new Error(`Failed to download ${type}`);
      const data = await res.json();
      window.location.href = `${import.meta.env.VITE_BACKEND_URL}/${data.path}`;
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="relative min-h-screen text-white overflow-x-hidden" style={{ fontFamily: "'Outfit', sans-serif" }}>
      <Background />
      <ParticleField />

      {/* ─── HERO ─── */}
      <div className="relative min-h-screen flex flex-col items-center justify-center px-4">
        {/* Badge */}
        <motion.div className="mb-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-cyan-500/20 bg-cyan-500/5 backdrop-blur-sm">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" style={{ boxShadow: '0 0 8px rgba(16,255,160,0.6)' }} />
            <span className="text-xs text-cyan-300 tracking-wide" style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 500 }}>AI-Powered Research Engine</span>
          </div>
        </motion.div>

        {/* Title */}
        <motion.h1 className="text-center mb-4" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, type: "spring", stiffness: 100 }}>
          <span className="block text-7xl md:text-8xl font-black bg-gradient-to-r from-cyan-400 via-emerald-400 via-teal-300 to-sky-400 bg-clip-text text-transparent animate-gradient tracking-tight" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            ResearchX
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p className="text-center text-gray-400 text-lg md:text-xl font-light mb-12 max-w-xl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
          <Typewriter text="Discover, analyze, and synthesize research papers with AI" />
        </motion.p>

        {/* Search */}
        <motion.div className="w-full max-w-2xl breathe-glow rounded-3xl" initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 1, type: "spring", stiffness: 200, damping: 20 }}>
          <PromptInputBox onSend={handleSearch} isLoading={isLoading} placeholder="Search for any research topic..." />
        </motion.div>

        {/* Stats */}
        <motion.div className="flex gap-8 mt-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }}>
          {[{ label: "Papers Indexed", val: "10M+" }, { label: "AI Models", val: "LLaMA 3.3" }, { label: "Synopsis Gen", val: "< 60s" }].map((s, i) => (
            <div key={i} className="text-center">
              <div className="text-sm font-semibold text-white/80" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{s.val}</div>
              <div className="text-[10px] text-gray-500 uppercase tracking-widest">{s.label}</div>
            </div>
          ))}
        </motion.div>

        {/* Scroll indicator */}
        {showResults && (
          <motion.div className="absolute bottom-8 animate-bounce cursor-pointer" onClick={scrollToResults} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <ChevronDown className="w-6 h-6 text-cyan-400/50" />
          </motion.div>
        )}
      </div>

      {/* ─── ERROR ─── */}
      <AnimatePresence>
        {error && (
          <motion.div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-2xl bg-red-500/10 backdrop-blur-xl border border-red-500/20"
            initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <span className="text-sm text-red-400">{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── AGENT PLAN ─── */}
      <AnimatePresence>
        {researchTasks.length > 0 && (isLoading || researchTasks.some(t => t.status !== "pending")) && (
          <motion.div className="relative z-10 max-w-2xl mx-auto px-4 -mt-8 mb-16" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <AgentPlan tasks={researchTasks} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── RESULTS ─── */}
      <AnimatePresence>
        {papers.length > 0 && !isLoading && (
          <motion.div ref={resultsRef} className="relative z-10 pb-20" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
            {/* Divider */}
            <div className="max-w-5xl mx-auto px-4 mb-8">
              <div className="h-px shimmer-border rounded-full" />
            </div>

            {/* Results header */}
            <motion.div className="max-w-5xl mx-auto px-4 mb-8 flex items-center justify-between"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div>
                <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "'Outfit', sans-serif" }}>
                  Research Results
                  <span className="ml-3 text-sm font-normal text-cyan-400">for "{searchQuery}"</span>
                </h2>
                <p className="text-xs text-gray-500 mt-1">Found <Counter value={papers.length} /> papers • Synopsis generated</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleDownload('csv')} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-gray-300 transition-all hover:border-cyan-500/30">
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
                <button onClick={() => handleDownload('docx')} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 text-xs text-cyan-300 transition-all">
                  <FileText className="w-3.5 h-3.5" /> Word
                </button>
              </div>
            </motion.div>

            <div className="max-w-5xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Papers grid */}
              <div className="lg:col-span-3">
                <div className="flex items-center gap-2 mb-4">
                  <BookOpen className="w-4 h-4 text-cyan-400" />
                  <span className="text-sm font-medium text-gray-300" style={{ fontFamily: "'JetBrains Mono', monospace" }}>Papers</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {papers.map((paper, i) => <PaperCard key={i} paper={paper} index={i} />)}
                </div>
              </div>

              {/* Synopsis */}
              {synopsis && (
                <motion.div className="lg:col-span-2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      <span className="text-sm font-medium text-gray-300" style={{ fontFamily: "'JetBrains Mono', monospace" }}>AI Synopsis</span>
                    </div>
                    <span className="text-[10px] text-gray-600 italic">Scroll to read ↓</span>
                  </div>
                  <div className="lg:sticky lg:top-6 rounded-2xl bg-gradient-to-b from-white/[0.04] to-white/[0.01] backdrop-blur-md border border-cyan-500/[0.1] overflow-hidden" style={{ maxHeight: '82vh' }}>
                    {/* Title header — sticky inside */}
                    <div className="sticky top-0 z-10 px-5 py-4 border-b border-cyan-500/10" style={{ background: 'linear-gradient(135deg, rgba(0,20,30,0.95) 0%, rgba(5,15,25,0.98) 100%)', backdropFilter: 'blur(12px)' }}>
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" style={{ boxShadow: '0 0 8px rgba(0,255,247,0.4)' }} />
                        <span className="text-[10px] text-cyan-500/70 uppercase tracking-[0.2em]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>Research Synopsis</span>
                      </div>
                      <h2 className="text-base font-bold text-white leading-snug" style={{ fontFamily: "'Outfit', sans-serif" }}>{synopsis.title}</h2>
                    </div>
                    {/* Scrollable content */}
                    <div className="synopsis-scroll overflow-y-auto px-5 py-5" style={{ maxHeight: 'calc(82vh - 80px)' }}>
                      <SynopsisBlock label="Introduction" content={synopsis.introduction} index={0} />
                      <SynopsisBlock label="Rationale" content={synopsis.rationale} index={1} />
                      <SynopsisBlock label="Objectives" content={synopsis.objectives} index={2} />
                      <SynopsisBlock label="Literature Review" content={synopsis.literature_review} index={3} />
                      <SynopsisBlock label="Feasibility Study" content={synopsis.feasibility} index={4} />
                      <SynopsisBlock label="Methodology" content={synopsis.methodology} index={5} />
                      <SynopsisBlock label="Facilities Required" content={synopsis.facilities} index={6} />
                      <SynopsisBlock label="Expected Outcomes" content={synopsis.outcomes} index={7} />
                      {/* Bottom spacer */}
                      <div className="h-4" />
                    </div>
                    {/* Bottom gradient fade hint */}
                    <div className="absolute bottom-0 left-0 right-0 h-12 pointer-events-none" style={{ background: 'linear-gradient(transparent, rgba(2,10,15,0.9))' }} />
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ResearchX;