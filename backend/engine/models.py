from pydantic import BaseModel
from typing import List, Optional
from enum import Enum

class StudentState(str, Enum):
    FOCUSED = "FOCUSED"
    HAPPY = "HAPPY"
    CONFUSED = "CONFUSED"
    PROCTOR_ALERT = "PROCTOR_ALERT"

class GazeDirection(str, Enum):
    CENTER = "CENTER"
    LEFT = "LEFT"
    RIGHT = "RIGHT"
    UP = "UP"
    DOWN = "DOWN"

class SessionUpdate(BaseModel):
    state: StudentState
    gaze_direction: GazeDirection
    faces_detected: int
    confidence_score: float
    message: Optional[str] = None
    timestamp: float
    debug_metrics: Optional[dict] = None
