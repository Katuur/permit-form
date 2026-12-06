// Application entry point. The step-by-step form (Property, Applicant and
// contacts, Project, Scope of work, Documents, Review and submit) is built in a
// later step; for now this only confirms the parcel snapshot can be reached.
import { dataUrl } from './data/parcels';

const app = document.querySelector<HTMLElement>('#app');
if (app) {
  app.dataset.parcelIndexUrl = dataUrl('address-index.json');
}
