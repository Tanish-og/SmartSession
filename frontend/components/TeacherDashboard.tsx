"use client";

import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { AlertCircle, CheckCircle, Smile, Frown, Users } from 'lucide-react';
import { SessionUpdate, StudentState } from '@/types';

const MAX_HISTORY = 50;

export default function TeacherDashboard() {
    const [sessionData, setSessionData] = useState<SessionUpdate | null>(null);
    const [history, setHistory] = useState<any[]>([]);
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        // Determine WebSocket URL based on environment or default to localhost
        const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/ws/session';

        // Architectural Note:
        // In a production environment, this dashboard would subscribe to specific student channels.
        // For this MVP prototype, we use a shared WebSocket broadcast model where the backend 
        // broadcasts analysis results to all connected clients.

        const ws = new WebSocket(wsUrl);

        ws.onopen = () => setIsConnected(true);
        ws.onclose = () => setIsConnected(false);
        ws.onmessage = (event) => {
            try {
                const data: SessionUpdate = JSON.parse(event.data);
                setSessionData(data);

                setHistory(prev => {
                    const newData = [...prev, {
                        time: new Date(data.timestamp * 1000).toLocaleTimeString(),
                        engagement: data.state === "FOCUSED" || data.state === "HAPPY" ? 100 : (data.state === "CONFUSED" ? 50 : 0),
                        state: data.state
                    }];
                    if (newData.length > MAX_HISTORY) return newData.slice(newData.length - MAX_HISTORY);
                    return newData;
                });
            } catch (e) {
                console.error("Parse error", e);
            }
        };

        return () => ws.close();
    }, []);

    const getStatusColor = (state: StudentState) => {
        switch (state) {
            case 'FOCUSED': return 'bg-green-500';
            case 'HAPPY': return 'bg-blue-500';
            case 'CONFUSED': return 'bg-yellow-500';
            case 'PROCTOR_ALERT': return 'bg-red-600';
            default: return 'bg-gray-500';
        }
    };

    const getStatusIcon = (state: StudentState) => {
        switch (state) {
            case 'FOCUSED': return <CheckCircle className="w-12 h-12 text-white" />;
            case 'HAPPY': return <Smile className="w-12 h-12 text-white" />;
            case 'CONFUSED': return <Frown className="w-12 h-12 text-white" />;
            case 'PROCTOR_ALERT': return <AlertCircle className="w-12 h-12 text-white" />;
            default: return <Users className="w-12 h-12 text-white" />;
        }
    };

    return (
        <div className="p-6 bg-slate-50 min-h-screen">
            <header className="mb-8 flex justify-between items-center">
                <h1 className="text-3xl font-bold text-slate-800">Teacher Dashboard <span className="text-sm font-normal text-slate-500">(Super Vision)</span></h1>
                <div className={`px-4 py-2 rounded-full text-white font-semibold ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}>
                    {isConnected ? 'System Online' : 'Disconnected'}
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Live Status Card */}
                <div className={`p-8 rounded-2xl shadow-xl transition-all duration-300 transform hover:scale-105 ${sessionData ? getStatusColor(sessionData.state) : 'bg-slate-200'}`}>
                    <h2 className="text-xl font-bold text-white/90 mb-4">Current Status</h2>
                    <div className="flex flex-col items-center justify-center space-y-4">
                        {sessionData ? getStatusIcon(sessionData.state) : <div className="animate-pulse w-12 h-12 bg-slate-400 rounded-full"></div>}
                        <span className="text-4xl font-bold text-white tracking-widest">
                            {sessionData?.state || "WAITING..."}
                        </span>
                        <p className="text-white/80 font-medium text-center px-4 py-2 bg-black/10 rounded-lg">
                            {sessionData?.message || "Waiting for stream..."}
                        </p>
                    </div>
                </div>

                {/* Telemetry Card */}
                <div className="md:col-span-2 bg-white rounded-2xl shadow-xl p-6 border border-slate-100">
                    <h2 className="text-xl font-bold text-slate-800 mb-6">Engagement Timeline</h2>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={history}>
                                <XAxis dataKey="time" hide />
                                <YAxis domain={[0, 100]} hide />
                                <Tooltip />
                                <Line
                                    type="monotone"
                                    dataKey="engagement"
                                    stroke="#6366f1"
                                    strokeWidth={3}
                                    dot={false}
                                    animationDuration={300}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-3 gap-4 mt-6">
                        <div className="bg-slate-50 p-4 rounded-xl">
                            <p className="text-xs text-slate-500 uppercase font-bold">Gaze Direction</p>
                            <p className="text-lg font-semibold text-slate-700">{sessionData?.gaze_direction || "--"}</p>
                        </div>
                        <div className="bg-slate-50 p-4 rounded-xl">
                            <p className="text-xs text-slate-500 uppercase font-bold">Faces Detected</p>
                            <p className="text-lg font-semibold text-slate-700">{sessionData?.faces_detected ?? "--"}</p>
                        </div>
                        <div className="bg-slate-50 p-4 rounded-xl">
                            <p className="text-xs text-slate-500 uppercase font-bold">Confidence</p>
                            <p className="text-lg font-semibold text-slate-700">{(sessionData?.confidence_score ?? 0 * 100).toFixed(0)}%</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
