import './base.css';
import './cv.css';

/* The browser's own Print dialog gives "Save as PDF"; the button
   just saves people from hunting for Ctrl/Cmd + P. */
document.getElementById('print-cv')?.addEventListener('click', () => window.print());
