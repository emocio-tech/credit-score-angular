import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CLE_ETAT } from '../../chat/data-access/conversation-storage';
import { PieceJointe, ReponseInit } from './pieces.models';
import { PiecesStore, cleListe } from './pieces.store';

const INIT = '/api/documents/init';
const DEPOT = '/api/documents';

const piece = (p: Partial<PieceJointe> = {}): PieceJointe => ({
  code: 'identite',
  libelle: "Pièce d'identité",
  nombreAttendu: 1,
  obligatoire: true,
  statut: 'ATTENDU',
  ...p,
});

const reponse = (): ReponseInit => ({
  auto: [piece(), piece({ code: 'carte_grise', obligatoire: false })],
  immobilier: [piece({ code: 'compromis_vente', obligatoire: false })],
});

const pdf = (taille = 10, type = 'application/pdf') => new File([new Uint8Array(taille)], 'cni.pdf', { type });

describe('PiecesStore', () => {
  let store: PiecesStore;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), PiecesStore] });
    store = TestBed.inject(PiecesStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function ouvrir(listes: ReponseInit = reponse()) {
    const p = store.init();
    http.expectOne(INIT).flush(listes);
    await p;
  }

  it('cleListe : immobilier → immobilier, tout le reste → auto', () => {
    expect(cleListe('immobilier')).toBe('immobilier');
    expect(cleListe('consommation')).toBe('auto');
    expect(cleListe('professionnel')).toBe('auto');
    expect(cleListe(null)).toBe('auto');
  });

  it('init appelle GET /documents/init et prend la liste « auto » sans projet connu', async () => {
    await ouvrir();
    expect(store.pieces().map((p) => p.code)).toEqual(['identite', 'carte_grise']);
    expect(store.attendues()).toBe(2);
    expect(store.deposees()).toBe(0);
  });

  it('init prend la liste « immobilier » quand le projet est immobilier', async () => {
    sessionStorage.setItem(CLE_ETAT, JSON.stringify({ dossier: { type_credit: 'immobilier' } }));
    await ouvrir();
    expect(store.pieces().map((p) => p.code)).toEqual(['compromis_vente']);
  });

  it('init en échec affiche un message', async () => {
    const p = store.init();
    http.expectOne(INIT).flush({}, { status: 500, statusText: 'err' });
    await p;
    expect(store.erreur()).toContain('Impossible de charger');
    expect(store.chargement()).toBe(false);
  });

  it('dépôt : multipart « file » vers POST /documents, analyse en cours puis pièce reçue', async () => {
    await ouvrir();
    const p = store.deposer(store.pieces()[0], pdf());
    expect(store.envois()).toEqual(['identite']);
    const req = http.expectOne(DEPOT);
    expect((req.request.body as FormData).get('file')).toBeInstanceOf(File);
    req.flush({ text: 'Carte nationale' });
    await p;
    expect(store.envois()).toEqual([]);
    expect(store.pieces()[0].statut).toBe('RECU');
    expect(store.pieces()[0].fichiers.map((f) => f.nom)).toEqual(['cni.pdf']);
    expect(store.deposees()).toBe(1);
  });

  it('erreur 400 / 413 / 500 → message adapté, la pièce reste à fournir', async () => {
    await ouvrir();
    for (const [statut, attendu] of [
      [400, 'Format non accepté'],
      [413, 'volumineux'],
      [500, 'indisponible'],
    ] as const) {
      const p = store.deposer(store.pieces()[0], pdf());
      http.expectOne(DEPOT).flush({}, { status: statut, statusText: 'err' });
      await p;
      expect(store.erreur()).toContain(attendu);
      expect(store.envois()).toEqual([]);
    }
    expect(store.pieces()[0].statut).toBe('ATTENDU');
  });

  it('fichier trop gros ou format refusé côté front, aucun appel', async () => {
    await ouvrir();
    await store.deposer(store.pieces()[0], pdf(11 * 1024 * 1024));
    expect(store.erreur()).toContain('volumineux');
    await store.deposer(store.pieces()[0], pdf(10, 'application/x-msdownload'));
    expect(store.erreur()).toContain('Format non accepté');
  });

  it('retirer enlève le fichier de la liste', async () => {
    await ouvrir();
    const p = store.deposer(store.pieces()[0], pdf());
    http.expectOne(DEPOT).flush({ text: '' });
    await p;
    store.retirer(store.pieces()[0], store.pieces()[0].fichiers[0]);
    expect(store.pieces()[0].fichiers).toEqual([]);
    expect(store.pieces()[0].statut).toBe('ATTENDU');
  });

  it('pret : toutes les obligatoires reçues ou validées', async () => {
    await ouvrir({ auto: [piece({ statut: 'VALIDE' }), piece({ code: 'rib', statut: 'RECU' }), piece({ code: 'carte_grise', obligatoire: false })], immobilier: [] });
    expect(store.pret()).toBe(true);
    await ouvrir({ auto: [piece({ statut: 'VALIDE' }), piece({ code: 'rib', statut: 'REFUSE' })], immobilier: [] });
    expect(store.pret()).toBe(false);
  });
});
