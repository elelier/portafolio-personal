// Puente entre las tarjetas de Casos reales y el formulario de Contacto de la portada (#103).
// La tarjeta pide «contacto sobre este proyecto»; Contacto escucha, muestra el proyecto y lo
// manda en el envío. Solo viaja la clave del proyecto (lista cerrada en la Function), nunca datos personales.
import { scrollIntoViewWithMotionPreference } from './generalUtils';

export const CONTACT_PROJECT_EVENT = 'elelier:contact-project';

// project: { id, name } o null (contacto general). Siempre lleva al formulario.
export function requestContactAbout(project) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CONTACT_PROJECT_EVENT, { detail: project || null }));
  scrollIntoViewWithMotionPreference(document.getElementById('contacto'));
}
