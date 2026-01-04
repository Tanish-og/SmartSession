"use client";

import React, { useEffect, useRef, useState } from 'react';
import { Camera, AlertTriangle, Eye } from 'lucide-react';

export default function StudentPortal() {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const wsRef = useRef<WebSocket | null>(null);
    const [isStreaming, setIsStreaming] = useState(false);
    const [isConnected, setIsConnected] = useState(false);
    const [debugStatus, setDebugStatus] = useState("Initializing...");
    const [metrics, setMetrics] = useState<any>(null);

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            setIsStreaming(true);

            // Start processing loop
            const interval = setInterval(() => {
                sendFrame();
            }, 150); // ~6-7 FPS

            return () => clearInterval(interval);
        } catch (err) {
            console.error("Error accessing webcam", err);
            setDebugStatus("Camera Access Denied");
            return () => { };
        }
    };

    useEffect(() => {
        // Determine WebSocket URL
        const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/ws/session';

        let ws: WebSocket | null = null;
        let reconnectTimeout: NodeJS.Timeout;

        const connect = () => {
            ws = new WebSocket(wsUrl);
            wsRef.current = ws;

            ws.onopen = () => {
                setDebugStatus("Connected");
                setIsConnected(true);
            };

            ws.onclose = () => {
                setDebugStatus("Disconnected. Retrying...");
                setIsConnected(false);
                // Simple exponential backoff or constant retry
                reconnectTimeout = setTimeout(connect, 3000);
            };

            ws.onerror = (e) => {
                console.error("WebSocket Error", e);
                ws?.close();
            };

            ws.onmessage = (event) => {
                // Optional: Handle feedback from server (e.g. self-view of confusion state)
                try {
                    const data = JSON.parse(event.data);
                    if (data.debug_metrics) {
                        setMetrics(data.debug_metrics);
                    }
                } catch (e) { }
            };
        };

        connect();
        startCamera();

        return () => {
            ws?.close();
            clearTimeout(reconnectTimeout);
            if (videoRef.current && videoRef.current.srcObject) {
                const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
                tracks.forEach(track => track.stop());
            }
        };
    }, []);

    const sendFrame = () => {
        if (!videoRef.current || !canvasRef.current || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

        const context = canvasRef.current.getContext('2d');
        if (!context) return;

        // Draw video frame to canvas
        // Optimization: Draw smaller frame for transmission to reduce latency?
        // Maintaining 640x480 for now for better landmark detection accuracy at server.
        context.drawImage(videoRef.current, 0, 0, 640, 480);

        // Convert to Blob/Bytes and send
        canvasRef.current.toBlob((blob) => {
            if (blob) {
                wsRef.current?.send(blob);
            }
        }, 'image/jpeg', 0.8);
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 p-6">
            <div className="w-full max-w-4xl bg-slate-800 rounded-3xl overflow-hidden shadow-2xl border border-slate-700">

                {/* Header */}
                <div className="p-6 bg-slate-800 border-b border-slate-700 flex justify-between items-center">
                    <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                        <Eye className="text-cyan-400" />
                        Student Portal
                    </h1>
                    <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                        {debugStatus}
                    </span>
                </div>

                {/* Video Feed Area */}
                <div className="relative aspect-video bg-black flex items-center justify-center">
                    <video
                        ref={videoRef}
                        autoPlay
                        muted
                        playsInline // Important for some browsers
                        className="w-full h-full object-cover opacity-90"
                    />
                    <canvas ref={canvasRef} width="640" height="480" className="hidden" />

                    {/* Overlay UI */}
                    <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md px-4 py-2 rounded-lg border border-white/10">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                            <span className="text-white text-xs font-medium">LIVE RECORDING</span>
                        </div>
                    </div>

                    {!isStreaming && (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <p className="text-white/50">Requesting Camera Access...</p>
                        </div>
                    )}
                </div>

                {/* Footer info */}
                <div className="p-6 bg-slate-800 text-slate-400 text-sm border-t border-slate-700">
                    <p className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-yellow-500" />
                        Please ensure your face is clearly visible and centered. Do not cover your camera.
                    </p>
                </div>
            </div>
        </div>
    );
}
