import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ChatPageComponent } from './chat-page.component';

const BASE = '/api';
const flush = () => new Promise<void>((r) => setTimeout(r));

describe('ChatPageComponent', () => {
  let fixture: ComponentFixture<ChatPageComponent>;
  let http: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const q = <T extends Element>(s: string) => el().querySelector<T>(s);
  const texte = () => el().textContent ?? '';

  async function ouvrir(start: object = {}) {
    sessionStorage.clear();
    fixture = TestBed.createComponent(ChatPageComponent);
    fixture.detectChanges();
    http.expectOne(`${BASE}/conversations/start`).flush({ conversationId: 'abc', content: 'Bonjour Marie', ...start });
    await flush();
    fixture.detectChanges();
  }

  async function envoyer(message: string, reponse: object) {
    const ta = q<HTMLTextAreaElement>('textarea')!;
    ta.value = message;
    ta.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    q<HTMLButtonElement>('button.envoyer')!.click();
    fixture.detectChanges();
    http.expectOne(`${BASE}/conversations/abc/messages`).flush({ conversationId: 'abc', ...reponse });
    await flush();
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ChatPageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('T02 : affiche un textarea, un bouton Envoyer et le message d’accueil', async () => {
    await ouvrir();
    expect(q('textarea')).toBeTruthy();
    expect(q('button.envoyer')?.textContent).toContain('Envoyer');
    expect(texte()).toContain('Bonjour Marie');
    expect(texte()).toContain('Réponses générées par IA');
  });

  it('C11 : message vide non envoyé ; Entrée envoie ; Maj+Entrée n’envoie pas', async () => {
    await ouvrir();
    expect(q<HTMLButtonElement>('button.envoyer')!.disabled).toBe(true);

    const ta = q<HTMLTextAreaElement>('textarea')!;
    ta.value = 'bonjour';
    ta.dispatchEvent(new Event('input'));
    ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true }));
    http.expectNone(`${BASE}/conversations/abc/messages`);

    ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    http.expectOne(`${BASE}/conversations/abc/messages`).flush({ conversationId: 'abc', content: 'Ok' });
    await flush();
  });

  it('C06 : pendant l’appel, saisie et Envoyer désactivés, « l’assistant écrit… » visible', async () => {
    await ouvrir({ suggestions: ['Seul'] });
    const ta = q<HTMLTextAreaElement>('textarea')!;
    ta.value = 'x';
    ta.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    q<HTMLButtonElement>('button.envoyer')!.click();
    fixture.detectChanges();
    expect(q<HTMLTextAreaElement>('textarea')!.disabled).toBe(true);
    expect(q<HTMLButtonElement>('button.envoyer')!.disabled).toBe(true);
    expect(texte()).toContain("L'assistant écrit");
    http.expectOne(`${BASE}/conversations/abc/messages`).flush({ conversationId: 'abc', content: 'Ok' });
    await flush();
  });

  it('C07 : un clic sur une suggestion envoie son libellé', async () => {
    await ouvrir({ suggestions: ['Seul', 'À deux'] });
    const boutons = Array.from(el().querySelectorAll<HTMLButtonElement>('.chip'));
    expect(boutons.map((b) => b.textContent!.trim())).toEqual(['Seul', 'À deux']);
    boutons[1].click();
    const req = http.expectOne(`${BASE}/conversations/abc/messages`);
    expect(req.request.body).toEqual({ message: 'À deux' });
    req.flush({ conversationId: 'abc', content: 'Ok' });
    await flush();
    fixture.detectChanges();
    expect(texte()).toContain('À deux');
  });

  it('C08 : réponse v1 → pas de panneau, pas de bouton rapide', async () => {
    await ouvrir();
    expect(q('app-dossier-panel')).toBeNull();
    expect(q('.chip')).toBeNull();
  });

  it('C09 : pastille « Ajouté au dossier : Montant »', async () => {
    await ouvrir();
    await envoyer('12 000 €', { content: 'Noté', champsAjoutes: ['montant_souhaite'] });
    expect(texte()).toContain('Ajouté au dossier : Montant');
  });

  it('C10 : le HTML du contenu est affiché comme texte', async () => {
    await ouvrir({ content: '<img src=x onerror=alert(1)>' });
    expect(q('app-message-bulle img')).toBeNull();
    expect(texte()).toContain('<img src=x onerror=alert(1)>');
  });

  it('T22 : après une réponse 200, « Brouillon enregistré à HH:MM »', async () => {
    await ouvrir();
    expect(texte()).not.toContain('Brouillon enregistré');
    await envoyer('salut', { content: 'Ok' });
    expect(texte()).toMatch(/Brouillon enregistré à \d{2}:\d{2}/);
  });

  it('T23/T24 : barre de progression à 0 % puis 57 %', async () => {
    await ouvrir({ completude: 0, dossier: {} });
    expect(q('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('0');
    expect(texte()).toContain('0 %');
    await envoyer('x', { content: 'Ok', completude: 57, dossier: {} });
    expect(q('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('57');
    expect(texte()).toContain('57 %');
    expect((q('.barre') as HTMLElement).style.width).toBe('57%');
  });

  it('T03–T09 : panneau formaté, badge « estimé », bouton Continuer selon termine', async () => {
    await ouvrir({
      completude: 43,
      termine: false,
      dossier: {
        type_credit: 'immobilier',
        prix_bien: 280000,
        apport: 40000,
        frais_notaire_estimes: 22400,
        besoin_financement: 262400,
        duree_mois: 240,
      },
    });
    const panneau = q('app-dossier-panel')!.textContent!.replace(/[  ]/g, ' ');
    expect(panneau).toContain('Immobilier');
    expect(panneau).toContain('280 000 €');
    expect(panneau).toContain('22 400 €');
    expect(panneau).toContain('262 400 €');
    expect(panneau).toContain('20 ans');
    expect(panneau).toContain('estimé');
    expect(panneau).toContain('À préciser'); // emprunteurs, revenus, crédits
    expect(q<HTMLButtonElement>('button.continuer')!.disabled).toBe(true);

    await envoyer('fin', { content: 'Terminé', termine: true, completude: 100 });
    const lien = q<HTMLAnchorElement>('a.continuer');
    expect(lien).toBeTruthy();
    expect(lien!.getAttribute('href')).toBe('/demande/pieces');
  });

  it('C05 : une erreur affiche « Réessayer »', async () => {
    await ouvrir();
    const ta = q<HTMLTextAreaElement>('textarea')!;
    ta.value = 'x';
    ta.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    q<HTMLButtonElement>('button.envoyer')!.click();
    http.expectOne(`${BASE}/conversations/abc/messages`).flush({}, { status: 502, statusText: 'Bad Gateway' });
    await flush();
    fixture.detectChanges();
    expect(q('[role=alert]')?.textContent).toContain("L'assistant est indisponible");
    expect(texte()).toContain('Réessayer');
  });
});
