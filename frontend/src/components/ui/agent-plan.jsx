import React, { useState, useEffect } from "react";
import { CheckCircle2, Circle, CircleAlert, CircleDotDashed, CircleX } from "lucide-react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";

const cn = (...classes) => classes.filter(Boolean).join(" ");

export default function AgentPlan({ tasks = [], onTasksUpdate }) {
  const [expandedTasks, setExpandedTasks] = useState([]);
  const [expandedSubtasks, setExpandedSubtasks] = useState({});

  // Auto-expand in-progress tasks
  useEffect(() => {
    const inProgressIds = tasks.filter(t => t.status === "in-progress").map(t => t.id);
    if (inProgressIds.length > 0) setExpandedTasks(prev => [...new Set([...prev, ...inProgressIds])]);
  }, [tasks]);

  const toggleTaskExpansion = (taskId) => {
    setExpandedTasks((prev) => prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]);
  };

  const toggleSubtaskExpansion = (taskId, subtaskId) => {
    const key = `${taskId}-${subtaskId}`;
    setExpandedSubtasks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const taskVariants = {
    hidden: { opacity: 0, y: -5 },
    visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 500, damping: 30 } },
    exit: { opacity: 0, y: -5, transition: { duration: 0.15 } }
  };

  const subtaskListVariants = {
    hidden: { opacity: 0, height: 0, overflow: "hidden" },
    visible: { height: "auto", opacity: 1, overflow: "visible", transition: { duration: 0.25, staggerChildren: 0.05, when: "beforeChildren", ease: [0.2, 0.65, 0.3, 0.9] } },
    exit: { height: 0, opacity: 0, overflow: "hidden", transition: { duration: 0.2, ease: [0.2, 0.65, 0.3, 0.9] } }
  };

  const subtaskVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 500, damping: 25 } },
    exit: { opacity: 0, x: -10, transition: { duration: 0.15 } }
  };

  const subtaskDetailsVariants = {
    hidden: { opacity: 0, height: 0, overflow: "hidden" },
    visible: { opacity: 1, height: "auto", overflow: "visible", transition: { duration: 0.25, ease: [0.2, 0.65, 0.3, 0.9] } }
  };

  const statusBadgeVariants = {
    initial: { scale: 1 },
    animate: { scale: [1, 1.08, 1], transition: { duration: 0.35, ease: [0.34, 1.56, 0.64, 1] } }
  };

  const StatusIcon = ({ status, size = "h-4.5 w-4.5" }) => {
    if (status === "completed") return <CheckCircle2 className={`${size} text-green-500`} />;
    if (status === "in-progress") return <CircleDotDashed className={`${size} text-cyan-400 animate-spin`} style={{ animationDuration: '3s' }} />;
    if (status === "need-help") return <CircleAlert className={`${size} text-yellow-500`} />;
    if (status === "failed") return <CircleX className={`${size} text-red-500`} />;
    return <Circle className={`${size} text-gray-500`} />;
  };

  const statusColor = (status) => {
    if (status === "completed") return "bg-green-500/10 text-green-400 border border-green-500/20";
    if (status === "in-progress") return "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20";
    if (status === "need-help") return "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20";
    if (status === "failed") return "bg-red-500/10 text-red-400 border border-red-500/20";
    return "bg-gray-500/10 text-gray-400 border border-gray-500/20";
  };

  if (!tasks || tasks.length === 0) return null;

  return (
    <div className="text-white h-full overflow-auto p-2">
      <motion.div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl shadow overflow-hidden"
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.2, 0.65, 0.3, 0.9] } }}>
        <LayoutGroup>
          <div className="p-4 overflow-hidden">
            <ul className="space-y-1 overflow-hidden">
              {tasks.map((task, index) => {
                const isExpanded = expandedTasks.includes(task.id);
                const isCompleted = task.status === "completed";
                return (
                  <motion.li key={task.id} className={index !== 0 ? "mt-1 pt-2" : ""} initial="hidden" animate="visible" variants={taskVariants}>
                    <motion.div className="group flex items-center px-3 py-1.5 rounded-md cursor-pointer" whileHover={{ backgroundColor: "rgba(255,255,255,0.03)", transition: { duration: 0.2 } }} onClick={() => toggleTaskExpansion(task.id)}>
                      <motion.div className="mr-2 flex-shrink-0" whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }}>
                        <AnimatePresence mode="wait">
                          <motion.div key={task.status} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.2 }}>
                            <StatusIcon status={task.status} />
                          </motion.div>
                        </AnimatePresence>
                      </motion.div>
                      <div className="flex min-w-0 flex-grow items-center justify-between">
                        <div className="mr-2 flex-1 truncate">
                          <span className={isCompleted ? "text-gray-500 line-through" : "text-gray-100"}>{task.title}</span>
                        </div>
                        <motion.span className={`rounded px-1.5 py-0.5 text-xs ${statusColor(task.status)}`} variants={statusBadgeVariants} initial="initial" animate="animate" key={task.status}>
                          {task.status}
                        </motion.span>
                      </div>
                    </motion.div>

                    <AnimatePresence mode="wait">
                      {isExpanded && task.subtasks && task.subtasks.length > 0 && (
                        <motion.div className="relative overflow-hidden" variants={subtaskListVariants} initial="hidden" animate="visible" exit="hidden" layout>
                          <div className="absolute top-0 bottom-0 left-[20px] border-l-2 border-dashed border-gray-600/30" />
                          <ul className="mt-1 mr-2 mb-1.5 ml-3 space-y-0.5">
                            {task.subtasks.map((subtask) => {
                              const subtaskKey = `${task.id}-${subtask.id}`;
                              const isSubtaskExpanded = expandedSubtasks[subtaskKey];
                              return (
                                <motion.li key={subtask.id} className="group flex flex-col py-0.5 pl-6 cursor-pointer" onClick={() => toggleSubtaskExpansion(task.id, subtask.id)} variants={subtaskVariants} initial="hidden" animate="visible" exit="exit" layout>
                                  <motion.div className="flex flex-1 items-center rounded-md p-1" whileHover={{ backgroundColor: "rgba(255,255,255,0.03)" }} layout>
                                    <motion.div className="mr-2 flex-shrink-0" whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }} layout>
                                      <AnimatePresence mode="wait">
                                        <motion.div key={subtask.status} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.2 }}>
                                          <StatusIcon status={subtask.status} size="h-3.5 w-3.5" />
                                        </motion.div>
                                      </AnimatePresence>
                                    </motion.div>
                                    <span className={`text-sm ${subtask.status === "completed" ? "text-gray-500 line-through" : "text-gray-300"}`}>{subtask.title}</span>
                                  </motion.div>
                                  <AnimatePresence mode="wait">
                                    {isSubtaskExpanded && (
                                      <motion.div className="text-gray-400 border-l border-dashed border-gray-600/20 mt-1 ml-1.5 pl-5 text-xs overflow-hidden" variants={subtaskDetailsVariants} initial="hidden" animate="visible" exit="hidden" layout>
                                        <p className="py-1">{subtask.description}</p>
                                        {subtask.tools && subtask.tools.length > 0 && (
                                          <div className="mt-0.5 mb-1 flex flex-wrap items-center gap-1.5">
                                            <span className="text-gray-500 font-medium">Tools:</span>
                                            <div className="flex flex-wrap gap-1">
                                              {subtask.tools.map((tool, idx) => (
                                                <motion.span key={idx} className="bg-white/5 text-gray-400 rounded px-1.5 py-0.5 text-[10px] font-medium border border-white/10" initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.2, delay: idx * 0.05 } }}>
                                                  {tool}
                                                </motion.span>
                                              ))}
                                            </div>
                                          </div>
                                        )}
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </motion.li>
                              );
                            })}
                          </ul>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.li>
                );
              })}
            </ul>
          </div>
        </LayoutGroup>
      </motion.div>
    </div>
  );
}
