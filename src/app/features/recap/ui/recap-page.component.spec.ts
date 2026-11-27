import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CLE_ETAT } from '../../chat/data-access/conversation-storage';
import { RecapPageComponent } from './recap-page.component';

const flush = () => new Promise<void>((r) => setTimeout(r));
const piece = (p: object) => ({ code: 'x', libelle: 'X', nombreAttendu: 1, obligatoire: true, statut: 'ATTENDU', ...p });

describe('RecapPageComponent', () => {
  let fixture: ComponentFixture<RecapPageComponent>;
  let http: HttpTestingController;
  const racine = () => fixture.nativeElement as HTMLElement;
  const texte = () => racine().textContent ?? '';

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function ouvrir(pieces: object[] = [], cle: 'auto' | 'immobilier' = 'auto') {
    fixture = TestBed.createComponent(RecapPageComponent);
    fixture.detectChanges();
    http.expectOne('/api/documents/init').flush({ auto: [], immobilier: [], [cle]: pieces });
    await flush();
    fixture.detectChanges();
  }

  it('affiche le dossier du chat et les pièces obligatoires manquantes', async () => {
    sessionStorage.setItem(
      CLE_ETAT,
      JSON.stringify({
        dossier: { type_credit: 'immobilier', prix_bien: 280000, apport: 40000, besoin_financement: 262400, duree_mois: 300 },
        completude: 90,
        termine: true,
      }),
    );
    await ouvrir([piece({ code: 'rib', libelle: 'RIB' }), piece({ code: 'identite', libelle: 'Identité', statut: 'RECU' })], 'immobilier');
    const t = texte().replace(/[  ]/g, ' ');
    expect(t).toContain('Immobilier');
    expect(t).toContain('262 400');
    expect(t).toContain('25 ans');
    expect(t).toContain('RIB : pièce obligatoire manquante');
    expect(t).toContain('1 / 2');
  });

  it('sans projet, invite à revenir au chat', async () => {
    await ouvrir();
    expect(texte()).toContain('Commencez par décrire votre projet');
  });

  it('« Envoyer » reste désactivé tant que les deux cases ne sont pas cochées, puis confirme', async () => {
    await ouvrir();
    const bouton = () => racine().querySelector<HTMLButtonElement>('button.envoyer')!;
    const cases = Array.from(racine().querySelectorAll<HTMLInputElement>('input[type=checkbox]'));
    expect(bouton().disabled).toBe(true);
    cases[0].click();
    fixture.detectChanges();
    expect(bouton().disabled).toBe(true);
    cases[1].click();
    fixture.detectChanges();
    expect(bouton().disabled).toBe(false);
    bouton().click();
    fixture.detectChanges();
    expect(texte()).toContain('Dossier envoyé');
  });
});
