"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, Clock, Users, FileText, Send, CheckCircle, CalendarPlus, Download } from "lucide-react";

interface MeetingDetails {
  title: string;
  startTime: string;
  endTime: string;
  description?: string;
  attendees?: string[];
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [details, setDetails] = useState<MeetingDetails | null>(null);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsLoading(true);
    setError("");
    setDetails(null);

    try {
      const response = await fetch("/api/parse-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to parse meeting details");
      }

      setDetails(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const generateICS = () => {
    if (!details) return;
    
    // Format dates to ICS standard: YYYYMMDDTHHMMSSZ (assuming UTC from ISO)
    const dtStart = details.startTime.replace(/[-:]/g, "").split(".")[0] + "Z";
    const dtEnd = details.endTime.replace(/[-:]/g, "").split(".")[0] + "Z";
    const now = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    
    let icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Natural Language Meeting Invite//EN",
      "BEGIN:VEVENT",
      `DTSTAMP:${now}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${details.title}`,
      `DESCRIPTION:${details.description || ""}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\\r\\n");

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${details.title.replace(/\\s+/g, "_")}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const generateGoogleCalendarUrl = () => {
    if (!details) return "#";
    const dtStart = details.startTime.replace(/[-:]/g, "").split(".")[0] + "Z";
    const dtEnd = details.endTime.replace(/[-:]/g, "").split(".")[0] + "Z";
    const url = new URL("https://calendar.google.com/calendar/render");
    url.searchParams.append("action", "TEMPLATE");
    url.searchParams.append("text", details.title);
    url.searchParams.append("dates", `${dtStart}/${dtEnd}`);
    if (details.description) {
      url.searchParams.append("details", details.description);
    }
    return url.toString();
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="gradient-bg" />
      
      <main className="w-full max-w-3xl flex flex-col items-center gap-10">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center space-y-4"
        >
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-pink-500">
            Magic Meeting Invites
          </h1>
          <p className="text-gray-400 text-lg sm:text-xl max-w-xl mx-auto">
            Just type what you want, and your local LM Studio will organize the rest.
          </p>
        </motion.div>

        <motion.form 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          onSubmit={handleSubmit} 
          className="w-full glass rounded-3xl p-2 pl-6 flex items-center shadow-2xl shadow-indigo-500/10 focus-within:shadow-indigo-500/20 transition-all duration-300"
        >
          <input
            type="text"
            className="flex-1 bg-transparent border-none outline-none text-lg text-white placeholder-gray-500 py-4"
            placeholder="e.g., Schedule a 30m sync with Alex tomorrow at 2pm"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !prompt.trim()}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:opacity-50 text-white rounded-full p-4 ml-2 transition-colors duration-200 flex items-center justify-center"
          >
            {isLoading ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, ease: "linear", duration: 1 }}
                className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full"
              />
            ) : (
              <Send className="w-6 h-6" />
            )}
          </button>
        </motion.form>

        {error && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="text-red-400 bg-red-400/10 px-6 py-3 rounded-xl backdrop-blur-md border border-red-500/20"
          >
            {error}
          </motion.div>
        )}

        <AnimatePresence>
          {details && (
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="w-full glass rounded-3xl p-8 shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-green-500/20 p-2 rounded-full border border-green-500/30">
                  <CheckCircle className="text-green-400 w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold text-white">Parsed Successfully</h2>
              </div>

              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">{details.title}</h3>
                  {details.description && (
                     <p className="text-gray-400 flex items-start gap-2">
                       <FileText className="w-5 h-5 mt-0.5 flex-shrink-0" />
                       {details.description}
                     </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="flex-1 flex items-center gap-3 bg-white/5 p-4 rounded-2xl border border-white/5">
                    <Calendar className="text-indigo-400 w-6 h-6" />
                    <div>
                      <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">Date</p>
                      <p className="text-white font-medium">
                        {details.startTime ? format(parseISO(details.startTime), "EEEE, MMM do, yyyy") : "TBD"}
                      </p>
                    </div>
                  </div>

                  <div className="flex-1 flex items-center gap-3 bg-white/5 p-4 rounded-2xl border border-white/5">
                    <Clock className="text-pink-400 w-6 h-6" />
                    <div>
                      <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">Time</p>
                      <p className="text-white font-medium">
                        {details.startTime ? format(parseISO(details.startTime), "h:mm a") : "TBD"} 
                        {" - "} 
                        {details.endTime ? format(parseISO(details.endTime), "h:mm a") : "TBD"}
                      </p>
                    </div>
                  </div>
                </div>

                {details.attendees && details.attendees.length > 0 && (
                  <div className="flex flex-wrap gap-2 items-center bg-white/5 p-4 rounded-2xl border border-white/5">
                    <Users className="text-blue-400 w-5 h-5 mr-1" />
                    {details.attendees.map((attendee, idx) => (
                      <span key={idx} className="bg-white/10 px-3 py-1 rounded-full text-sm font-medium text-gray-300">
                        {attendee}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-8 flex flex-col sm:flex-row gap-4 pt-6 border-t border-white/10">
                <button
                  onClick={generateICS}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-white font-semibold py-4 px-6 rounded-2xl transition duration-200 flex items-center justify-center gap-2 border border-white/5"
                >
                  <Download className="w-5 h-5" />
                  Download .ics
                </button>
                <a
                  href={generateGoogleCalendarUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-gradient-to-r from-indigo-500 to-pink-500 hover:from-indigo-400 hover:to-pink-400 text-white font-semibold py-4 px-6 rounded-2xl transition duration-200 flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25"
                >
                  <CalendarPlus className="w-5 h-5" />
                  Add to Google Calendar
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
