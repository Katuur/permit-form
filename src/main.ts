// Application entry point: the six-step applicant form (Property, Applicant and
// contacts, Project, Scope of work, Documents, Review and download).
import './styles.css';
import { App } from './ui/app';

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const main = document.getElementById('main');
const rail = document.getElementById('rail');
const aside = document.getElementById('aside');
const live = document.getElementById('live');
if (main && rail && aside && live) {
  new App({ main, rail, aside, live }, storage()).start();
}
