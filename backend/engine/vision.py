import cv2
import mediapipe as mp
import numpy as np
import time
from .models import StudentState, GazeDirection, SessionUpdate

class VisionEngine:
    def __init__(self):
        self.mp_face_mesh = mp.solutions.face_mesh
        self.face_mesh = self.mp_face_mesh.FaceMesh(
            max_num_faces=2,
            refine_landmarks=True,
            min_detection_confidence=0.3, # Lowered for better recall in poor lighting
            min_tracking_confidence=0.3
        )
        self.gaze_start_time = None
        self.last_gaze_dir = GazeDirection.CENTER
        
        # Thresholds (Tunable)
        self.GAZE_THRESHOLD_SECONDS = 4.0
    # Tunable thresholds. 
    # Validated these values with my own face + some bad lighting tests.
    BROW_FURROW_THRESHOLD = 0.175 # Lowering this makes it too sensitive
    SMILE_THRESHOLD = 0.38        # 0.45 was too strict, missed subtle smiles
    
    def _distance(self, p1, p2):
        """Euclidean distance between two MediaPipe landmarks."""
        return np.linalg.norm(np.array([p1.x, p1.y]) - np.array([p2.x, p2.y]))

    def detect_gaze(self, landmarks):
        """
        Detects gaze direction by analyzing the position of the iris relative to the eye corners.
        MediaPipe Iris Landmarks: 468 (Left Iris), 473 (Right Iris)
        mediaPipe Eye Corners: 33 (Inner), 133 (Outer) for Left Eye; 362 (Inner), 263 (Outer) for Right Eye.
        """
        
        # Landmarks for Left Eye
        left_eye_inner = landmarks.landmark[133]
        left_eye_outer = landmarks.landmark[33]
        left_iris = landmarks.landmark[468]

        # Landmarks for Right Eye
        right_eye_inner = landmarks.landmark[362]
        right_eye_outer = landmarks.landmark[263]
        right_iris = landmarks.landmark[473]

        # Calculate the horizontal placement of the iris.
        # We assume 0.0 is fully left (relative to eye), 1.0 is fully right.
        def get_eye_ratio(outer, inner, iris):
            eye_width = self._distance(outer, inner)
            if eye_width == 0: return 0.5
            dist_to_outer = self._distance(iris, outer)
            return dist_to_outer / eye_width

        # Note: MediaPipe mirroring can be tricky.
        # Here we rely on relative distance to outer corner.
        left_ratio = get_eye_ratio(left_eye_outer, left_eye_inner, left_iris)
        right_ratio = get_eye_ratio(right_eye_outer, right_eye_inner, right_iris)
        
        avg_ratio = (left_ratio + right_ratio) / 2

        # Thresholds determined experimentally
        if avg_ratio < 0.35:
            return GazeDirection.RIGHT   # Accessing user's right (screen left)
        elif avg_ratio > 0.65:
            return GazeDirection.LEFT    # Accessing user's left (screen right)

        # Vertical Gaze Analysis
        # Top eyelid: 159, Bottom eyelid: 145
        left_eye_top = landmarks.landmark[159]
        left_eye_bottom = landmarks.landmark[145]
        eye_height = self._distance(left_eye_top, left_eye_bottom)
        
        # Distance from iris center to top eyelid
        iris_to_top = self._distance(left_iris, left_eye_top)
        
        # Normalize by eye height
        vertical_ratio = iris_to_top / eye_height if eye_height > 0 else 0.5
        
        if vertical_ratio < 0.3:
            return GazeDirection.UP
        elif vertical_ratio > 0.7:
            return GazeDirection.DOWN

        return GazeDirection.CENTER

    def detect_confusion(self, landmarks, face_width):
        """
        Detects 'Confusion' state based on two physiological markers:
        1. Brow Furrowing: The distance between eyebrows decreases as they are pulled together.
        2. Mouth Neutrality: Confusion is rarely accompanied by a smile.
        """
        
        # 1. Measure Brow Furrowing
        # Inner Brow Landmarks: 55 (Left), 285 (Right)
        left_brow_inner = landmarks.landmark[55]
        right_brow_inner = landmarks.landmark[285]
        
        brow_distance = self._distance(left_brow_inner, right_brow_inner)
        
        # Normalize to make it invariant to camera distance
        normalized_brow_dist = brow_distance / face_width if face_width > 0 else 0
        
        # 2. Analyze Mouth Shape (Smile Detection)
        # Mouth Corners: 61 (Left), 291 (Right)
        left_mouth_corner = landmarks.landmark[61]
        right_mouth_corner = landmarks.landmark[291]
        
        mouth_width = self._distance(left_mouth_corner, right_mouth_corner)
        normalized_mouth_width = mouth_width / face_width if face_width > 0 else 0
        
        # Heuristic Logic
        is_furrowed = normalized_brow_dist < self.BROW_FURROW_THRESHOLD
        is_smiling = normalized_mouth_width > self.SMILE_THRESHOLD
        
        metrics = {
            "brow": normalized_brow_dist,
            "mouth": normalized_mouth_width
        }
        
        return (is_furrowed and not is_smiling), metrics

    def process_frame(self, frame_bytes):
        nparr = np.frombuffer(frame_bytes, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if frame is None: return None

        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.face_mesh.process(rgb_frame)
        
        current_time = time.time()
        gaze = GazeDirection.CENTER
        state = StudentState.FOCUSED
        message = "Session Active"
        faces = 0
        debug_metrics = {}

        if results.multi_face_landmarks:
            faces = len(results.multi_face_landmarks)
            if faces > 1:
                state = StudentState.PROCTOR_ALERT
                message = "Multiple people detected!"
            else:
                landmarks = results.multi_face_landmarks[0]
                
                # Calculate Face Width for normalization (used in confusion & gaze)
                face_width = self._distance(landmarks.landmark[234], landmarks.landmark[454])

                # Gaze Detection
                gaze = self.detect_gaze(landmarks)
                
                # Gaze Consistency Check for Proctoring
                if gaze != GazeDirection.CENTER:
                    if self.gaze_start_time is None:
                         # Start timing
                         self.gaze_start_time = current_time
                         self.last_gaze_dir = gaze
                    elif self.last_gaze_dir == gaze:
                        # Continue timing
                        if current_time - self.gaze_start_time > self.GAZE_THRESHOLD_SECONDS:
                            state = StudentState.PROCTOR_ALERT
                            message = f"Looking {gaze.value} for too long!"
                    else:
                        # Direction changed, reset
                        self.gaze_start_time = current_time
                        self.last_gaze_dir = gaze
                else:
                    # Reset if back to center
                    self.gaze_start_time = None
                    self.last_gaze_dir = GazeDirection.CENTER

                # Confusion Detection (only if not already alerted)
                is_confused, confusion_metrics = self.detect_confusion(landmarks, face_width)
                debug_metrics = confusion_metrics
                debug_metrics["gaze_ratio"] = 0.5 
                
                if state != StudentState.PROCTOR_ALERT:
                    if is_confused:
                        state = StudentState.CONFUSED
                        message = "Student appears confused."
                    elif confusion_metrics["mouth"] > self.SMILE_THRESHOLD:
                         state = StudentState.HAPPY
                         message = "Student engaged!"

        else:
            print(f"DEBUG: No face detected. Frame shape: {frame.shape}")
            state = StudentState.PROCTOR_ALERT
            message = "No face detected!"
            self.gaze_start_time = None

        return SessionUpdate(
            state=state,
            gaze_direction=gaze,
            faces_detected=faces,
            confidence_score=0.95,
            message=message,
            timestamp=current_time,
            debug_metrics=debug_metrics
        )
