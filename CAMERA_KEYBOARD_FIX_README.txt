NUML Campus Route Finder - Camera and Keyboard Fix

This archive is based on the latest uploaded project ZIP.

Main fixes:
- Removes the hidden title-screen state that was forcing stepTitle() to overwrite camera movement.
- Disables desktop OrbitControls so they cannot fight the free-flight camera.
- Routes desktop click-and-drag movement to the flight steering function.
- Keeps the animation loop running while WASD keys are held and while camera momentum settles.
- Focuses the WebGL canvas on pointer-down so keyboard input is received by Qt WebEngine.
- Keeps mobile OrbitControls and walking mode behavior.

Install:
1. Close the application.
2. Extract this archive into a new folder.
3. Open that folder in PowerShell.
4. Run: python Main.py

Validation performed:
- JavaScript syntax checks passed for all modified JavaScript modules.
- Python compile checks passed.
The Qt desktop GUI was not launched in this environment.
