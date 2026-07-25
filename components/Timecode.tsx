"use client";

import { useEffect, useState } from "react";

const FRAMES_PER_SECOND = 24;

function format(now: number): string {
  const d = new Date(now);
  const pad = (value: number) => String(value).padStart(2, "0");
  const frame = Math.floor((d.getMilliseconds() / 1000) * FRAMES_PER_SECOND);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}:${pad(frame)}`;
}

export function Timecode({ className = "" }: { className?: string }) {
  const [timecode, setTimecode] = useState("00:00:00:00");

  useEffect(() => {
    const id = setInterval(() => setTimecode(format(Date.now())), 1000 / FRAMES_PER_SECOND);
    return () => clearInterval(id);
  }, []);

  return (
    <span className={`font-mono tabular-nums ${className}`}>{timecode}</span>
  );
}
