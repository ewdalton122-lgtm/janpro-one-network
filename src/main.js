import './styles/base.css';
import './styles/views.css';
import './styles/wheel.css';
import './styles/v2.css';
import './styles/live.css';
import { registerView, startShell } from './shell/shell.js';
import welcome from './views/welcome.js';
import run from './views/run.js';
import journey from './views/journey.js';
import heard from './views/heard.js';
import doors from './views/doors.js';
import future from './views/future.js';
import value from './views/value.js';
import vision from './views/vision.js';
import next from './views/next.js';

[welcome, heard, doors, journey, run, future, value, vision, next].forEach(registerView);
if (!window.__JP_DEFER_START__) startShell();
