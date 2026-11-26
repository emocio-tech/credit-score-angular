import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ReponseExtraction, ReponseInit } from './pieces.models';

@Injectable({ providedIn: 'root' })
export class PiecesApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.chatApiUrl}/documents`;

  /** Listes de pièces attendues, par type de crédit (`auto`, `immobilier`). */
  init(): Observable<ReponseInit> {
    return this.http.get<ReponseInit>(`${this.base}/init`);
  }

  /** Envoie un fichier (champ multipart `file`) ; le backend renvoie le texte extrait. */
  deposer(fichier: File): Observable<ReponseExtraction> {
    const corps = new FormData();
    corps.append('file', fichier);
    return this.http.post<ReponseExtraction>(this.base, corps);
  }
}
