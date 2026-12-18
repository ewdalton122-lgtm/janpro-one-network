import './styles/base.css';
import './styles/views.css';
import './styles/wheel.css';
import { registerView, startShell } from './shell/shell.js';
import welcome from './views/welcome.js';
import network from './views/network.js';
import journey from './views/journey.js';
import todaytomorrow from './views/todaytomorrow.js';
import future from './views/future.js';
import value from './views/value.js';
import roadmap from './views/roadmap.js';
import next from './views/next.js';

[welcome, network, journey, todaytomorrow, future, value, roadmap, next].forEach(registerView);
if (!window.__JP_DEFER_START__) startShell();
