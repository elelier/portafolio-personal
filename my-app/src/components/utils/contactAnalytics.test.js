import { trackDirectContactClick, trackStoredContactLead } from './contactAnalytics';

describe('contactAnalytics', () => {
  beforeEach(() => { window.dataLayer = []; });

  it('only accepts verified notification statuses for leads', () => {
    expect(trackStoredContactLead('error', 'contacto', 'es')).toBe(false);
    expect(trackStoredContactLead(undefined, 'contacto', 'es')).toBe(false);
    expect(window.dataLayer).toHaveLength(0);
    expect(trackStoredContactLead('sent', 'servicios', 'pt-br')).toBe(true);
    expect(window.dataLayer).toEqual([
      { event: 'generate_lead', method: 'form', form_id: 'servicios', notification_status: 'sent', language: 'pt-br' }
    ]);
  });

  it('normalizes unknown origin and language to fixed values', () => {
    trackStoredContactLead('partial', 'ana@example.com', 'xx');
    expect(window.dataLayer[0]).toMatchObject({ form_id: 'unknown', language: 'unknown' });
  });

  it('rejects unknown click methods or placements', () => {
    expect(trackDirectContactClick('phone', 'contact_primary', 'es')).toBe(false);
    expect(trackDirectContactClick('email', 'footer', 'es')).toBe(false);
    expect(window.dataLayer).toHaveLength(0);
  });

  it('returns false instead of throwing when the dataLayer fails', () => {
    window.dataLayer = { push: () => { throw new Error('blocked'); } };
    expect(trackDirectContactClick('email', 'contact_fallback', 'es')).toBe(false);
    window.dataLayer = [];
  });
});
