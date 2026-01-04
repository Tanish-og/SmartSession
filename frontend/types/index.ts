export type StudentState = "FOCUSED" | "HAPPY" | "CONFUSED" | "PROCTOR_ALERT";
export type GazeDirection = "CENTER" | "LEFT" | "RIGHT" | "UP" | "DOWN";

export interface SessionUpdate {
    state: StudentState;
    gaze_direction: GazeDirection;
    faces_detected: number;
    confidence_score: number;
    message: string;
    timestamp: number;
}
