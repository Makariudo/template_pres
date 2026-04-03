import 'reveal.js/dist/reveal.css';
import 'reveal.js/dist/theme/black.css';
import 'reveal.js/plugin/highlight/monokai.css';
import './style.css';

import Reveal from 'reveal.js';
import Markdown from 'reveal.js/plugin/markdown/markdown.esm.js';
import Highlight from 'reveal.js/plugin/highlight/highlight.esm.js';
import Notes from 'reveal.js/plugin/notes/notes.esm.js';

import { setupThreeScene } from './three-scene.js';

const deck = new Reveal();
deck.initialize({
  hash: true,
  slideNumber: true,
  controls: true,
  progress: true,
  center: true,
  plugins: [Markdown, Highlight, Notes]
}).then(() => {
  setupThreeScene(deck);
});
