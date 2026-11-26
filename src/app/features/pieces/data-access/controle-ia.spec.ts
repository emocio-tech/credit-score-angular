import { describe, expect, it } from 'vitest';
import { controlerTexte } from './controle-ia';

const TEXTE_TICKET =
  'atelier: le_ticket_n_347: "Ticket support Un collaborateur signale que ses notes de frais RESTAURANT affichent un TTC calculé à 20 % de TVA au lieu de 10 %."';

describe('controlerTexte', () => {
  it('texte vide ou trop court → alerte de lisibilité', () => {
    expect(controlerTexte('identite', "Pièce d'identité", '  ')[0].niveau).toBe('alerte');
  });

  it("texte sans rapport avec la pièce (ex. un ticket support) → alerte « ne correspond pas »", () => {
    const [p] = controlerTexte('identite', "Pièce d'identité", TEXTE_TICKET);
    expect(p.niveau).toBe('alerte');
    expect(p.message).toContain('ne semble pas correspondre');
  });

  it('mot-clé présent (accents et casse ignorés) → document reconnu', () => {
    const [p] = controlerTexte('rib', 'RIB', 'RELEVÉ D’IDENTITÉ BANCAIRE — titulaire : Jean Dupont, IBAN FR76 …');
    expect(p.niveau).toBe('ok');
  });

  it('code inconnu : seule la lisibilité est contrôlée', () => {
    expect(controlerTexte('autre', 'Autre', TEXTE_TICKET)).toEqual([]);
  });
});
