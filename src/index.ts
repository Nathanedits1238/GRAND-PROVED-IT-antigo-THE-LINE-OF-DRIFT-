import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

// Smooth loader transition
function initGame() {
  const bar = document.getElementById('bootLoadingBarFill');
  const percent = document.getElementById('bootLoadingPercent');
  const text = document.getElementById('bootLoadingText');
  const overlay = document.getElementById('bootLoadingScreen');

  let progress = 14;
  const timer = setInterval(() => {
    progress += Math.floor(Math.random() * 20) + 15;
    if (progress >= 100) {
      progress = 100;
      clearInterval(timer);
      if (bar) bar.style.width = '100%';
      if (percent) percent.textContent = '100%';
      if (text) text.textContent = 'Motor 3D pronto!';

      setTimeout(() => {
        if (overlay) {
          overlay.classList.add('hidden');
          setTimeout(() => overlay.remove(), 600);
        }
      }, 350);
    } else {
      if (bar) bar.style.width = `${progress}%`;
      if (percent) percent.textContent = `${progress}%`;
      if (progress > 50 && text) {
        text.textContent = 'Carregando iluminação neon, física e sons...';
      }
    }
  }, 90);

  const container = document.getElementById('root');
  if (container) {
    const root = createRoot(container);
    root.render(React.createElement(App));
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGame);
} else {
  initGame();
}
