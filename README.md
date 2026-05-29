# Gesture View ✨🌌🌊

An interactive, web-based 3D visualization project that allows users to explore beautiful environments using **Hand Gestures** (via webcam) or standard **Mouse/Trackpad** controls. 

Built with **Three.js** for 3D rendering and **MediaPipe** for real-time hand tracking.  
https://punnawitack3003.github.io/gesture-view/

## 🌟 Features

- **3 Dynamic Themes:**
  - 🌌 **Galaxy:** A massive, slowly rotating spiral galaxy made of thousands of particles.
  - 🌊 **Underwater:** A deep-sea environment with floating bubbles, God rays, and a sandy ocean floor.
  - ✨ **Starry Night:** A spherical night sky filled with twinkling stars and a glowing moon.
- **Hand Gesture Controls:**
  - **Orbit:** Hover your open hand in front of the camera to rotate the scene.
  - **Zoom:** Pinch your thumb and index finger together to adjust the camera zoom smoothly.
- **Mouse Fallback:**
  - **Orbit:** Click and drag anywhere on the screen.
  - **Zoom:** Scroll up/down using your mouse wheel or trackpad.
- **Smooth UI:** A modern glassmorphic interface that dynamically changes colors based on the selected theme.

## 🛠️ Technology Stack

- **HTML/CSS/Vanilla JS:** No heavy build tools required.
- [**Three.js**](https://threejs.org/): For rendering the 3D particles, fog, and meshes.
- [**MediaPipe Hands**](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker): For detecting hand landmarks in real-time via the webcam.

## 🚀 How to Run Locally

Because this project uses ES modules (`import * as THREE from 'three'`) and requests access to your webcam, it must be run on a local web server (opening the HTML file directly via `file://` will cause CORS and permission errors).

1. Clone or download this repository.
2. Open a terminal in the project directory.
3. Start a local web server. You can use any of the following commands:
   - **Python:** `python -m http.server 8080` (or `python3 -m http.server 8080`)
   - **Node.js (npx):** `npx http-server`
   - **VS Code:** Use the "Live Server" extension.
4. Open your browser and navigate to `http://localhost:8080` (or the port provided by your server).
5. Allow camera permissions when prompted by the browser.

## 🌐 Deploying to GitHub Pages

Since this project consists entirely of static files, deploying it is incredibly easy:

1. Initialize a git repository if you haven't already:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   ```
2. Create a new repository on GitHub and push your code:
   ```bash
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
   git push -u origin main
   ```
3. Go to your repository settings on GitHub.
4. Navigate to **Pages** on the left sidebar.
5. Under **Build and deployment**, set the Source to **Deploy from a branch**.
6. Select the `main` branch and `/ (root)` folder, then click **Save**.
7. In a few minutes, your site will be live at `https://YOUR_USERNAME.github.io/YOUR_REPO_NAME/`!

## 📁 Project Structure

```text
.
├── index.html     # Main HTML structure and UI elements
├── style.css      # Glassmorphic UI styling and layout
├── main.js        # Three.js scene setup, generation logic, and MediaPipe integration
└── README.md      # Project documentation
```
