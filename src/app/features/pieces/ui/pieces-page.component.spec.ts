import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PiecesPageComponent } from './pieces-page.component';

const flush = () => new Promise<void>((r) => setTimeout(r));
const piece = (p: object) => ({ code: 'x', libelle: 'X', nombreAttendu: 1, obligatoire: true, statut: 'ATTENDU', ...p });

describe('PiecesPageComponent', () => {
  let fixture: ComponentFixture<PiecesPageComponent>;
  let http: HttpTestingController;
  const texte = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function ouvrir(auto: object[]) {
    fixture = TestBed.createComponent(PiecesPageComponent);
    fixture.detectChanges();
    http.expectOne('/api/documents/init').flush({ auto, immobilier: [] });
    await flush();
    fixture.detectChanges();
  }

  it('appelle /documents/init à l’arrivée et affiche pièces, badges, compteur, récapitulatif désactivé', async () => {
    await ouvrir([
      piece({ code: 'identite', libelle: "Pièce d'identité", statut: 'VALIDE' }),
      piece({ code: 'rib', libelle: 'RIB' }),
    ]);
    const t = texte();
    expect(t).toContain("Pièce d'identité");
    expect(t).toContain('RIB');
    expect(t).toContain('1 / 2');
    expect(t).toContain('Vérifié');
    expect(t).toContain('À fournir');
    const bouton = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button.principal');
    expect(bouton?.disabled).toBe(true);
  });

  it('un texte renvoyé par l’API est affiché comme texte, jamais comme HTML', async () => {
    await ouvrir([piece({ libelle: '<img src=x onerror=alert(1)>', obligatoire: false })]);
    expect((fixture.nativeElement as HTMLElement).querySelector('img')).toBeNull();
    expect(texte()).toContain('<img src=x');
  });
});
