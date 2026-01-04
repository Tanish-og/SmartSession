# SmartSession

SmartSession is a real-time AI-powered invigilation and engagement tracking system. It uses Computer Vision (MediaPipe) to analyze student behavior (gaze, confusion, presence) and provides live telemetry to a teacher dashboard.

## Features

- **Real-time Gaze Tracking**: Detects if a student looks away (Left/Right/Up/Down) for > 4 seconds.
- **Confusion Detection**: Analyzes facial landmarks (brow furrow + mouth shape) to detect confusion.
- **Proctoring Integrity**: Flags multiple faces or no face detected.
- **Live Dashboard**: WebSocket-based real-time updates for teachers.

## Architecture

The system follows a modern, event-driven architecture designed for real-time performance:

- **Frontend (Student Portal & Teacher Dashboard)**: Built with **Next.js 14**, providing a responsive and interactive UI. It connects to the backend via **WebSockets** for low-latency state updates.
- **Backend (API & Logic Layer)**: Powered by **FastAPI** for high-performance async processing. It manages WebSocket connections and orchestrates the session state.
- **AI Engine (Computer Vision)**: A specialized `VisionEngine` class processing video frames using **MediaPipe Face Mesh**. It runs on the server-side to ensure consistent integrity checks regardless of the client device. 
- **State Machine**: The backend implements a robust state machine to track student status (`FOCUSED`, `CONFUSED`, `HAPPY`, `PROCTOR_ALERT`) based on telemetry data.

## Confusion Detection Logic

The "Confusion Detection" logic is a custom heuristic implemented in `backend/engine/vision.py` (lines 87-122). It uses facial landmarks to distinguish genuine confusion from other expressions.

**How it works:**
1.  **Brow Furrowing**: Calculates the normalized distance between the inner eyebrow landmarks. A decrease in this distance (below `0.175` of face width) indicates furrowing—a common sign of concentration or confusion.
2.  **Mouth Neutrality**: Analyzes the mouth width to detect a smile. Since confusion is rarely accompanied by a smile, we use this to filter out happy expressions.
3.  **Classification**: The system flags the student as "Confused" **only if** the brows are furrowed AND the user is NOT smiling.

```python
# Code Snippet from backend/engine/vision.py

def detect_confusion(self, landmarks, face_width):
    # ... (calculation of normalized_brow_dist and normalized_mouth_width) ...
    
    is_furrowed = normalized_brow_dist < self.BROW_FURROW_THRESHOLD
    is_smiling = normalized_mouth_width > self.SMILE_THRESHOLD
    
    return (is_furrowed and not is_smiling), metrics
```

## Setup & Running

### Prerequisites
- Python 3.9+
- Node.js 18+

### 1. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```
Backend will run at `http://localhost:8000`.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend will run at `http://localhost:3000`.

## Usage
1. Open `http://localhost:3000` in your browser.
2. Click **Student Portal** to start the webcam feed.
3. Open `http://localhost:3000` in a **new window/tab**.
4. Click **Teacher Dashboard** to view the live analysis.

