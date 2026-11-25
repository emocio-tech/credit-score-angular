import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChatStore, MSG_INDISPONIBLE } from './conversation.store';
import { CLE_CONVERSATION, CLE_MESSAGES } from './conversation-storage';
import { ReponseChat } from './conversation.models';

const BASE = '/api';
const flush = () => new Promise<void>((r) => setTimeout(r));

describe('ChatStore', () => {
  let store: ChatStore;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ChatStore],
    });
    store = TestBed.inject(ChatStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function demarrer(reponse: Partial<ReponseChat> = {}) {
    const p = store.init();
    http.expectOne(`${BASE}/conversations/start`).flush({ conversationId: 'abc', content: 'Bonjour', ...reponse });
    await p;
  }

  it('T01/C02 : init sans id appelle start, affiche l’accueil et stocke l’id', async () => {
    await demarrer();
    expect(store.messages().map((m) => [m.role, m.contenu])).toEqual([['assistant', 'Bonjour']]);
    expect(sessionStorage.getItem(CLE_CONVERSATION)).toBe('abc');
    expect(JSON.parse(sessionStorage.getItem(CLE_MESSAGES)!)).toHaveLength(1);
  });

  it('les messages sont stockés en sessionStorage et repris après rechargement', async () => {
    await demarrer();
    const p = store.envoyer('Salut');
    http
      .expectOne(`${BASE}/conversations/abc/messages`)
      .flush({ conversationId: 'abc', content: 'Ok', dossier: { type_credit: 'immobilier' }, completude: 40, termine: false });
    await p;
    expect(JSON.parse(sessionStorage.getItem(CLE_MESSAGES)!).map((m: { contenu: string }) => m.contenu)).toEqual([
      'Bonjour',
      'Salut',
      'Ok',
    ]);

    const rechargé = TestBed.runInInjectionContext(() => new ChatStore());
    await rechargé.init();
    expect(rechargé.messages().map((m) => m.contenu)).toEqual(['Bonjour', 'Salut', 'Ok']);
    expect(rechargé.messages()[0].heure).toBeInstanceOf(Date);
    expect(rechargé.dossier()).toEqual({ type_credit: 'immobilier' });
    expect(rechargé.completude()).toBe(40);
    expect(rechargé.termine()).toBe(false);
    http.expectNone(`${BASE}/conversations/start`);
  });

  it('C01 : init avec id présent ne rappelle pas start', async () => {
    sessionStorage.setItem(CLE_CONVERSATION, 'existant');
    await store.init();
    expect(store.conversationId()).toBe('existant');
    expect(store.messages()).toHaveLength(1);
    http.expectNone(`${BASE}/conversations/start`);
  });

  it('C03 : envoie { message } sur la bonne route et ajoute la réponse + R11', async () => {
    await demarrer();
    const p = store.envoyer('  Bonjour Marie  ');
    expect(store.enCours()).toBe(true);
    const req = http.expectOne(`${BASE}/conversations/abc/messages`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ message: 'Bonjour Marie' });
    req.flush({ conversationId: 'abc', content: 'Ok' });
    await p;
    expect(store.messages().map((m) => m.contenu)).toEqual(['Bonjour', 'Bonjour Marie', 'Ok']);
    expect(store.messages()[1].statut).toBeUndefined();
    expect(store.enCours()).toBe(false);
    expect(store.dernierEnregistrement()).toBeInstanceOf(Date);
  });

  it('ignore un message vide', async () => {
    await demarrer();
    await store.envoyer('   ');
    http.expectNone(`${BASE}/conversations/abc/messages`);
  });

  it('C08 : réponse v1 sans champs v1.1 : pas de bouton, panneau inchangé', async () => {
    await demarrer();
    const p = store.envoyer('salut');
    http.expectOne(`${BASE}/conversations/abc/messages`).flush({ conversationId: 'abc', content: 'Ok' });
    await p;
    expect(store.suggestions()).toEqual([]);
    expect(store.dossier()).toBeNull();
    expect(store.erreur()).toBeNull();
  });

  it('applique suggestions, dossier, complétude, termine et champsAjoutes (v1.1)', async () => {
    await demarrer();
    const p = store.envoyer('15 000 € sur 4 ans');
    http.expectOne(`${BASE}/conversations/abc/messages`).flush({
      conversationId: 'abc',
      content: 'Noté',
      champsAjoutes: ['montant_souhaite'],
      suggestions: ['Seul', 'À deux'],
      dossier: { type_credit: 'consommation', montant_souhaite: 15000 },
      completude: 57,
      termine: false,
    });
    await p;
    expect(store.suggestions()).toEqual(['Seul', 'À deux']);
    expect(store.dossier()?.montant_souhaite).toBe(15000);
    expect(store.completude()).toBe(57);
    expect(store.messages().at(-1)?.champsAjoutes).toEqual(['montant_souhaite']);
  });

  it('C04 : 404 → id supprimé, start rappelé, message renvoyé une seule fois', async () => {
    await demarrer();
    const p = store.envoyer('coucou');
    http.expectOne(`${BASE}/conversations/abc/messages`).flush({ code: 'CONVERSATION_INCONNUE' }, { status: 404, statusText: 'Not Found' });
    await flush();
    http.expectOne(`${BASE}/conversations/start`).flush({ conversationId: 'nouveau', content: 'Bonjour 2' });
    await flush();
    const renvoi = http.expectOne(`${BASE}/conversations/nouveau/messages`);
    expect(renvoi.request.body).toEqual({ message: 'coucou' });
    renvoi.flush({ conversationId: 'nouveau', content: 'Réponse' });
    await p;
    expect(sessionStorage.getItem(CLE_CONVERSATION)).toBe('nouveau');
    expect(store.messages().map((m) => m.contenu)).toEqual(['Bonjour 2', 'coucou', 'Réponse']);
  });

  it('C04 : un second 404 n’entraîne pas de boucle', async () => {
    await demarrer();
    const p = store.envoyer('coucou');
    http.expectOne(`${BASE}/conversations/abc/messages`).flush({}, { status: 404, statusText: 'Not Found' });
    await flush();
    http.expectOne(`${BASE}/conversations/start`).flush({ conversationId: 'n', content: 'B' });
    await flush();
    http.expectOne(`${BASE}/conversations/n/messages`).flush({}, { status: 404, statusText: 'Not Found' });
    await p;
    http.expectNone(`${BASE}/conversations/start`);
    expect(store.enCours()).toBe(false);
  });

  it('C05 : 502 → bulle en erreur, « Réessayer » renvoie le même texte', async () => {
    await demarrer();
    const p = store.envoyer('texte');
    http.expectOne(`${BASE}/conversations/abc/messages`).flush({}, { status: 502, statusText: 'Bad Gateway' });
    await p;
    const echec = store.messages().at(-1)!;
    expect(echec.statut).toBe('erreur');
    expect(store.erreur()).toBe(MSG_INDISPONIBLE);

    const r = store.reessayer(echec);
    const req = http.expectOne(`${BASE}/conversations/abc/messages`);
    expect(req.request.body).toEqual({ message: 'texte' });
    req.flush({ conversationId: 'abc', content: 'Ok' });
    await r;
    expect(store.messages().filter((m) => m.contenu === 'texte')).toHaveLength(1);
    expect(store.erreur()).toBeNull();
  });

  it('400 → bandeau « trop long »', async () => {
    await demarrer();
    const p = store.envoyer('x');
    http.expectOne(`${BASE}/conversations/abc/messages`).flush({}, { status: 400, statusText: 'Bad Request' });
    await p;
    expect(store.erreur()).toContain('2 000');
  });

  it('409 → ignoré silencieusement', async () => {
    await demarrer();
    const p = store.envoyer('x');
    http.expectOne(`${BASE}/conversations/abc/messages`).flush({}, { status: 409, statusText: 'Conflict' });
    await p;
    expect(store.erreur()).toBeNull();
    expect(store.messages()).toHaveLength(1);
  });

  it('échec de start : erreur affichée, puis envoi redémarre la conversation', async () => {
    const p = store.init();
    http.expectOne(`${BASE}/conversations/start`).flush({}, { status: 502, statusText: 'Bad Gateway' });
    await p;
    expect(store.erreur()).toBe(MSG_INDISPONIBLE);

    const e = store.envoyer('hello');
    await flush();
    http.expectOne(`${BASE}/conversations/start`).flush({ conversationId: 'z', content: 'Bonjour' });
    await flush();
    http.expectOne(`${BASE}/conversations/z/messages`).flush({ conversationId: 'z', content: 'Ok' });
    await e;
    expect(store.messages().map((m) => m.contenu)).toEqual(['Bonjour', 'hello', 'Ok']);
  });
});
